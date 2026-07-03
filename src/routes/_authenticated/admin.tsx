import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { LayoutDashboard, Package, ShoppingBag, Tag } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminLayout,
});

function AdminLayout() {
  const { role, loading, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user && role && role !== "admin") {
      navigate({ to: "/cliente", replace: true });
    }
  }, [role, loading, user, navigate]);

  if (loading || !role) {
    return <div className="mx-auto max-w-6xl px-4 py-16 text-center text-muted-foreground">Carregando…</div>;
  }
  if (role !== "admin") {
    return <div className="mx-auto max-w-6xl px-4 py-16 text-center text-muted-foreground">Acesso restrito.</div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 grid gap-6 md:grid-cols-[220px_1fr]">
      <aside className="rounded-xl bg-sidebar text-sidebar-foreground p-4 h-fit md:sticky md:top-20">
        <div className="font-display font-bold text-lg mb-4 px-2">Admin</div>
        <nav className="space-y-1 text-sm">
          <NavItem to="/admin" icon={LayoutDashboard} label="Dashboard" exact />
          <NavItem to="/admin/produtos" icon={Package} label="Produtos" />
          <NavItem to="/admin/pedidos" icon={ShoppingBag} label="Pedidos" />
          <NavItem to="/admin/cupons" icon={Tag} label="Cupons" />
        </nav>
      </aside>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  );
}

function NavItem({ to, icon: Icon, label, exact }: { to: string; icon: any; label: string; exact?: boolean }) {
  return (
    <Link
      to={to as any}
      activeOptions={{ exact }}
      activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}
      className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-sidebar-accent transition-colors"
    >
      <Icon className="h-4 w-4" /> {label}
    </Link>
  );
}