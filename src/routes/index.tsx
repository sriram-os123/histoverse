import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PhotoCard } from "@/components/PhotoCard";
import { WorldMapPhotos } from "@/components/WorldMapPhotos";
import type { Photo } from "@/lib/photos";
import heroImg from "@/assets/hero-nyc.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Histoverse — Search History by Year" },
      { name: "description", content: "Search authenticated historical photographs by year. Verified timestamps, archival provenance." },
      { property: "og:title", content: "Histoverse — Search History by Year" },
      { property: "og:description", content: "Search authenticated historical photographs by year. Verified timestamps, archival provenance." },
    ],
  }),
  component: Index,
});

function Index() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [year, setYear] = useState("");
  const [featured, setFeatured] = useState<Photo[]>([]);
  const [mapPhotos, setMapPhotos] = useState<Photo[]>([]);
  const [trending, setTrending] = useState<{ year: number; count: number }[]>([]);
  const [recentSearches, setRecentSearches] = useState<number[]>([]);
  const [yearRange, setYearRange] = useState<{ min: number; max: number } | null>(null);

  useEffect(() => {
    supabase
      .from("photos")
      .select("*")
      .eq("featured", true)
      .limit(4)
      .then(({ data }) => setFeatured((data as Photo[]) ?? []));

    supabase
      .from("photos")
      .select("*")
      .not("country", "is", null)
      .order("popularity", { ascending: false })
      .limit(20)
      .then(({ data }) => setMapPhotos((data as Photo[]) ?? []));

    supabase
      .from("photos")
      .select("year")
      .order("year", { ascending: true })
      .then(({ data }) => {
        const years = (data ?? []).map((r) => r.year).filter((y): y is number => y !== null);
        if (years.length) setYearRange({ min: years[0], max: years[years.length - 1] });
      });

    // Trending: most-popular years across catalog (proxy via photo popularity sums)
    supabase
      .from("photos")
      .select("year,popularity")
      .then(({ data }) => {
        const buckets = new Map<number, number>();
        (data ?? []).forEach((r: { year: number | null; popularity: number }) => {
          if (r.year == null) return;
          buckets.set(r.year, (buckets.get(r.year) ?? 0) + r.popularity);
        });
        const arr = Array.from(buckets.entries())
          .map(([year, count]) => ({ year, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 8);
        setTrending(arr);
      });
  }, []);

  useEffect(() => {
    if (!user) {
      setRecentSearches([]);
      return;
    }
    supabase
      .from("search_history")
      .select("year,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => {
        const seen = new Set<number>();
        const out: number[] = [];
        (data ?? []).forEach((r: { year: number }) => {
          if (!seen.has(r.year)) {
            seen.add(r.year);
            out.push(r.year);
          }
        });
        setRecentSearches(out.slice(0, 6));
      });
  }, [user]);

  const goToYear = async (y: number) => {
    if (user) {
      await supabase.from("search_history").insert({ user_id: user.id, year: y });
    }
    navigate({ to: "/archive", search: { year: y, category: "", country: "", sort: "year-asc", maxPrice: 0 } });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const n = parseInt(year, 10);
    if (!Number.isFinite(n)) return;
    goToYear(n);
  };

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-6 pt-12 md:pt-20 pb-8">
          <div className="flex items-end justify-between mb-6">
            <span className="eyebrow">Vol. I — The Archive</span>
            {yearRange && <span className="eyebrow tabular text-muted-foreground">Est. {yearRange.min} → {yearRange.max}</span>}
          </div>
          <h1 className="display-hero max-w-5xl">
            History,<br />
            <em className="italic font-normal">timestamped.</em>
          </h1>

          <div className="mt-10 grid md:grid-cols-12 gap-8 items-end">
            <p className="md:col-span-5 text-lg leading-relaxed text-muted-foreground">
              A curated marketplace of authenticated historical photography. Search by exact year — every plate is dated, sourced, and verified.
            </p>
            <form onSubmit={onSubmit} className="md:col-span-7 flex gap-3">
              <div className="flex-1 rule-bottom flex items-baseline gap-3 pb-2">
                <span className="eyebrow text-muted-foreground">Year</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1800}
                  max={2025}
                  placeholder="e.g. 1947"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="flex-1 bg-transparent font-display text-3xl tabular focus:outline-none placeholder:text-muted-foreground/50"
                />
              </div>
              <button type="submit" className="px-6 bg-foreground text-background text-sm tracking-wide hover:opacity-85">
                Search
              </button>
            </form>
          </div>

          {/* Year suggestions */}
          <div className="mt-10 grid md:grid-cols-2 gap-10">
            {recentSearches.length > 0 && (
              <div>
                <span className="eyebrow text-muted-foreground">Recently searched</span>
                <div className="mt-3 flex flex-wrap gap-2">
                  {recentSearches.map((y) => (
                    <button key={y} onClick={() => goToYear(y)} className="px-3 py-1.5 text-sm border border-border tabular hover:border-foreground transition">
                      {y}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {trending.length > 0 && (
              <div>
                <span className="eyebrow text-muted-foreground">Trending years</span>
                <div className="mt-3 flex flex-wrap gap-2">
                  {trending.map((t) => (
                    <button key={t.year} onClick={() => goToYear(t.year)} className="px-3 py-1.5 text-sm border border-border tabular hover:border-foreground transition">
                      {t.year}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-6 mt-8">
          <div className="aspect-[21/9] photo-frame">
            <img src={heroImg} alt="Manhattan skyline 1932" width={1920} height={820} />
          </div>
          <div className="mt-3 flex justify-between text-xs text-muted-foreground tabular">
            <span>Plate 001 — Manhattan Skyline</span>
            <span>New York, USA — 1932</span>
          </div>
        </div>
      </section>

      {/* WORLD MAP */}
      <section className="mx-auto max-w-7xl px-6 mt-32">
        <div className="rule-bottom pb-4 mb-8 flex items-end justify-between">
          <div>
            <span className="eyebrow text-muted-foreground">Cartography</span>
            <h2 className="display-xl mt-2">An atlas of moments.</h2>
          </div>
          <p className="hidden md:block max-w-xs text-sm text-muted-foreground leading-relaxed">
            Every photograph traced to its place of origin. Hover any plate to bring it into focus.
          </p>
        </div>
        <WorldMapPhotos photos={mapPhotos} />
      </section>

      {/* FEATURED COLLECTION */}
      <section className="mx-auto max-w-7xl px-6 mt-32">
        <div className="rule-bottom pb-4 mb-10 flex items-end justify-between">
          <h2 className="display-xl">Featured collection</h2>
          <Link to="/archive" search={{ year: 0, category: "", country: "", sort: "year-asc", maxPrice: 0 }} className="text-sm underline underline-offset-4 hover:opacity-70">
            See all →
          </Link>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-12">
          {featured.map((p, i) => (
            <PhotoCard key={p.id} photo={p} index={i + 1} />
          ))}
        </div>
      </section>

      {/* MANIFESTO */}
      <section className="mt-32 rule-top rule-bottom">
        <div className="mx-auto max-w-7xl px-6 py-20 grid md:grid-cols-3 gap-12">
          <div>
            <div className="eyebrow text-muted-foreground mb-4">№ 01</div>
            <h3 className="font-display text-3xl mb-3">Verified provenance</h3>
            <p className="text-muted-foreground leading-relaxed">Every plate is traceable to its archive of origin, with photographer attribution and accession metadata.</p>
          </div>
          <div>
            <div className="eyebrow text-muted-foreground mb-4">№ 02</div>
            <h3 className="font-display text-3xl mb-3">Accurate timestamps</h3>
            <p className="text-muted-foreground leading-relaxed">Dates are cross-referenced against contemporary records — no circa-this, no approximate-that.</p>
          </div>
          <div>
            <div className="eyebrow text-muted-foreground mb-4">№ 03</div>
            <h3 className="font-display text-3xl mb-3">Editioned prints</h3>
            <p className="text-muted-foreground leading-relaxed">Limited archival reproductions on cotton rag paper, signed and numbered by the Histoverse atelier.</p>
          </div>
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="mx-auto max-w-3xl px-6 mt-24 mb-24 text-center">
        <span className="eyebrow text-muted-foreground">Dispatch</span>
        <h2 className="display-xl mt-3">New plates, every Sunday.</h2>
        <p className="mt-4 text-muted-foreground">Curated finds from the world's archives, sent in a single weekly email.</p>
        <form
          onSubmit={(e) => { e.preventDefault(); (e.currentTarget as HTMLFormElement).reset(); import("sonner").then(({ toast }) => toast.success("You're on the list.")); }}
          className="mt-8 flex max-w-md mx-auto gap-3 rule-bottom pb-2"
        >
          <input type="email" required placeholder="you@archive.com" className="flex-1 bg-transparent focus:outline-none" />
          <button className="text-sm underline underline-offset-4">Subscribe →</button>
        </form>
      </section>
    </div>
  );
}
