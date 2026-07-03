import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { formatBRL } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/cliente")({
  component: ClientePage,
});

const STATUS_LABEL: Record<string, { label: string; variant: string }> = {
  aguardando_pagamento: { label: "Aguardando pagamento", variant: "secondary" },
  pago: { label: "Pago", variant: "default" },
  enviado: { label: "Enviado", variant: "default" },
  entregue: { label: "Entregue", variant: "default" },
  cancelado: { label: "Cancelado", variant: "destructive" },
};

function ClientePage() {
  const { user } = useAuth();
  const { data: pedidos = [] } = useQuery({
    queryKey: ["meus-pedidos", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pedidos")
        .select("id, status, total, created_at, itens_pedido(id, produto_nome, quantidade, preco_unitario)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-3xl font-bold text-foreground">Meus pedidos</h1>
        <Link to="/" className="text-sm text-primary hover:underline">Continuar comprando →</Link>
      </div>

      {pedidos.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center text-muted-foreground">
          Você ainda não fez nenhum pedido.
        </div>
      ) : (
        <div className="space-y-3">
          {pedidos.map((p: any) => {
            const info = STATUS_LABEL[p.status] ?? { label: p.status, variant: "secondary" };
            return (
              <div key={p.id} className="rounded-xl bg-card border border-border p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div>
                    <div className="text-xs text-muted-foreground">Pedido #{p.id.slice(0, 8)}</div>
                    <div className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString("pt-BR")}</div>
                  </div>
                  <Badge variant={info.variant as any}>{info.label}</Badge>
                </div>
                <ul className="text-sm text-muted-foreground space-y-0.5 mb-2">
                  {p.itens_pedido.map((it: any) => (
                    <li key={it.id}>{it.quantidade}× {it.produto_nome}</li>
                  ))}
                </ul>
                <div className="text-right font-bold text-foreground">{formatBRL(Number(p.total))}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}