import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Truck, ShieldCheck, RefreshCcw, Tag, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/lib/format";
import heroImg from "@/assets/suncase.png";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const { data: produtos = [] } = useQuery({
    queryKey: ["produtos", "ativos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("produtos")
        .select("id, nome, preco, preco_original, imagens, categoria, destaque")
        .eq("ativo", true)
        .order("destaque", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden" style={{ background: "var(--gradient-hero)" }}>
        <div className="mx-auto max-w-7xl px-4 py-16 md:py-24 grid gap-10 md:grid-cols-2 items-center">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent-foreground text-accent">
              <Tag className="h-3.5 w-3.5" /> Cupom PRIMEIRA10 — 10% off
            </span>
            <h1 className="font-display text-4xl md:text-6xl font-extrabold text-foreground leading-[1.05]">
              Tudo que você precisa,<br />em um só lugar.
            </h1>
            <p className="text-lg text-muted-foreground max-w-lg">
              Frete rápido, pagamento seguro, troca facilitada. Capas, películas e acessórios premium para o seu celular.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="#produtos">
                <Button size="lg" className="text-base">
                  Comprar agora <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </a>
              <a href="#cupom">
                <Button size="lg" variant="outline" className="text-base">Ver ofertas</Button>
              </a>
            </div>
          </div>
          <div className="relative flex justify-center items-center">
            <img
              src={heroImg}
              alt="SunCase Logo"
              width={1600}
              height={1024}
              className="w-full max-h-[400px] rounded-2xl object-contain"
              style={{ filter: "drop-shadow(0 10px 20px rgba(0,0,0,0.08))" }}
            />
          </div>
        </div>
      </section>

      {/* Benefícios */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl grid grid-cols-2 md:grid-cols-4 gap-6 px-4 py-8">
          {[
            { icon: Truck, t: "Frete rápido", d: "Todo o Brasil" },
            { icon: ShieldCheck, t: "Pagamento seguro", d: "SSL + 3D Secure" },
            { icon: RefreshCcw, t: "Troca facilitada", d: "Até 7 dias" },
            { icon: Tag, t: "Ofertas exclusivas", d: "Cupons semanais" },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-foreground truncate">{t}</div>
                <div className="text-xs text-muted-foreground truncate">{d}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Cupom */}
      <section id="cupom" className="mx-auto max-w-7xl px-4 py-10">
        <div className="rounded-2xl bg-primary text-primary-foreground p-6 md:p-8 flex flex-wrap items-center justify-between gap-4"
          style={{ background: "var(--gradient-primary)" }}>
          <div>
            <div className="font-display text-2xl font-bold">Cupom PRIMEIRA10</div>
            <div className="text-sm opacity-90">10% off na sua primeira compra. Use no carrinho.</div>
          </div>
          <code className="rounded-lg bg-white/15 px-4 py-2 font-mono text-lg font-bold tracking-widest">PRIMEIRA10</code>
        </div>
      </section>

      {/* Produtos */}
      <section id="produtos" className="mx-auto max-w-7xl px-4 pb-16">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground">Produtos em destaque</h2>
            <p className="text-sm text-muted-foreground">Escolha o seu favorito e receba em casa.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {produtos.map((p) => (
            <Link
              key={p.id}
              to="/produto/$id"
              params={{ id: p.id }}
              className="group rounded-xl bg-card overflow-hidden border border-border transition-all hover:-translate-y-0.5"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <div className="aspect-square bg-secondary overflow-hidden">
                <img
                  src={p.imagens?.[0] ?? "/images/produto-1.jpg"}
                  alt={p.nome}
                  loading="lazy"
                  width={800}
                  height={800}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-4">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">{p.categoria}</div>
                <div className="mt-1 font-semibold text-foreground line-clamp-2 min-h-[3rem]">{p.nome}</div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-lg font-bold text-foreground">{formatBRL(Number(p.preco))}</span>
                  {p.preco_original && Number(p.preco_original) > Number(p.preco) && (
                    <span className="text-xs text-muted-foreground line-through">
                      {formatBRL(Number(p.preco_original))}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
          {produtos.length === 0 && (
            <div className="col-span-full text-center text-sm text-muted-foreground py-12">
              Nenhum produto disponível no momento.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
