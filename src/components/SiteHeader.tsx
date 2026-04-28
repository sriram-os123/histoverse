import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useIsAdmin } from "@/lib/roles";
import { supabase } from "@/integrations/supabase/client";
import { Heart, ShoppingBag } from "lucide-react";

export function SiteHeader() {
  const { user, signOut } = useAuth();
  const { isAdmin } = useIsAdmin();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setCount(0);
      return;
    }
    const load = async () => {
      const { count: c } = await supabase
        .from("cart_items")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id);
      setCount(c ?? 0);
    };
    load();
    const ch = supabase
      .channel("cart-count")
      .on("postgres_changes", { event: "*", schema: "public", table: "cart_items", filter: `user_id=eq.${user.id}` }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user]);

  return (
    <header className="rule-bottom sticky top-0 z-40 backdrop-blur bg-[color:var(--paper)]/85">
      <div className="mx-auto max-w-7xl px-6 py-5 flex items-center justify-between gap-8">
        <Link to="/" className="flex items-baseline gap-2 group">
          <span className="font-display text-2xl tracking-tight">Histoverse</span>
          <span className="eyebrow text-muted-foreground hidden sm:inline">Archive №01</span>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm">
          <Link to="/archive" activeProps={{ className: "underline underline-offset-4" }} className="hover:opacity-70">Archive</Link>
          <Link to="/about" activeProps={{ className: "underline underline-offset-4" }} className="hover:opacity-70">About</Link>
          {user && (
            <Link to="/orders" activeProps={{ className: "underline underline-offset-4" }} className="hover:opacity-70">Orders</Link>
          )}
          {isAdmin && (
            <Link to="/admin" activeProps={{ className: "underline underline-offset-4" }} className="hover:opacity-70">Admin</Link>
          )}
        </nav>

        <div className="flex items-center gap-5 text-sm">
          {user && (
            <Link to="/wishlist" className="hover:opacity-70 inline-flex items-center gap-2" aria-label="Wishlist">
              <Heart size={18} strokeWidth={1.5} />
              <span className="hidden sm:inline">Saved</span>
            </Link>
          )}
          <Link to="/cart" className="relative inline-flex items-center gap-2 hover:opacity-70">
            <ShoppingBag size={18} strokeWidth={1.5} />
            <span className="hidden sm:inline">Cart</span>
            {count > 0 && (
              <span className="absolute -top-2 -right-3 bg-foreground text-background text-[10px] tabular w-4 h-4 rounded-full flex items-center justify-center">
                {count}
              </span>
            )}
          </Link>
          {user ? (
            <button onClick={signOut} className="hover:opacity-70">Sign out</button>
          ) : (
            <Link to="/auth" className="hover:opacity-70">Sign in</Link>
          )}
        </div>
      </div>
    </header>
  );
}
