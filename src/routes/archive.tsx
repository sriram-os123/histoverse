import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { supabase } from "@/integrations/supabase/client";
import { PhotoCard } from "@/components/PhotoCard";
import { CATEGORIES, type Photo } from "@/lib/photos";

const searchSchema = z.object({
  year: fallback(z.number(), 0).default(0),
  category: fallback(z.string(), "").default(""),
  country: fallback(z.string(), "").default(""),
  sort: fallback(z.enum(["year-asc", "year-desc", "popularity", "price-asc", "price-desc"]), "year-asc").default("year-asc"),
  maxPrice: fallback(z.number(), 0).default(0),
});

export const Route = createFileRoute("/archive")({
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "The Archive — Histoverse" },
      { name: "description", content: "Browse the complete Histoverse collection of authenticated historical photographs." },
    ],
  }),
  component: Archive,
});

function Archive() {
  const { year, category, country, sort, maxPrice } = Route.useSearch();
  const navigate = useNavigate({ from: "/archive" });
  const [photos, setPhotos] = useState<Photo[]>([]);

  useEffect(() => {
    supabase
      .from("photos")
      .select("*")
      .order("year", { ascending: true })
      .then(({ data }) => setPhotos((data as Photo[]) ?? []));
  }, []);

  const countries = useMemo(() => Array.from(new Set(photos.map((p) => p.country).filter(Boolean) as string[])).sort(), [photos]);
  const priceMax = useMemo(() => photos.reduce((m, p) => Math.max(m, p.price_cents), 0), [photos]);

  const filtered = useMemo(() => {
    let list = [...photos];
    if (year) list = list.filter((p) => p.year === year);
    if (category) list = list.filter((p) => p.category === category);
    if (country) list = list.filter((p) => p.country === country);
    if (maxPrice > 0) list = list.filter((p) => p.price_cents <= maxPrice);
    switch (sort) {
      case "year-desc": list.sort((a, b) => (b.year ?? 0) - (a.year ?? 0)); break;
      case "popularity": list.sort((a, b) => b.popularity - a.popularity); break;
      case "price-asc": list.sort((a, b) => a.price_cents - b.price_cents); break;
      case "price-desc": list.sort((a, b) => b.price_cents - a.price_cents); break;
      default: list.sort((a, b) => (a.year ?? 0) - (b.year ?? 0));
    }
    return list;
  }, [photos, year, category, country, sort, maxPrice]);

  type SearchState = { year: number; category: string; country: string; sort: typeof sort; maxPrice: number };
  const update = (patch: Partial<SearchState>) =>
    navigate({ search: (prev: SearchState) => ({ ...prev, ...patch }) });

  const clear = () => navigate({ search: { year: 0, category: "", country: "", sort: "year-asc", maxPrice: 0 } });

  const activeFilters = (year ? 1 : 0) + (category ? 1 : 0) + (country ? 1 : 0) + (maxPrice > 0 ? 1 : 0);

  return (
    <div className="mx-auto max-w-7xl px-6 pt-12 md:pt-20">
      <span className="eyebrow">Vol. I — Catalogue Raisonné</span>
      <h1 className="display-hero mt-4">The Archive</h1>
      <p className="mt-6 max-w-xl text-muted-foreground leading-relaxed">
        {filtered.length} of {photos.length} plates.
        {year ? ` Year ${year}.` : ""}{category ? ` ${category}.` : ""}{country ? ` ${country}.` : ""}
      </p>

      {/* Filter rail */}
      <div className="mt-12 rule-top rule-bottom py-6 grid md:grid-cols-12 gap-6 items-end">
        <Field label="Year" className="md:col-span-2">
          <input
            type="number"
            value={year || ""}
            placeholder="Any"
            onChange={(e) => update({ year: parseInt(e.target.value, 10) || 0 })}
            className="w-full bg-transparent border-b border-[color:var(--rule)] py-1 tabular focus:outline-none focus:border-foreground"
          />
        </Field>
        <Field label="Category" className="md:col-span-3">
          <select value={category} onChange={(e) => update({ category: e.target.value })}
            className="w-full bg-transparent border-b border-[color:var(--rule)] py-1 focus:outline-none focus:border-foreground">
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Country" className="md:col-span-2">
          <select value={country} onChange={(e) => update({ country: e.target.value })}
            className="w-full bg-transparent border-b border-[color:var(--rule)] py-1 focus:outline-none focus:border-foreground">
            <option value="">All</option>
            {countries.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label={`Max price ${maxPrice > 0 ? `· $${(maxPrice/100).toFixed(0)}` : ""}`} className="md:col-span-2">
          <input
            type="range"
            min={0}
            max={priceMax || 10000}
            step={500}
            value={maxPrice}
            onChange={(e) => update({ maxPrice: parseInt(e.target.value, 10) })}
            className="w-full"
          />
        </Field>
        <Field label="Sort" className="md:col-span-2">
          <select value={sort} onChange={(e) => update({ sort: e.target.value as typeof sort })}
            className="w-full bg-transparent border-b border-[color:var(--rule)] py-1 focus:outline-none focus:border-foreground">
            <option value="year-asc">Year — oldest first</option>
            <option value="year-desc">Year — newest first</option>
            <option value="popularity">Popularity</option>
            <option value="price-asc">Price — low → high</option>
            <option value="price-desc">Price — high → low</option>
          </select>
        </Field>
        <div className="md:col-span-1 text-right">
          {activeFilters > 0 && (
            <button onClick={clear} className="text-xs underline underline-offset-4 hover:opacity-70">Clear</button>
          )}
        </div>
      </div>

      <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-14 pb-10">
        {filtered.map((p, i) => (
          <PhotoCard key={p.id} photo={p} index={i + 1} />
        ))}
        {filtered.length === 0 && (
          <p className="md:col-span-3 text-muted-foreground py-20 text-center">
            No plates match these filters. <Link to="/archive" search={{ year: 0, category: "", country: "", sort: "year-asc", maxPrice: 0 }} className="underline">Reset →</Link>
          </p>
        )}
      </div>
    </div>
  );
}

function Field({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="eyebrow text-muted-foreground block mb-2">{label}</span>
      {children}
    </label>
  );
}
