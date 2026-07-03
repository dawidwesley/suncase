import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatBRL } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: AdminDashboard,
});

function AdminDashboard() {
  const { data: stats } = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const [pedidos, produtos] = await Promise.all([
        supabase.from("pedidos").select("id, total, status, created_at"),
        supabase.from("produtos").select("id, ativo"),
      ]);
      const p = pedidos.data ?? [];
      const receita = p.filter((x) => x.status !== "cancelado").reduce((a, b) => a + Number(b.total), 0);
      return {
        total_pedidos: p.length,
        receita,
        pendentes: p.filter((x) => x.status === "aguardando_pagamento").length,
        produtos_ativos: (produtos.data ?? []).filter((x) => x.ativo).length,
        ultimos: p.slice(-5).reverse(),
      };
    },
  });

  const cards = [
    { label: "Pedidos", value: stats?.total_pedidos ?? 0 },
    { label: "Receita", value: formatBRL(stats?.receita ?? 0) },
    { label: "Aguardando pagamento", value: stats?.pendentes ?? 0 },
    { label: "Produtos ativos", value: stats?.produtos_ativos ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold text-foreground">Dashboard</h1>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl bg-card border border-border p-5">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">{c.label}</div>
            <div className="mt-1 text-2xl font-bold text-foreground">{c.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}