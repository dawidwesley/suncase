import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type CartItem = {
  produtoId: string;
  variacaoId: string | null;
  nome: string;
  variacaoDesc?: string | null;
  preco: number;
  imagem?: string | null;
  quantidade: number;
};

type CartCtx = {
  items: CartItem[];
  add: (item: CartItem) => void;
  remove: (produtoId: string, variacaoId: string | null) => void;
  setQty: (produtoId: string, variacaoId: string | null, quantidade: number) => void;
  clear: () => void;
  subtotal: number;
  count: number;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "suncase.cart.v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {}
  }, [items]);

  const value = useMemo<CartCtx>(() => {
    const same = (a: CartItem, pid: string, vid: string | null) =>
      a.produtoId === pid && (a.variacaoId ?? null) === (vid ?? null);
    return {
      items,
      add: (item) =>
        setItems((prev) => {
          const idx = prev.findIndex((p) => same(p, item.produtoId, item.variacaoId));
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = { ...next[idx], quantidade: next[idx].quantidade + item.quantidade };
            return next;
          }
          return [...prev, item];
        }),
      remove: (pid, vid) => setItems((prev) => prev.filter((p) => !same(p, pid, vid))),
      setQty: (pid, vid, q) =>
        setItems((prev) =>
          prev
            .map((p) => (same(p, pid, vid) ? { ...p, quantidade: Math.max(1, q) } : p))
            .filter((p) => p.quantidade > 0),
        ),
      clear: () => setItems([]),
      subtotal: items.reduce((acc, it) => acc + it.preco * it.quantidade, 0),
      count: items.reduce((acc, it) => acc + it.quantidade, 0),
    };
  }, [items]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}