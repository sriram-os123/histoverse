import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { resolveImage, formatPrice } from "@/lib/photos";

export const Route = createFileRoute("/photo/$id")({
  component: PhotoDetail,
});

type Photo = {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
  year: number | null;
  date_taken: string | null;
  location: string | null;
  era: string | null;
  category: string | null;
  country: string | null;
  photographer: string | null;
  source: string | null;
  price_cents: number;
};

function PhotoDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    supabase.from("photos").select("*").eq("id", id).single().then(({ data }) => {
      setPhoto((data as Photo) ?? null);
    });
  }, [id]);

  const toggleWish = async () => {
    if (!user) { navigate({ to: "/auth" }); return; }
    if (!photo) return;
    const { data: existing } = await supabase.from("wishlist_items").select("id").eq("user_id", user.id).eq("photo_id", photo.id).maybeSingle();
    if (existing) {
      await supabase.from("wishlist_items").delete().eq("id", existing.id);
      toast.success("Removed from saved");
    } else {
      await supabase.from("wishlist_items").insert({ user_id: user.id, photo_id: photo.id });
      toast.success("Saved to wishlist");
    }
  };

  const addToCart = async () => {
    if (!user) {
      navigate({ to: "/auth" });
      return;
    }
    if (!photo) return;
    setAdding(true);
    const { error } = await supabase.from("cart_items").insert({ user_id: user.id, photo_id: photo.id });
    setAdding(false);
    if (error) {
      if (error.code === "23505") toast.info("Already in your cart");
      else toast.error(error.message);
      return;
    }
    toast.success("Added to cart");
  };

  if (!photo) return <div className="mx-auto max-w-7xl px-6 py-20 text-muted-foreground">Loading plate…</div>;

  return (
    <div className="mx-auto max-w-7xl px-6 pt-10 md:pt-16">
      <Link to="/archive" search={{ year: 0, category: "", country: "", sort: "year-asc", maxPrice: 0 }} className="text-sm text-muted-foreground hover:opacity-70">← Back to archive</Link>

      <div className="mt-8 grid lg:grid-cols-12 gap-12">
        <div className="lg:col-span-7">
          <div className="photo-frame aspect-[4/5] relative">
            <img src={resolveImage(photo.image_url)} alt={photo.title} />
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <span className="font-display italic text-white/25 text-6xl rotate-[-22deg] tracking-widest select-none">Histoverse</span>
            </div>
          </div>
          <div className="mt-3 flex justify-between text-xs text-muted-foreground tabular">
            <span>{photo.photographer}</span>
            <span>{photo.source}</span>
          </div>
        </div>

        <aside className="lg:col-span-5 lg:sticky lg:top-28 self-start">
          <span className="eyebrow text-muted-foreground">{photo.era}{photo.category ? ` · ${photo.category}` : ""}</span>
          <h1 className="display-xl mt-3">{photo.title}</h1>

          <dl className="mt-8 rule-top rule-bottom divide-y divide-[color:var(--rule)] text-sm">
            <Row label="Year" value={photo.year?.toString() ?? "—"} />
            <Row label="Location" value={photo.location ?? "—"} />
            <Row label="Country" value={photo.country ?? "—"} />
            <Row label="Photographer" value={photo.photographer ?? "—"} />
            <Row label="Source archive" value={photo.source ?? "—"} />
            <Row label="Edition" value="Limited / 250" />
          </dl>

          {photo.description && (
            <p className="mt-8 leading-relaxed text-muted-foreground">{photo.description}</p>
          )}

          <div className="mt-10 flex items-center justify-between">
            <div>
              <div className="eyebrow text-muted-foreground">Print, archival</div>
              <div className="font-display text-4xl mt-1 tabular">{formatPrice(photo.price_cents)}</div>
            </div>
            <div className="flex gap-3">
              <button onClick={toggleWish} className="px-4 py-4 border border-foreground text-sm hover:bg-foreground hover:text-background transition">♥ Save</button>
              <button onClick={addToCart} disabled={adding} className="px-8 py-4 bg-foreground text-background text-sm tracking-wide hover:opacity-85 disabled:opacity-50 transition">
                {adding ? "Adding…" : "Add to cart"}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular">{value}</dd>
    </div>
  );
}
