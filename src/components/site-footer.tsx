export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-secondary/40 mt-16">
      <div className="mx-auto max-w-7xl px-4 py-10 grid gap-8 md:grid-cols-3">
        <div>
          <div className="font-display text-lg font-bold text-foreground">
            Sun<span className="text-accent">Case</span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground max-w-xs">
            Capas e acessórios premium para o seu celular. Frete rápido para todo o Brasil.
          </p>
        </div>
        <div className="text-sm">
          <div className="font-semibold text-foreground mb-2">Ajuda</div>
          <ul className="space-y-1 text-muted-foreground">
            <li>Trocas e devoluções</li>
            <li>Prazo de entrega</li>
            <li>Pagamentos seguros</li>
          </ul>
        </div>
        <div className="text-sm">
          <div className="font-semibold text-foreground mb-2">Contato</div>
          <ul className="space-y-1 text-muted-foreground">
            <li>WhatsApp: (11) 90000-0000</li>
            <li>contato@suncase.com.br</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} SunCase. Todos os direitos reservados.
      </div>
    </footer>
  );
}