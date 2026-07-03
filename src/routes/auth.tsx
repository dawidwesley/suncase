import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

const searchSchema = z.object({ redirect: z.string().optional() });

export const Route = createFileRoute("/auth")({
  validateSearch: (s) => searchSchema.parse(s),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { redirect } = useSearch({ from: "/auth" });
  const { session, role } = useAuth();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!session) return;
    if (redirect) {
      navigate({ to: redirect as any });
    } else if (role === "admin") {
      navigate({ to: "/admin" });
    } else {
      navigate({ to: "/cliente" });
    }
  }, [session, role, redirect, navigate]);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(fd.get("email")),
      password: String(fd.get("password")),
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Bem-vindo!");
  };

  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase.auth.signUp({
      email: String(fd.get("email")),
      password: String(fd.get("password")),
      options: {
        data: { nome: String(fd.get("nome")) },
        emailRedirectTo: `${window.location.origin}/cliente`,
      },
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Conta criada! Você já pode entrar.");
  };

  return (
    <div className="mx-auto grid min-h-[70vh] max-w-md place-items-center px-4 py-10">
      <div className="w-full rounded-2xl bg-card border border-border p-6 md:p-8" style={{ boxShadow: "var(--shadow-card)" }}>
        <h1 className="font-display text-2xl font-bold text-foreground text-center mb-1">Entre na SunCase</h1>
        <p className="text-sm text-muted-foreground text-center mb-6">Acesse sua conta ou crie uma em segundos.</p>
        <Tabs defaultValue="login">
          <TabsList className="grid grid-cols-2 mb-4 w-full">
            <TabsTrigger value="login">Entrar</TabsTrigger>
            <TabsTrigger value="signup">Criar conta</TabsTrigger>
          </TabsList>
          <TabsContent value="login">
            <form onSubmit={handleLogin} className="space-y-3">
              <div><Label htmlFor="l-email">E-mail</Label><Input id="l-email" name="email" type="email" required autoComplete="email" /></div>
              <div><Label htmlFor="l-pass">Senha</Label><Input id="l-pass" name="password" type="password" required autoComplete="current-password" /></div>
              <Button className="w-full" disabled={loading}>{loading ? "Entrando…" : "Entrar"}</Button>
            </form>
          </TabsContent>
          <TabsContent value="signup">
            <form onSubmit={handleSignup} className="space-y-3">
              <div><Label htmlFor="s-nome">Nome</Label><Input id="s-nome" name="nome" required /></div>
              <div><Label htmlFor="s-email">E-mail</Label><Input id="s-email" name="email" type="email" required autoComplete="email" /></div>
              <div><Label htmlFor="s-pass">Senha</Label><Input id="s-pass" name="password" type="password" required minLength={6} autoComplete="new-password" /></div>
              <Button className="w-full" disabled={loading}>{loading ? "Criando…" : "Criar conta"}</Button>
            </form>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}