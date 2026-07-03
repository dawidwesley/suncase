## SunCase — E-commerce MVP

Building a functional e-commerce MVP with client storefront + admin panel, using the locked brand identity (blue #1E63E0 + orange #F09026, Montserrat/Inter, light theme).

### Scope for this first build

**Design system** (`src/styles.css` + `__root.tsx`)
- Apply locked HSL palette as oklch tokens
- Load Montserrat (display) + Inter (body) via `<link>` in root head
- Semantic tokens: primary (blue), accent (orange), light bg
- Update SEO metadata (title, description, og tags in pt-BR)

**Backend (Lovable Cloud)**
- Enable Cloud
- Tables:
  - `profiles` (id, nome, email, criado_em) linked to auth.users
  - `user_roles` (app_role enum: cliente | admin) + `has_role()` security definer
  - `produtos` (id, nome, descrição, preço, imagens[], categoria, ativo, estoque)
  - `variacoes_produto` (id, produto_id, cor, tamanho, estoque, sku)
  - `pedidos` (id, cliente_id, status, total, endereço, criado_em)
  - `itens_pedido` (id, pedido_id, produto_id, variacao_id, quantidade, preço_unit)
  - `cupons` (id, código, desconto_percentual, ativo, expira_em)
- RLS policies scoped by role
- Trigger: auto-create profile + default 'cliente' role on signup

**Routes**
- `/` — Storefront home: hero, cupom banner, galeria de produtos
- `/produto/$id` — Ficha de produto, fotos, variações, add to cart
- `/carrinho` — Carrinho + cálculo com cupom
- `/auth` — Login/cadastro (email+senha)
- `/_authenticated/cliente` — Meus pedidos, status
- `/_authenticated/cliente/checkout` — Finalizar pedido
- `/_authenticated/admin` — Dashboard (métricas: pedidos, receita)
- `/_authenticated/admin/produtos` — CRUD produtos + variações + fotos
- `/_authenticated/admin/pedidos` — Gestão de pedidos + mudar status
- `/_authenticated/admin/cupons` — CRUD cupons
- Admin routes gated by `has_role('admin')` check → redirect cliente to `/cliente`

**Features included in v1**
- Cadastro/login + role-based redirect
- Catálogo público com galeria responsiva
- Ficha de produto com múltiplas fotos + variações (cor/tamanho)
- Carrinho (localStorage) + cupom de desconto
- Checkout que cria pedido no banco
- Área cliente: lista de pedidos com status
- Admin: CRUD produtos, gestão de pedidos com mudança de status, CRUD cupons
- Botão WhatsApp "Finalizar pedido no WhatsApp"
- Sitemap.xml + robots.txt

### Deferred (would need follow-ups)
- Nota fiscal real (integração fiscal externa) → mock only
- Email automático real (needs email domain setup) → skipped, mention next step
- Cálculo de frete real (Correios API) → simplified fixed shipping
- Tema claro/escuro toggle (brand é light-only per lock)
- Pagamento real (Stripe) → checkout gera pedido "aguardando pagamento" + WhatsApp

Ready to build?
