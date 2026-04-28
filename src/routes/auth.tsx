import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in — Histoverse" }] }),
  component: Auth,
});

function Auth() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: { display_name: name || email.split("@")[0] },
        },
      });
      setBusy(false);
      if (error) return toast.error(error.message);
      toast.success("Account created — check your email to confirm.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return toast.error(error.message);
      toast.success("Welcome back");
      navigate({ to: "/" });
    }
  };

  return (
    <div className="mx-auto max-w-md px-6 py-20">
      <Link to="/" className="text-sm text-muted-foreground hover:opacity-70">← Histoverse</Link>
      <span className="eyebrow block mt-10">Members</span>
      <h1 className="display-xl mt-3">{mode === "signin" ? "Sign in" : "Create account"}</h1>

      <form onSubmit={submit} className="mt-10 space-y-5">
        {mode === "signup" && (
          <Field label="Display name" value={name} onChange={setName} type="text" />
        )}
        <Field label="Email" value={email} onChange={setEmail} type="email" required />
        <Field label="Password" value={password} onChange={setPassword} type="password" required minLength={6} />

        <button
          type="submit"
          disabled={busy}
          className="w-full py-4 bg-foreground text-background text-sm tracking-wide hover:opacity-85 disabled:opacity-50"
        >
          {busy ? "…" : mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>

      <button
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        className="mt-6 text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
      >
        {mode === "signin" ? "No account? Create one →" : "Already a member? Sign in →"}
      </button>
    </div>
  );
}

function Field({ label, value, onChange, type, required, minLength }: {
  label: string; value: string; onChange: (v: string) => void; type: string; required?: boolean; minLength?: number;
}) {
  return (
    <label className="block">
      <span className="eyebrow text-muted-foreground">{label}</span>
      <input
        type={type}
        required={required}
        minLength={minLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full bg-transparent border-b border-[color:var(--rule)] py-2 focus:outline-none focus:border-foreground"
      />
    </label>
  );
}
