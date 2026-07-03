import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { formatBRL } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/pedidos")({
  component: AdminPedidos,
});

const STATUSES = ["aguardando_pagamento", "pago", "enviado", "entregue", "cancelado"] as const;

function AdminPedidos() {
  const qc = useQueryClient();
  const { data: pedidos = [] } = useQuery({
    queryKey: ["admin", "pedidos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pedidos")
        .select("*, itens_pedido(*), profiles:cliente_id(nome, email)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const upd = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("pedidos").update({ status: status as any, updated_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Status atualizado");
      qc.invalidateQueries({ queryKey: ["admin", "pedidos"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-bold text-foreground">Pedidos</h1>
      <div className="space-y-3">
        {pedidos.map((p: any) => (
          <div key={p.id} className="rounded-xl bg-card border border-border p-5">
            <div className="flex flex-wrap justify-between items-start gap-3 mb-3">
              <div>
                <div className="font-semibold text-foreground">#{p.id.slice(0, 8)}</div>
                <div className="text-xs text-muted-foreground">
                  {p.profiles?.nome || p.profiles?.email || "—"} • {new Date(p.created_at).toLocaleString("pt-BR")}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge>{formatBRL(Number(p.total))}</Badge>
                <Select value={p.status} onValueChange={(v) => upd.mutate({ id: p.id, status: v })}>
                  <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => <SelectItem key={s} value={s}>{s.replace(/_/g, " ")}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <ul className="text-sm text-muted-foreground space-y-0.5">
              {p.itens_pedido.map((it: any) => (
                <li key={it.id}>
                  {it.quantidade}× {it.produto_nome}{it.variacao_desc ? ` (${it.variacao_desc})` : ""} — {formatBRL(Number(it.preco_unitario))}
                </li>
              ))}
            </ul>
            <div className="mt-2 text-xs text-muted-foreground">
              {p.endereco} • Tel: {p.telefone}
              {p.cupom_codigo && <> • Cupom: {p.cupom_codigo}</>}
            </div>
          </div>
        ))}
        {pedidos.length === 0 && (
          <div className="rounded-xl border border-border bg-card p-10 text-center text-muted-foreground">
            Nenhum pedido ainda.
          </div>
        )}
      </div>
    </div>
  );
}