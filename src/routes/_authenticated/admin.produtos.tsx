import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatBRL } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/produtos")({
  component: AdminProdutos,
});

type Produto = any;

function AdminProdutos() {
  const qc = useQueryClient();
  const { data: produtos = [] } = useQuery({
    queryKey: ["admin", "produtos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("produtos").select("*, variacoes_produto(*)").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("produtos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Produto removido");
      qc.invalidateQueries({ queryKey: ["admin", "produtos"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold text-foreground">Produtos</h1>
        <ProdutoDialog trigger={<Button><Plus className="mr-1 h-4 w-4" /> Novo produto</Button>} />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-left">
            <tr>
              <th className="px-4 py-2">Produto</th>
              <th className="px-4 py-2">Preço</th>
              <th className="px-4 py-2">Estoque</th>
              <th className="px-4 py-2">Variações</th>
              <th className="px-4 py-2">Ativo</th>
              <th className="px-4 py-2 w-24"></th>
            </tr>
          </thead>
          <tbody>
            {produtos.map((p: Produto) => (
              <tr key={p.id} className="border-t border-border">
                <td className="px-4 py-2 font-medium">{p.nome}</td>
                <td className="px-4 py-2">{formatBRL(Number(p.preco))}</td>
                <td className="px-4 py-2">{p.estoque}</td>
                <td className="px-4 py-2">{p.variacoes_produto?.length ?? 0}</td>
                <td className="px-4 py-2">{p.ativo ? "Sim" : "Não"}</td>
                <td className="px-4 py-2">
                  <div className="flex gap-1">
                    <ProdutoDialog produto={p} trigger={<Button size="icon" variant="ghost"><Pencil className="h-4 w-4" /></Button>} />
                    <Button size="icon" variant="ghost" onClick={() => confirm("Remover?") && del.mutate(p.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {produtos.length === 0 && (
              <tr><td colSpan={6} className="text-center py-8 text-muted-foreground">Nenhum produto cadastrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ProdutoDialog({ produto, trigger }: { produto?: Produto; trigger: React.ReactNode }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [ativo, setAtivo] = useState<boolean>(produto?.ativo ?? true);
  const [imagens, setImagens] = useState<string>(produto?.imagens?.join("\n") ?? "");
  const [variacoes, setVariacoes] = useState<Array<{ id?: string; cor: string; tamanho: string; sku: string; estoque: number }>>(
    (produto?.variacoes_produto ?? []).map((v: any) => ({
      id: v.id, cor: v.cor ?? "", tamanho: v.tamanho ?? "", sku: v.sku ?? "", estoque: v.estoque ?? 0,
    })),
  );

  const save = useMutation({
    mutationFn: async (fd: FormData) => {
      const payload = {
        nome: String(fd.get("nome")),
        descricao: String(fd.get("descricao") ?? ""),
        preco: Number(fd.get("preco")),
        preco_original: fd.get("preco_original") ? Number(fd.get("preco_original")) : null,
        categoria: String(fd.get("categoria") ?? "geral"),
        estoque: Number(fd.get("estoque") ?? 0),
        ativo,
        destaque: fd.get("destaque") === "on",
        imagens: imagens.split("\n").map((s) => s.trim()).filter(Boolean),
      };
      let produtoId = produto?.id;
      if (produto) {
        const { error } = await supabase.from("produtos").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", produto.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("produtos").insert(payload).select().single();
        if (error) throw error;
        produtoId = data.id;
      }

      // Sync variações: delete existing then re-insert (simplest for MVP)
      if (produto) await supabase.from("variacoes_produto").delete().eq("produto_id", produto.id);
      const rows = variacoes
        .filter((v) => v.cor || v.tamanho || v.sku)
        .map((v) => ({
          produto_id: produtoId!, cor: v.cor || null, tamanho: v.tamanho || null,
          sku: v.sku || null, estoque: Number(v.estoque) || 0,
        }));
      if (rows.length > 0) {
        const { error } = await supabase.from("variacoes_produto").insert(rows);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(produto ? "Produto atualizado" : "Produto criado");
      qc.invalidateQueries({ queryKey: ["admin", "produtos"] });
      qc.invalidateQueries({ queryKey: ["produtos", "ativos"] });
      setOpen(false);
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{produto ? "Editar produto" : "Novo produto"}</DialogTitle></DialogHeader>
        <form
          onSubmit={(e) => { e.preventDefault(); save.mutate(new FormData(e.currentTarget)); }}
          className="space-y-3"
        >
          <div><Label>Nome</Label><Input name="nome" required defaultValue={produto?.nome} /></div>
          <div className="grid grid-cols-3 gap-2">
            <div><Label>Preço</Label><Input name="preco" type="number" step="0.01" required defaultValue={produto?.preco} /></div>
            <div><Label>Preço original</Label><Input name="preco_original" type="number" step="0.01" defaultValue={produto?.preco_original ?? ""} /></div>
            <div><Label>Estoque</Label><Input name="estoque" type="number" defaultValue={produto?.estoque ?? 0} /></div>
          </div>
          <div><Label>Categoria</Label><Input name="categoria" defaultValue={produto?.categoria ?? "geral"} /></div>
          <div><Label>Descrição</Label><Textarea name="descricao" rows={3} defaultValue={produto?.descricao} /></div>
          <div><Label>Imagens (uma URL por linha)</Label>
            <Textarea value={imagens} onChange={(e) => setImagens(e.target.value)} rows={3} placeholder="/images/produto-1.jpg" />
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-sm"><Switch checked={ativo} onCheckedChange={setAtivo} /> Ativo</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="destaque" defaultChecked={produto?.destaque} /> Destaque</label>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>Variações (cor/tamanho)</Label>
              <Button type="button" size="sm" variant="outline"
                onClick={() => setVariacoes([...variacoes, { cor: "", tamanho: "", sku: "", estoque: 0 }])}>
                <Plus className="h-3 w-3 mr-1" /> Adicionar
              </Button>
            </div>
            <div className="space-y-2">
              {variacoes.map((v, i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_1fr_80px_auto] gap-2">
                  <Input placeholder="Cor" value={v.cor} onChange={(e) => setVariacoes(variacoes.map((x, j) => j === i ? { ...x, cor: e.target.value } : x))} />
                  <Input placeholder="Tamanho" value={v.tamanho} onChange={(e) => setVariacoes(variacoes.map((x, j) => j === i ? { ...x, tamanho: e.target.value } : x))} />
                  <Input placeholder="SKU" value={v.sku} onChange={(e) => setVariacoes(variacoes.map((x, j) => j === i ? { ...x, sku: e.target.value } : x))} />
                  <Input type="number" placeholder="Estoque" value={v.estoque} onChange={(e) => setVariacoes(variacoes.map((x, j) => j === i ? { ...x, estoque: Number(e.target.value) } : x))} />
                  <Button type="button" size="icon" variant="ghost" onClick={() => setVariacoes(variacoes.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={save.isPending}>
            {save.isPending ? "Salvando…" : "Salvar"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}