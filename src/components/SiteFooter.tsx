export function SiteFooter() {
  return (
    <footer className="rule-top mt-32">
      <div className="mx-auto max-w-7xl px-6 py-12 grid gap-10 md:grid-cols-4 text-sm">
        <div className="md:col-span-2">
          <div className="font-display text-3xl">Histoverse</div>
          <p className="mt-3 text-muted-foreground max-w-sm leading-relaxed">
            A curated archive of authenticated historical photography, sourced
            with verifiable timestamps from museum collections worldwide.
          </p>
        </div>
        <div>
          <div className="eyebrow text-muted-foreground mb-3">Browse</div>
          <ul className="space-y-2">
            <li>The Archive</li>
            <li>By Era</li>
            <li>By Region</li>
            <li>Featured Prints</li>
          </ul>
        </div>
        <div>
          <div className="eyebrow text-muted-foreground mb-3">House</div>
          <ul className="space-y-2">
            <li>Provenance</li>
            <li>Licensing</li>
            <li>Press</li>
            <li>Contact</li>
          </ul>
        </div>
      </div>
      <div className="rule-top">
        <div className="mx-auto max-w-7xl px-6 py-5 flex justify-between text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} Histoverse Editions</span>
          <span className="tabular">EST. MMXXIV</span>
        </div>
      </div>
    </footer>
  );
}
