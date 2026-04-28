import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { resolveImage, formatPrice } from "@/lib/photos";

export const Route = createFileRoute("/orders")({
  head: () => ({ meta: [{ title: "Orders — Histoverse" }] }),
  component: Orders,
});

type Order = {
  id: string;
  total_cents: number;
  status: string;
  created_at: string;
  order_items: {
    id: string;
    price_cents: number;
    photo: { id: string; title: string; image_url: string; year: number | null; download_url: string | null };
  }[];
};

function Orders() {
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("orders")
      .select("id,total_cents,status,created_at,order_items(id,price_cents,photo:photos(id,title,image_url,year,download_url))")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => setOrders((data as unknown as Order[]) ?? []));
  }, [user]);

  if (loading) return null;
  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="display-xl">No orders to show</h1>
        <Link to="/auth" className="mt-8 inline-block underline">Sign in</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-6 pt-12 md:pt-20 pb-20">
      <span className="eyebrow">Ledger</span>
      <h1 className="display-hero mt-4">Orders</h1>

      {orders.length === 0 ? (
        <p className="mt-12 text-muted-foreground">No purchases recorded.</p>
      ) : (
        <div className="mt-12 space-y-12">
          {orders.map((o) => (
            <div key={o.id} className="rule-top pt-6">
              <div className="flex justify-between text-xs text-muted-foreground tabular">
                <span>Order {o.id.slice(0, 8).toUpperCase()}</span>
                <span>{new Date(o.created_at).toLocaleDateString(undefined, { dateStyle: "long" })}</span>
              </div>
              <div className="mt-4 grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {o.order_items.map((it) => (
                  <Link key={it.id} to="/photo/$id" params={{ id: it.photo.id }} className="block group">
                    <div className="aspect-[4/5] photo-frame">
                      <img src={resolveImage(it.photo.image_url)} alt={it.photo.title} loading="lazy" />
                    </div>
                    <div className="mt-2 font-display text-lg leading-tight">{it.photo.title}</div>
                    <div className="text-xs text-muted-foreground tabular">{it.photo.year} · {formatPrice(it.price_cents)}</div>
                    {it.photo.download_url ? (
                      <a href={it.photo.download_url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="mt-1 inline-block text-xs underline underline-offset-2 hover:opacity-70">Download original →</a>
                    ) : (
                      <span className="mt-1 inline-block text-xs text-muted-foreground">Download pending</span>
                    )}
                  </Link>
                ))}
              </div>
              <div className="mt-4 flex justify-between text-sm">
                <span className="text-muted-foreground capitalize">{o.status}</span>
                <span className="tabular font-display text-xl">{formatPrice(o.total_cents)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
