"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, LockKeyhole, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/config";

export default function LoginPage() {
  const supabaseConfigured = useMemo(() => isSupabaseConfigured(), []);
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    if (!supabaseConfigured) {
      window.location.href = "/dashboard";
      return;
    }

    const supabase = createClient();
    if (mode === "sign-in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage(error.message);
      else window.location.href = "/dashboard";
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) setMessage(error.message);
      else if (data.session) window.location.href = "/dashboard";
      else setMessage("Account created. Check your email to confirm, then sign in.");
    }
    setBusy(false);
  }

  return (
    <main className="min-h-screen bg-[#f7f6f2] px-5 py-8 text-zinc-950">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-10 lg:grid-cols-[1.1fr_.9fr]">
        <section className="hidden rounded-[2rem] border border-black/8 bg-white p-10 shadow-[0_20px_60px_rgba(0,0,0,.06)] lg:block">
          <div className="mb-10 flex items-center gap-3 text-sm font-semibold">
            <span className="grid size-9 place-items-center rounded-xl bg-zinc-950 text-white">C</span>
            CollabSpace
          </div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-zinc-400">Quietly synchronized</p>
          <h1 className="max-w-xl text-5xl font-semibold tracking-[-0.05em] leading-[1.03]">
            Keep the whole team in one calm workspace.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-zinc-500">
            Projects, tasks, files, comments, realtime presence, and a conflict-safe editing flow designed to prevent silent data loss.
          </p>
          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {["Realtime changes", "Version safety", "Private files"].map((item) => (
              <div key={item} className="rounded-2xl border border-black/8 bg-[#fafaf9] p-4 text-sm font-medium text-zinc-700">
                {item}
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden flex items-center gap-3 text-sm font-semibold">
            <span className="grid size-9 place-items-center rounded-xl bg-zinc-950 text-white">C</span>
            CollabSpace
          </div>
          <div className="rounded-[2rem] border border-black/8 bg-white p-7 shadow-[0_20px_60px_rgba(0,0,0,.06)] sm:p-9">
            <div className="mb-7">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">
                <LockKeyhole className="size-3.5" /> Secure access
              </div>
              <h2 className="text-3xl font-semibold tracking-[-0.04em]">{mode === "sign-in" ? "Welcome back" : "Create your workspace"}</h2>
              <p className="mt-2 text-sm leading-6 text-zinc-500">
                {mode === "sign-in" ? "Sign in to continue where your team left off." : "Start with a real account or explore the local demo instantly."}
              </p>
            </div>

            {!supabaseConfigured && (
              <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <Sparkles className="mt-0.5 size-4 shrink-0" />
                <span>Supabase is not connected, so sign-in opens the sample workspace.</span>
              </div>
            )}

            <form className="space-y-4" onSubmit={submit}>
              {mode === "sign-up" && (
                <label className="block">
                  <span className="mb-2 block text-sm font-medium">Full name</span>
                  <input value={fullName} onChange={(e) => setFullName(e.target.value)} required className="input" placeholder="Alex Johnson" />
                </label>
              )}
              <label className="block">
                <span className="mb-2 block text-sm font-medium">Email</span>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required={supabaseConfigured} className="input" placeholder="you@company.com" />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium">Password</span>
                <input type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required={supabaseConfigured} className="input" placeholder="At least 8 characters" />
              </label>
              {message && <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{message}</div>}
              <button className="btn-primary w-full" disabled={busy}>
                {busy ? "Working…" : mode === "sign-in" ? "Sign in" : "Create account"}
                <ArrowRight className="size-4" />
              </button>
            </form>

            <div className="mt-6 text-center text-sm text-zinc-500">
              {mode === "sign-in" ? "New to CollabSpace?" : "Already have an account?"}{" "}
              <button className="font-semibold text-zinc-950 underline underline-offset-4" onClick={() => { setMode(mode === "sign-in" ? "sign-up" : "sign-in"); setMessage(""); }}>
                {mode === "sign-in" ? "Create one" : "Sign in"}
              </button>
            </div>
          </div>

          <Link href="/" className="mt-5 block text-center text-sm font-medium text-zinc-500 hover:text-zinc-950">Back to landing page</Link>
        </section>
      </div>
    </main>
  );
}
