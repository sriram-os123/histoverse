import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { resolveImage, formatPrice } from "@/lib/photos";

export const Route = createFileRoute("/cart")({
  head: () => ({ meta: [{ title: "Cart — Histoverse" }] }),
  component: Cart,
});

type CartRow = {
  id: string;
  photo: {
    id: string;
    title: string;
    image_url: string;
    year: number | null;
    location: string | null;
    price_cents: number;
  };
};

function Cart() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<CartRow[]>([]);
  const [checkingOut, setCheckingOut] = useState(false);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("cart_items")
      .select("id, photo:photos(id,title,image_url,year,location,price_cents)")
      .eq("user_id", user.id);
    setItems((data as unknown as CartRow[]) ?? []);
  };

  useEffect(() => {
    if (user) load();
  }, [user]);

  if (loading) return null;
  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="display-xl">Your cart is sealed</h1>
        <p className="mt-4 text-muted-foreground">Sign in to view and check out your plates.</p>
        <Link to="/auth" className="mt-8 inline-block px-6 py-3 bg-foreground text-background">Sign in</Link>
      </div>
    );
  }

  const total = items.reduce((s, i) => s + i.photo.price_cents, 0);

  const remove = async (cartId: string) => {
    await supabase.from("cart_items").delete().eq("id", cartId);
    load();
  };

  const checkout = async () => {
    if (items.length === 0) return;
    setCheckingOut(true);
    const { data: order, error } = await supabase
      .from("orders")
      .insert({ user_id: user.id, total_cents: total })
      .select()
      .single();
    if (error || !order) {
      toast.error("Checkout failed");
      setCheckingOut(false);
      return;
    }
    const orderItems = items.map((i) => ({
      order_id: order.id,
      photo_id: i.photo.id,
      price_cents: i.photo.price_cents,
    }));
    await supabase.from("order_items").insert(orderItems);
    await supabase.from("cart_items").delete().eq("user_id", user.id);
    toast.success("Order complete");
    navigate({ to: "/orders" });
  };

  return (
    <div className="mx-auto max-w-5xl px-6 pt-12 md:pt-20 pb-20">
      <span className="eyebrow">Receipt of purchase</span>
      <h1 className="display-hero mt-4">Cart</h1>

      {items.length === 0 ? (
        <p className="mt-12 text-muted-foreground">No plates selected. <Link to="/archive" className="underline">Browse the archive →</Link></p>
      ) : (
        <>
          <div className="mt-12 rule-top">
            {items.map((i) => (
              <div key={i.id} className="grid grid-cols-12 gap-6 py-6 rule-bottom items-center">
                <div className="col-span-3 sm:col-span-2 aspect-[4/5] photo-frame">
                  <img src={resolveImage(i.photo.image_url)} alt={i.photo.title} loading="lazy" />
                </div>
                <div className="col-span-6 sm:col-span-7">
                  <Link to="/photo/$id" params={{ id: i.photo.id }} className="font-display text-2xl hover:underline underline-offset-4">
                    {i.photo.title}
                  </Link>
                  <div className="text-sm text-muted-foreground mt-1 tabular">{i.photo.location} · {i.photo.year}</div>
                  <button onClick={() => remove(i.id)} className="text-xs text-muted-foreground mt-3 hover:text-foreground underline underline-offset-2">Remove</button>
                </div>
                <div className="col-span-3 text-right tabular">{formatPrice(i.photo.price_cents)}</div>
              </div>
            ))}
          </div>

          <div className="mt-10 flex items-end justify-between">
            <div>
              <div className="eyebrow text-muted-foreground">Subtotal · {items.length} plates</div>
              <div className="font-display text-5xl mt-1 tabular">{formatPrice(total)}</div>
            </div>
            <button
              onClick={checkout}
              disabled={checkingOut}
              className="px-10 py-4 bg-foreground text-background text-sm tracking-wide hover:opacity-85 disabled:opacity-50"
            >
              {checkingOut ? "Processing…" : "Checkout"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
