import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart";
import { formatBRL } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const WHATSAPP = "5511900000000";

export const Route = createFileRoute("/_authenticated/cliente/checkout")({
  component: CheckoutPage,
});

function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, clear } = useCart();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState({ cupomAplicado: null as string | null, descontoPct: 0, frete: 0 });

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("suncase.checkout");
      if (raw) {
        const parsed = JSON.parse(raw);
        setMeta({
          cupomAplicado: parsed.cupomAplicado ?? null,
          descontoPct: Number(parsed.descontoPct) || 0,
          frete: Number(parsed.frete) || 0,
        });
      }
    } catch {}
  }, []);

  const desconto = subtotal * (meta.descontoPct / 100);
  const total = Math.max(0, subtotal - desconto + meta.frete);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    if (items.length === 0) {
      toast.error("Carrinho vazio");
      return;
    }
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const endereco = String(fd.get("endereco"));
    const telefone = String(fd.get("telefone"));
    const observacoes = String(fd.get("observacoes") ?? "");

    const { data: pedido, error: e1 } = await supabase
      .from("pedidos")
      .insert({
        cliente_id: user.id,
        subtotal,
        desconto,
        frete: meta.frete,
        total,
        cupom_codigo: meta.cupomAplicado,
        endereco,
        telefone,
        observacoes,
      })
      .select()
      .single();
    if (e1 || !pedido) {
      setLoading(false);
      toast.error("Erro ao criar pedido: " + (e1?.message ?? ""));
      return;
    }

    const { error: e2 } = await supabase.from("itens_pedido").insert(
      items.map((it) => ({
        pedido_id: pedido.id,
        produto_id: it.produtoId,
        variacao_id: it.variacaoId,
        produto_nome: it.nome,
        variacao_desc: it.variacaoDesc ?? null,
        quantidade: it.quantidade,
        preco_unitario: it.preco,
      })),
    );
    setLoading(false);
    if (e2) {
      toast.error("Erro ao salvar itens: " + e2.message);
      return;
    }

    const linhas = items.map(
      (it) =>
        `• ${it.quantidade}x ${it.nome}${it.variacaoDesc ? ` (${it.variacaoDesc})` : ""} — ${formatBRL(it.preco * it.quantidade)}`,
    );
    const msg = [
      `*Novo pedido SunCase* #${pedido.id.slice(0, 8)}`,
      "",
      ...linhas,
      "",
      `Total: ${formatBRL(total)}`,
      `Endereço: ${endereco}`,
      `Telefone: ${telefone}`,
    ].join("\n");
    const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;

    clear();
    sessionStorage.removeItem("suncase.checkout");
    toast.success("Pedido criado!");
    window.open(url, "_blank");
    navigate({ to: "/cliente" });
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-muted-foreground mb-3">Seu carrinho está vazio.</p>
        <Link to="/"><Button>Ver produtos</Button></Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 grid gap-6 md:grid-cols-[1fr_320px]">
      <form onSubmit={submit} className="space-y-4 rounded-xl bg-card border border-border p-6">
        <h1 className="font-display text-2xl font-bold text-foreground">Dados de entrega</h1>
        <div>
          <Label htmlFor="endereco">Endereço completo</Label>
          <Textarea id="endereco" name="endereco" required rows={3} placeholder="Rua, número, bairro, cidade, estado, CEP" />
        </div>
        <div>
          <Label htmlFor="telefone">Telefone (WhatsApp)</Label>
          <Input id="telefone" name="telefone" required placeholder="(11) 90000-0000" />
        </div>
        <div>
          <Label htmlFor="observacoes">Observações</Label>
          <Textarea id="observacoes" name="observacoes" rows={2} placeholder="Opcional" />
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? "Enviando…" : "Finalizar pedido no WhatsApp"}
        </Button>
        <p className="text-xs text-muted-foreground text-center">
          O pagamento é combinado no WhatsApp. Você receberá as instruções em seguida.
        </p>
      </form>

      <aside className="rounded-xl bg-card border border-border p-5 h-fit text-sm space-y-1.5">
        <div className="font-semibold text-foreground mb-2">Resumo</div>
        {items.map((it) => (
          <div key={`${it.produtoId}-${it.variacaoId ?? ""}`} className="flex justify-between">
            <span className="truncate mr-2">{it.quantidade}× {it.nome}</span>
            <span>{formatBRL(it.preco * it.quantidade)}</span>
          </div>
        ))}
        <div className="border-t border-border pt-2 mt-2 space-y-1">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatBRL(subtotal)}</span></div>
          {desconto > 0 && (
            <div className="flex justify-between text-success"><span>Desconto</span><span>-{formatBRL(desconto)}</span></div>
          )}
          <div className="flex justify-between"><span>Frete</span><span>{meta.frete === 0 ? "Grátis" : formatBRL(meta.frete)}</span></div>
          <div className="flex justify-between pt-2 border-t border-border font-bold text-foreground">
            <span>Total</span><span>{formatBRL(total)}</span>
          </div>
        </div>
      </aside>
    </div>
  );
}