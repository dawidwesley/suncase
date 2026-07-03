import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, ShoppingCart, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { formatBRL } from "@/lib/format";

export const Route = createFileRoute("/produto/$id")({
  component: ProdutoPage,
});

function ProdutoPage() {
  const { id } = Route.useParams();
  const { add } = useCart();
  const navigate = useNavigate();
  const [imgIdx, setImgIdx] = useState(0);
  const [variacaoId, setVariacaoId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["produto", id],
    queryFn: async () => {
      const { data: p, error } = await supabase
        .from("produtos")
        .select("*, variacoes_produto(*)")
        .eq("id", id)
        .eq("ativo", true)
        .maybeSingle();
      if (error) throw error;
      return p;
    },
  });

  if (isLoading) {
    return <div className="mx-auto max-w-6xl px-4 py-16 text-center text-muted-foreground">Carregando…</div>;
  }
  if (!data) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <p className="text-muted-foreground">Produto não encontrado.</p>
        <Link to="/" className="text-primary underline">Voltar</Link>
      </div>
    );
  }

  const variacoes = data.variacoes_produto ?? [];
  const imagens = data.imagens?.length ? data.imagens : ["/images/produto-1.jpg"];
  const variacaoSelecionada = variacoes.find((v: any) => v.id === variacaoId);

  const handleAdd = () => {
    if (variacoes.length > 0 && !variacaoId) {
      toast.error("Selecione uma variação");
      return;
    }
    add({
      produtoId: data.id,
      variacaoId: variacaoId,
      nome: data.nome,
      variacaoDesc: variacaoSelecionada
        ? [variacaoSelecionada.cor, variacaoSelecionada.tamanho].filter(Boolean).join(" / ")
        : null,
      preco: Number(data.preco),
      imagem: imagens[0],
      quantidade: 1,
    });
    toast.success("Adicionado ao carrinho");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:py-10">
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ChevronLeft className="h-4 w-4" /> Voltar
      </Link>
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <div className="aspect-square rounded-2xl bg-card overflow-hidden border border-border" style={{ boxShadow: "var(--shadow-card)" }}>
            <img src={imagens[imgIdx]} alt={data.nome} width={1000} height={1000} className="h-full w-full object-cover" />
          </div>
          {imagens.length > 1 && (
            <div className="mt-3 flex gap-2">
              {imagens.map((src: string, i: number) => (
                <button
                  key={i}
                  onClick={() => setImgIdx(i)}
                  className={`h-16 w-16 rounded-lg overflow-hidden border-2 ${i === imgIdx ? "border-primary" : "border-border"}`}
                >
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">{data.categoria}</div>
            <h1 className="mt-1 font-display text-3xl md:text-4xl font-bold text-foreground">{data.nome}</h1>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold text-foreground">{formatBRL(Number(data.preco))}</span>
            {data.preco_original && Number(data.preco_original) > Number(data.preco) && (
              <span className="text-sm text-muted-foreground line-through">
                {formatBRL(Number(data.preco_original))}
              </span>
            )}
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">{data.descricao}</p>

          {variacoes.length > 0 && (
            <div>
              <div className="text-sm font-semibold text-foreground mb-2">Escolha a variação</div>
              <div className="flex flex-wrap gap-2">
                {variacoes.map((v: any) => {
                  const label = [v.cor, v.tamanho].filter(Boolean).join(" / ") || v.sku || "Variação";
                  const active = variacaoId === v.id;
                  const semEstoque = v.estoque <= 0;
                  return (
                    <button
                      key={v.id}
                      disabled={semEstoque}
                      onClick={() => setVariacaoId(v.id)}
                      className={`rounded-lg border-2 px-3 py-2 text-sm transition-colors ${
                        active ? "border-primary bg-primary/5 text-primary" : "border-border text-foreground"
                      } ${semEstoque ? "opacity-50 line-through" : "hover:border-primary"}`}
                    >
                      {active && <Check className="inline h-3 w-3 mr-1" />}
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Button size="lg" onClick={handleAdd} className="flex-1 min-w-48">
              <ShoppingCart className="mr-2 h-4 w-4" /> Adicionar ao carrinho
            </Button>
            <Button size="lg" variant="outline" onClick={() => { handleAdd(); navigate({ to: "/carrinho" }); }}>
              Comprar agora
            </Button>
          </div>

          <div className="rounded-lg bg-secondary/60 p-4 text-sm text-muted-foreground space-y-1">
            <div>🚚 Frete rápido para todo o Brasil</div>
            <div>🔒 Pagamento seguro • Troca facilitada em até 7 dias</div>
          </div>
        </div>
      </div>
    </div>
  );
}