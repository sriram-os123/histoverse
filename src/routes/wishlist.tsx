import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PhotoCard } from "@/components/PhotoCard";
import type { Photo } from "@/lib/photos";

export const Route = createFileRoute("/wishlist")({
  head: () => ({ meta: [{ title: "Saved plates — Histoverse" }] }),
  component: Wishlist,
});

function Wishlist() {
  const { user, loading } = useAuth();
  const [photos, setPhotos] = useState<Photo[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: rows } = await supabase
        .from("wishlist_items")
        .select("photo_id,created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      const ids = (rows ?? []).map((r) => r.photo_id);
      if (ids.length === 0) {
        setPhotos([]);
        return;
      }
      const { data } = await supabase.from("photos").select("*").in("id", ids);
      const order = new Map(ids.map((id, i) => [id, i]));
      const sorted = ((data as Photo[]) ?? []).sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
      setPhotos(sorted);
    })();
  }, [user]);

  if (loading) return null;
  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="display-xl">Saved plates</h1>
        <p className="mt-4 text-muted-foreground">Sign in to view your saved plates.</p>
        <Link to="/auth" className="mt-8 inline-block px-6 py-3 bg-foreground text-background">Sign in</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-6 pt-12 md:pt-20 pb-20">
      <span className="eyebrow">Personal collection</span>
      <h1 className="display-hero mt-4">Saved</h1>
      {photos.length === 0 ? (
        <p className="mt-12 text-muted-foreground">Nothing saved yet. <Link to="/archive" search={{ year: 0, category: "", country: "", sort: "year-asc", maxPrice: 0 }} className="underline">Browse the archive →</Link></p>
      ) : (
        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-14">
          {photos.map((p, i) => <PhotoCard key={p.id} photo={p} index={i + 1} />)}
        </div>
      )}
    </div>
  );
}
