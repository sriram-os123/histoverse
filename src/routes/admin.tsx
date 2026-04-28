import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useIsAdmin } from "@/lib/roles";
import { resolveImage, formatPrice, CATEGORIES, type Photo } from "@/lib/photos";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin — Histoverse" }] }),
  component: Admin,
});

type AdminOrder = {
  id: string;
  user_id: string;
  total_cents: number;
  status: string;
  created_at: string;
};

function Admin() {
  const { user, loading } = useAuth();
  const { isAdmin, checked } = useIsAdmin();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"photos" | "orders" | "users">("photos");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [users, setUsers] = useState<{ id: string; display_name: string | null }[]>([]);
  const [editing, setEditing] = useState<Photo | null>(null);

  useEffect(() => {
    if (checked && !isAdmin) {
      navigate({ to: "/" });
    }
  }, [checked, isAdmin, navigate]);

  const loadAll = async () => {
    const [{ data: p }, { data: o }, { data: u }] = await Promise.all([
      supabase.from("photos").select("*").order("year", { ascending: true }),
      supabase.from("orders").select("id,user_id,total_cents,status,created_at").order("created_at", { ascending: false }),
      supabase.from("profiles").select("id,display_name").order("created_at", { ascending: false }),
    ]);
    setPhotos((p as Photo[]) ?? []);
    setOrders((o as AdminOrder[]) ?? []);
    setUsers(u ?? []);
  };

  useEffect(() => {
    if (isAdmin) loadAll();
  }, [isAdmin]);

  if (loading || !checked) return null;
  if (!user || !isAdmin) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="display-xl">Restricted</h1>
        <p className="mt-4 text-muted-foreground">Admin access required.</p>
        <Link to="/" className="mt-8 inline-block underline">Return home</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-6 pt-12 md:pt-20 pb-20">
      <span className="eyebrow">Curators only</span>
      <h1 className="display-hero mt-4">Admin</h1>

      <div className="mt-10 flex gap-6 rule-bottom">
        {(["photos", "orders", "users"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`pb-3 text-sm uppercase tracking-widest ${tab === t ? "border-b-2 border-foreground -mb-px" : "text-muted-foreground"}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === "photos" && (
        <div className="mt-8">
          <div className="flex justify-between items-center mb-6">
            <span className="text-sm text-muted-foreground tabular">{photos.length} plates</span>
            <button onClick={() => setEditing({
              id: "", title: "", description: "", image_url: "photo-paris.jpg", year: 1900, date_taken: null,
              location: "", era: "", category: "World Events", country: "United States",
              photographer: "", source: "", price_cents: 1000, featured: false, popularity: 0, download_url: null,
            } as Photo)} className="px-4 py-2 bg-foreground text-background text-sm">+ New plate</button>
          </div>
          <div className="space-y-2">
            {photos.map((p) => (
              <div key={p.id} className="grid grid-cols-12 gap-4 items-center py-3 rule-bottom text-sm">
                <img src={resolveImage(p.image_url)} alt="" className="col-span-1 w-12 h-12 object-cover" />
                <div className="col-span-4 font-display text-lg">{p.title}</div>
                <div className="col-span-2 tabular">{p.year}</div>
                <div className="col-span-2 text-muted-foreground">{p.category}</div>
                <div className="col-span-1 tabular">{formatPrice(p.price_cents)}</div>
                <div className="col-span-2 text-right">
                  <button onClick={() => setEditing(p)} className="underline mr-3">Edit</button>
                  <button onClick={async () => {
                    if (!confirm(`Delete "${p.title}"?`)) return;
                    const { error } = await supabase.from("photos").delete().eq("id", p.id);
                    if (error) toast.error(error.message); else { toast.success("Deleted"); loadAll(); }
                  }} className="underline text-destructive">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="mt-8 space-y-2">
          {orders.length === 0 && <p className="text-muted-foreground">No orders yet.</p>}
          {orders.map((o) => (
            <div key={o.id} className="grid grid-cols-12 gap-4 py-3 rule-bottom text-sm">
              <div className="col-span-3 tabular">{o.id.slice(0, 8).toUpperCase()}</div>
              <div className="col-span-4 text-muted-foreground tabular text-xs">{o.user_id.slice(0, 12)}…</div>
              <div className="col-span-2 capitalize">{o.status}</div>
              <div className="col-span-2 text-muted-foreground tabular">{new Date(o.created_at).toLocaleDateString()}</div>
              <div className="col-span-1 text-right tabular font-display text-lg">{formatPrice(o.total_cents)}</div>
            </div>
          ))}
        </div>
      )}

      {tab === "users" && (
        <div className="mt-8 space-y-2">
          {users.map((u) => (
            <div key={u.id} className="grid grid-cols-12 gap-4 py-3 rule-bottom text-sm">
              <div className="col-span-5">{u.display_name ?? "—"}</div>
              <div className="col-span-7 text-muted-foreground tabular text-xs">{u.id}</div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <PhotoEditor photo={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); loadAll(); }} />
      )}
    </div>
  );
}

function PhotoEditor({ photo, onClose, onSaved }: { photo: Photo; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState(photo);
  const [busy, setBusy] = useState(false);
  const isNew = !form.id;

  const save = async () => {
    setBusy(true);
    const payload = {
      title: form.title, description: form.description, image_url: form.image_url,
      year: form.year, location: form.location, era: form.era, category: form.category,
      country: form.country, photographer: form.photographer, source: form.source,
      price_cents: form.price_cents, featured: form.featured, popularity: form.popularity,
      download_url: form.download_url,
    };
    const { error } = isNew
      ? await supabase.from("photos").insert(payload)
      : await supabase.from("photos").update(payload).eq("id", form.id);
    setBusy(false);
    if (error) toast.error(error.message);
    else { toast.success(isNew ? "Created" : "Saved"); onSaved(); }
  };

  const set = <K extends keyof Photo>(k: K, v: Photo[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 bg-foreground/40 flex items-start justify-center overflow-y-auto p-6">
      <div className="bg-background w-full max-w-2xl p-8 my-10">
        <div className="flex justify-between items-center mb-6">
          <h2 className="font-display text-3xl">{isNew ? "New plate" : "Edit plate"}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <Inp label="Title" v={form.title} onChange={(v) => set("title", v)} className="col-span-2" />
          <Inp label="Image key" v={form.image_url} onChange={(v) => set("image_url", v)} />
          <Inp label="Year" type="number" v={String(form.year ?? "")} onChange={(v) => set("year", parseInt(v, 10) || null)} />
          <Inp label="Location" v={form.location ?? ""} onChange={(v) => set("location", v)} />
          <Inp label="Era" v={form.era ?? ""} onChange={(v) => set("era", v)} />
          <Sel label="Category" v={form.category ?? ""} onChange={(v) => set("category", v)} options={CATEGORIES as readonly string[]} />
          <Inp label="Country" v={form.country ?? ""} onChange={(v) => set("country", v)} />
          <Inp label="Photographer" v={form.photographer ?? ""} onChange={(v) => set("photographer", v)} />
          <Inp label="Source" v={form.source ?? ""} onChange={(v) => set("source", v)} />
          <Inp label="Price (cents)" type="number" v={String(form.price_cents)} onChange={(v) => set("price_cents", parseInt(v, 10) || 0)} />
          <Inp label="Popularity" type="number" v={String(form.popularity)} onChange={(v) => set("popularity", parseInt(v, 10) || 0)} />
          <Inp label="Download URL" v={form.download_url ?? ""} onChange={(v) => set("download_url", v || null)} className="col-span-2" />
          <label className="col-span-2 flex items-center gap-2">
            <input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} />
            <span>Featured</span>
          </label>
          <label className="col-span-2">
            <span className="eyebrow text-muted-foreground block mb-1">Description</span>
            <textarea value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} rows={3} className="w-full border border-border bg-transparent p-2" />
          </label>
        </div>
        <div className="mt-8 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 border border-border">Cancel</button>
          <button onClick={save} disabled={busy} className="px-6 py-2 bg-foreground text-background">{busy ? "…" : "Save"}</button>
        </div>
      </div>
    </div>
  );
}

function Inp({ label, v, onChange, type = "text", className }: { label: string; v: string; onChange: (v: string) => void; type?: string; className?: string }) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="eyebrow text-muted-foreground block mb-1">{label}</span>
      <input type={type} value={v} onChange={(e) => onChange(e.target.value)} className="w-full border border-border bg-transparent p-2" />
    </label>
  );
}
function Sel({ label, v, onChange, options }: { label: string; v: string; onChange: (v: string) => void; options: readonly string[] }) {
  return (
    <label className="block">
      <span className="eyebrow text-muted-foreground block mb-1">{label}</span>
      <select value={v} onChange={(e) => onChange(e.target.value)} className="w-full border border-border bg-transparent p-2">
        <option value="">—</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}
