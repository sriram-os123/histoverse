import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { resolveImage, formatPrice, type Photo } from "@/lib/photos";
import { toast } from "sonner";

type Props = {
  photo: Pick<Photo, "id" | "title" | "image_url" | "year" | "location" | "era" | "price_cents" | "category" | "country">;
  index?: number;
  watermark?: boolean;
};

export function PhotoCard({ photo, index, watermark = true }: Props) {
  const { user } = useAuth();
  const [wished, setWished] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("wishlist_items")
      .select("id", { head: true, count: "exact" })
      .eq("user_id", user.id)
      .eq("photo_id", photo.id)
      .then(({ count }) => setWished((count ?? 0) > 0));
  }, [user, photo.id]);

  const toggleWish = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.info("Sign in to save favorites");
      return;
    }
    if (wished) {
      await supabase.from("wishlist_items").delete().eq("user_id", user.id).eq("photo_id", photo.id);
      setWished(false);
    } else {
      const { error } = await supabase.from("wishlist_items").insert({ user_id: user.id, photo_id: photo.id });
      if (!error) setWished(true);
    }
  };

  return (
    <Link to="/photo/$id" params={{ id: photo.id }} className="group block">
      <div className="aspect-[4/5] photo-frame relative">
        <img src={resolveImage(photo.image_url)} alt={photo.title} loading="lazy" />
        {watermark && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <span className="font-display italic text-white/30 text-3xl rotate-[-22deg] tracking-widest select-none">
              Histoverse
            </span>
          </div>
        )}
        <button
          onClick={toggleWish}
          aria-label={wished ? "Remove from wishlist" : "Save to wishlist"}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-paper/80 backdrop-blur flex items-center justify-center hover:bg-paper transition"
        >
          <Heart size={16} strokeWidth={1.5} className={wished ? "fill-foreground text-foreground" : ""} />
        </button>
      </div>
      <div className="mt-3 flex justify-between gap-4 text-xs text-muted-foreground tabular">
        <span>{index ? `Plate ${String(index).padStart(3, "0")}` : photo.category ?? "—"}</span>
        <span>{photo.year ?? "—"}{photo.era ? ` · ${photo.era}` : ""}</span>
      </div>
      <h3 className="mt-2 font-display text-2xl leading-tight">{photo.title}</h3>
      <div className="mt-1 flex justify-between text-sm">
        <span className="text-muted-foreground">{photo.location}</span>
        <span className="tabular">{formatPrice(photo.price_cents)}</span>
      </div>
    </Link>
  );
}
