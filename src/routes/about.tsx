import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Histoverse" },
      { name: "description", content: "How Histoverse curates, dates and editions historical photographs from world archives." },
      { property: "og:title", content: "About — Histoverse" },
      { property: "og:description", content: "How Histoverse curates, dates and editions historical photographs from world archives." },
    ],
  }),
  component: About,
});

function About() {
  return (
    <div className="mx-auto max-w-4xl px-6 pt-12 md:pt-20 pb-20">
      <span className="eyebrow">Colophon</span>
      <h1 className="display-hero mt-4 max-w-2xl">A house for photographs that remember.</h1>

      <div className="mt-16 grid md:grid-cols-12 gap-10">
        <div className="md:col-span-4">
          <div className="eyebrow text-muted-foreground">Mission</div>
        </div>
        <div className="md:col-span-8 space-y-6 text-lg leading-relaxed">
          <p>
            Histoverse exists at the intersection of archive and atelier. We
            partner with museums, libraries and private collections to surface
            photographs of historical consequence — and we do so with one
            uncompromising rule.
          </p>
          <p>
            <em>Every plate is dated.</em> Not <span className="italic">circa</span>. Not <span className="italic">approximately</span>. A specific year, a specific place, a specific photographer
            wherever the record allows.
          </p>
        </div>
      </div>

      <div className="mt-20 grid md:grid-cols-12 gap-10 rule-top pt-12">
        <div className="md:col-span-4">
          <div className="eyebrow text-muted-foreground">Process</div>
        </div>
        <div className="md:col-span-8 space-y-8">
          <Step n="01" title="Sourcing">
            We draw from over forty institutional archives — the Library of
            Congress, Magnum, Smithsonian, Royal Photographic Society and others
            — alongside vetted private holdings.
          </Step>
          <Step n="02" title="Verification">
            Dates are corroborated against contemporary newspapers, accession
            ledgers and the photographer's own notebooks.
          </Step>
          <Step n="03" title="Editioning">
            Selected plates are reproduced as limited archival prints on cotton
            rag paper, signed and numbered by the Histoverse atelier.
          </Step>
        </div>
      </div>
    </div>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-baseline gap-4">
        <span className="font-display text-3xl tabular text-muted-foreground">{n}</span>
        <h3 className="font-display text-3xl">{title}</h3>
      </div>
      <p className="mt-3 text-muted-foreground leading-relaxed">{children}</p>
    </div>
  );
}
