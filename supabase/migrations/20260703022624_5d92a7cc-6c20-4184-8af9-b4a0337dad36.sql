
-- Roles
CREATE TYPE public.app_role AS ENUM ('cliente', 'admin');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "admins manage roles" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own profile" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid());
CREATE POLICY "admin all profiles" ON public.profiles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- Auto profile + cliente role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, nome, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'nome',''), NEW.email);
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'cliente');
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Produtos
CREATE TABLE public.produtos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  descricao TEXT NOT NULL DEFAULT '',
  preco NUMERIC(10,2) NOT NULL CHECK (preco >= 0),
  preco_original NUMERIC(10,2),
  categoria TEXT NOT NULL DEFAULT 'geral',
  imagens TEXT[] NOT NULL DEFAULT '{}',
  ativo BOOLEAN NOT NULL DEFAULT true,
  estoque INTEGER NOT NULL DEFAULT 0,
  destaque BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.produtos TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.produtos TO authenticated;
GRANT ALL ON public.produtos TO service_role;
ALTER TABLE public.produtos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read active produtos" ON public.produtos FOR SELECT TO anon, authenticated USING (ativo = true OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin manage produtos" ON public.produtos FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- Variações
CREATE TABLE public.variacoes_produto (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  produto_id UUID NOT NULL REFERENCES public.produtos(id) ON DELETE CASCADE,
  cor TEXT,
  tamanho TEXT,
  sku TEXT,
  estoque INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.variacoes_produto TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.variacoes_produto TO authenticated;
GRANT ALL ON public.variacoes_produto TO service_role;
ALTER TABLE public.variacoes_produto ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read variacoes" ON public.variacoes_produto FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin manage variacoes" ON public.variacoes_produto FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- Cupons
CREATE TABLE public.cupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo TEXT NOT NULL UNIQUE,
  desconto_percentual INTEGER NOT NULL CHECK (desconto_percentual > 0 AND desconto_percentual <= 100),
  ativo BOOLEAN NOT NULL DEFAULT true,
  expira_em TIMESTAMPTZ,
  uso_maximo INTEGER,
  usos INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.cupons TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.cupons TO authenticated;
GRANT ALL ON public.cupons TO service_role;
ALTER TABLE public.cupons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read active cupons" ON public.cupons FOR SELECT TO anon, authenticated USING (ativo = true OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin manage cupons" ON public.cupons FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- Pedidos
CREATE TYPE public.pedido_status AS ENUM ('aguardando_pagamento','pago','enviado','entregue','cancelado');

CREATE TABLE public.pedidos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status pedido_status NOT NULL DEFAULT 'aguardando_pagamento',
  subtotal NUMERIC(10,2) NOT NULL,
  desconto NUMERIC(10,2) NOT NULL DEFAULT 0,
  frete NUMERIC(10,2) NOT NULL DEFAULT 0,
  total NUMERIC(10,2) NOT NULL,
  cupom_codigo TEXT,
  endereco TEXT NOT NULL,
  telefone TEXT NOT NULL,
  observacoes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.pedidos TO authenticated;
GRANT ALL ON public.pedidos TO service_role;
ALTER TABLE public.pedidos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own pedidos" ON public.pedidos FOR SELECT TO authenticated USING (cliente_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "create own pedidos" ON public.pedidos FOR INSERT TO authenticated WITH CHECK (cliente_id = auth.uid());
CREATE POLICY "admin update pedidos" ON public.pedidos FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- Itens
CREATE TABLE public.itens_pedido (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id UUID NOT NULL REFERENCES public.pedidos(id) ON DELETE CASCADE,
  produto_id UUID NOT NULL REFERENCES public.produtos(id),
  variacao_id UUID REFERENCES public.variacoes_produto(id),
  produto_nome TEXT NOT NULL,
  variacao_desc TEXT,
  quantidade INTEGER NOT NULL CHECK (quantidade > 0),
  preco_unitario NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.itens_pedido TO authenticated;
GRANT ALL ON public.itens_pedido TO service_role;
ALTER TABLE public.itens_pedido ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own itens" ON public.itens_pedido FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.pedidos p WHERE p.id = pedido_id AND (p.cliente_id = auth.uid() OR public.has_role(auth.uid(),'admin'))));
CREATE POLICY "insert own itens" ON public.itens_pedido FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.pedidos p WHERE p.id = pedido_id AND p.cliente_id = auth.uid()));

-- Seed cupom + produtos
INSERT INTO public.cupons (codigo, desconto_percentual, ativo) VALUES ('PRIMEIRA10', 10, true);

INSERT INTO public.produtos (nome, descricao, preco, preco_original, categoria, imagens, estoque, destaque) VALUES
('Capa Premium iPhone 15 Pro', 'Capa em silicone premium com proteção militar MIL-STD-810G. Compatível com MagSafe.', 89.90, 129.90, 'capas', ARRAY['/images/produto-1.jpg'], 50, true),
('Capa Transparente iPhone 14', 'Capa cristal ultra fina anti-amarelamento. Proteção contra quedas de até 2m.', 49.90, 79.90, 'capas', ARRAY['/images/produto-2.jpg'], 120, true),
('Carregador MagSafe 20W', 'Carregamento rápido sem fio 20W compatível com iPhone 12 ou superior.', 149.90, 199.90, 'acessorios', ARRAY['/images/produto-3.jpg'], 30, true),
('Película de Vidro 9H', 'Película temperada 9H com aplicador incluso. Kit com 2 unidades.', 29.90, 49.90, 'peliculas', ARRAY['/images/produto-4.jpg'], 200, false);
