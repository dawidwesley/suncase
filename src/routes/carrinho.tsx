import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2, Minus, Plus, Tag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth-context";
import { formatBRL } from "@/lib/format";

export const Route = createFileRoute("/carrinho")({
  component: CarrinhoPage,
});

const FRETE_FIXO = 19.9;

function CarrinhoPage() {
  const { items, subtotal, setQty, remove } = useCart();
  const [cupom, setCupom] = useState("");
  const [descontoPct, setDescontoPct] = useState(0);
  const [cupomAplicado, setCupomAplicado] = useState<string | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  const desconto = subtotal * (descontoPct / 100);
  const frete = subtotal >= 199 || items.length === 0 ? 0 : FRETE_FIXO;
  const total = Math.max(0, subtotal - desconto + frete);

  const aplicarCupom = async () => {
    const codigo = cupom.trim().toUpperCase();
    if (!codigo) return;
    const { data, error } = await supabase
      .from("cupons")
      .select("codigo, desconto_percentual, ativo, expira_em")
      .eq("codigo", codigo)
      .eq("ativo", true)
      .maybeSingle();
    if (error || !data) {
      toast.error("Cupom inválido");
      return;
    }
    if (data.expira_em && new Date(data.expira_em) < new Date()) {
      toast.error("Cupom expirado");
      return;
    }
    setDescontoPct(data.desconto_percentual);
    setCupomAplicado(data.codigo);
    toast.success(`Cupom aplicado: ${data.desconto_percentual}% off`);
  };

  const irParaCheckout = () => {
    if (items.length === 0) return;
    if (!user) {
      navigate({ to: "/auth", search: { redirect: "/cliente/checkout" } });
      return;
    }
    // Persist coupon in session for checkout
    sessionStorage.setItem(
      "suncase.checkout",
      JSON.stringify({ cupomAplicado, descontoPct, frete }),
    );
    navigate({ to: "/cliente/checkout" });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-display text-3xl font-bold text-foreground mb-6">Seu carrinho</h1>

      {items.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center">
          <p className="text-muted-foreground mb-4">Seu carrinho está vazio.</p>
          <Link to="/"><Button>Ver produtos</Button></Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-[1fr_360px]">
          <div className="space-y-3">
            {items.map((it) => (
              <div
                key={`${it.produtoId}-${it.variacaoId ?? "-"}`}
                className="grid grid-cols-[80px_1fr_auto] gap-4 rounded-xl bg-card border border-border p-3"
              >
                <img src={it.imagem ?? "/images/produto-1.jpg"} alt={it.nome} className="h-20 w-20 rounded-lg object-cover" />
                <div className="min-w-0">
                  <div className="font-semibold text-foreground line-clamp-2">{it.nome}</div>
                  {it.variacaoDesc && <div className="text-xs text-muted-foreground">{it.variacaoDesc}</div>}
                  <div className="mt-2 flex items-center gap-2">
                    <Button variant="outline" size="icon" className="h-8 w-8"
                      onClick={() => setQty(it.produtoId, it.variacaoId, it.quantidade - 1)}><Minus className="h-3 w-3" /></Button>
                    <span className="min-w-8 text-center font-medium">{it.quantidade}</span>
                    <Button variant="outline" size="icon" className="h-8 w-8"
                      onClick={() => setQty(it.produtoId, it.variacaoId, it.quantidade + 1)}><Plus className="h-3 w-3" /></Button>
                  </div>
                </div>
                <div className="text-right flex flex-col justify-between">
                  <div className="font-bold text-foreground">{formatBRL(it.preco * it.quantidade)}</div>
                  <button onClick={() => remove(it.produtoId, it.variacaoId)}
                    className="text-xs text-muted-foreground hover:text-destructive inline-flex items-center gap-1">
                    <Trash2 className="h-3 w-3" />Remover
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="rounded-xl bg-card border border-border p-5 h-fit space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground flex items-center gap-1">
                <Tag className="h-4 w-4" /> Cupom
              </label>
              <div className="flex gap-2">
                <Input value={cupom} onChange={(e) => setCupom(e.target.value)} placeholder="PRIMEIRA10" />
                <Button variant="outline" onClick={aplicarCupom}>Aplicar</Button>
              </div>
              {cupomAplicado && (
                <div className="text-xs text-success">{cupomAplicado} aplicado ({descontoPct}% off)</div>
              )}
            </div>
            <div className="border-t border-border pt-4 space-y-1.5 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatBRL(subtotal)}</span></div>
              {desconto > 0 && (
                <div className="flex justify-between text-success"><span>Desconto</span><span>- {formatBRL(desconto)}</span></div>
              )}
              <div className="flex justify-between"><span>Frete</span><span>{frete === 0 ? "Grátis" : formatBRL(frete)}</span></div>
              <div className="flex justify-between pt-2 border-t border-border text-base font-bold text-foreground">
                <span>Total</span><span>{formatBRL(total)}</span>
              </div>
            </div>
            <Button className="w-full" size="lg" onClick={irParaCheckout}>Finalizar compra</Button>
          </aside>
        </div>
      )}
    </div>
  );
}