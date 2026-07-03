import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/admin/cupons")({
  component: AdminCupons,
});

function AdminCupons() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: cupons = [] } = useQuery({
    queryKey: ["admin", "cupons"],
    queryFn: async () => {
      const { data, error } = await supabase.from("cupons").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const create = useMutation({
    mutationFn: async (fd: FormData) => {
      const payload = {
        codigo: String(fd.get("codigo")).toUpperCase().trim(),
        desconto_percentual: Number(fd.get("desconto")),
        ativo: true,
      };
      const { error } = await supabase.from("cupons").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Cupom criado");
      qc.invalidateQueries({ queryKey: ["admin", "cupons"] });
      setOpen(false);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const toggle = useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) => {
      const { error } = await supabase.from("cupons").update({ ativo }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "cupons"] }),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("cupons").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Cupom removido");
      qc.invalidateQueries({ queryKey: ["admin", "cupons"] });
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="font-display text-3xl font-bold text-foreground">Cupons</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="mr-1 h-4 w-4" />Novo cupom</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Novo cupom</DialogTitle></DialogHeader>
            <form onSubmit={(e) => { e.preventDefault(); create.mutate(new FormData(e.currentTarget)); }} className="space-y-3">
              <div><Label>Código</Label><Input name="codigo" required placeholder="PROMO20" /></div>
              <div><Label>Desconto (%)</Label><Input name="desconto" type="number" min={1} max={100} required /></div>
              <Button type="submit" className="w-full">Criar</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-xl bg-card border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-left">
            <tr><th className="px-4 py-2">Código</th><th className="px-4 py-2">Desconto</th><th className="px-4 py-2">Usos</th><th className="px-4 py-2">Ativo</th><th></th></tr>
          </thead>
          <tbody>
            {cupons.map((c: any) => (
              <tr key={c.id} className="border-t border-border">
                <td className="px-4 py-2 font-mono font-semibold">{c.codigo}</td>
                <td className="px-4 py-2">{c.desconto_percentual}%</td>
                <td className="px-4 py-2">{c.usos}{c.uso_maximo ? ` / ${c.uso_maximo}` : ""}</td>
                <td className="px-4 py-2"><Switch checked={c.ativo} onCheckedChange={(v) => toggle.mutate({ id: c.id, ativo: v })} /></td>
                <td className="px-4 py-2 text-right">
                  <Button size="icon" variant="ghost" onClick={() => confirm("Remover?") && del.mutate(c.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </td>
              </tr>
            ))}
            {cupons.length === 0 && (
              <tr><td colSpan={5} className="text-center py-8 text-muted-foreground">Nenhum cupom cadastrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}