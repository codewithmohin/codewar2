"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Command, LayoutDashboard, LogOut, Menu, Plus, Settings2, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { Profile } from "@/lib/types";

export function AppShell({ user, demo, children, title, onCreateProject, createActionLabel = "New project" }: { user: Profile; demo: boolean; children: React.ReactNode; title?: string; onCreateProject?: () => void; createActionLabel?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setMobileOpen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener("keydown", onKeyDown); };
  }, [mobileOpen]);

  async function signOut() {
    if (!demo) await createClient().auth.signOut();
    router.push("/");
    router.refresh();
  }

  const links = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  ];

  return (
    <div className="min-h-screen bg-[#f7f6f2] text-zinc-950">
      {mobileOpen && <button aria-label="Close menu" className="fixed inset-0 z-40 bg-black/20 lg:hidden" onClick={() => setMobileOpen(false)} />}
      <aside className={cn("fixed inset-y-0 left-0 z-50 flex w-[250px] flex-col border-r border-black/8 bg-white px-4 py-5 transition-transform lg:translate-x-0", mobileOpen ? "translate-x-0" : "-translate-x-full")}>
        <div className="mb-7 flex items-center justify-between px-2">
          <Link href="/dashboard" className="flex items-center gap-3" onClick={() => setMobileOpen(false)}>
            <span className="grid size-9 place-items-center rounded-xl bg-zinc-950 text-sm font-black text-white">C</span>
            <span className="font-semibold tracking-[-.02em]">CollabSpace</span>
          </Link>
          <button className="grid size-8 place-items-center rounded-lg text-zinc-400 hover:bg-zinc-50 lg:hidden" onClick={() => setMobileOpen(false)}><X className="size-4" /></button>
        </div>

        <div className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[.2em] text-zinc-400">Workspace</div>
        <nav className="space-y-1">
          {links.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} onClick={() => setMobileOpen(false)} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium", pathname === href ? "bg-zinc-950 text-white" : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950")}>
              <Icon className="size-4" />{label}
            </Link>
          ))}
        </nav>

        <div className="mt-7 px-2 pb-2 text-[10px] font-bold uppercase tracking-[.2em] text-zinc-400">Shortcuts</div>
        <div className="space-y-1">
          <button onClick={() => { onCreateProject?.(); setMobileOpen(false); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950"><Plus className="size-4" />{createActionLabel}</button>
          <button type="button" onClick={() => { setMobileOpen(false); router.push("/members"); }} className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium", pathname === "/members" ? "bg-zinc-950 text-white" : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950")}><Users className="size-4" />Members</button>
          <Link href="/settings" onClick={() => setMobileOpen(false)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950"><Settings2 className="size-4" />Settings</Link>
        </div>

        <div className="mt-auto rounded-2xl border border-black/8 bg-[#fafaf9] p-3">
          <div className="flex items-center gap-3">
            <div className="grid size-9 place-items-center rounded-full bg-zinc-200 text-xs font-bold text-zinc-700">{user.full_name.split(/\s+/).map(x => x[0]).slice(0,2).join("")}</div>
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{user.full_name}</div><div className="truncate text-xs text-zinc-400">{user.email ?? "Team member"}</div></div>
            <button aria-label="Sign out" onClick={signOut} className="grid size-8 place-items-center rounded-lg text-zinc-400 hover:bg-white hover:text-zinc-950"><LogOut className="size-4" /></button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[250px]">
        <header className="sticky top-0 z-30 border-b border-black/8 bg-[#f7f6f2]/90 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <button aria-label="Open navigation" className="grid size-10 place-items-center rounded-xl border border-black/8 bg-white lg:hidden" onClick={() => setMobileOpen(true)}><Menu className="size-4" /></button>
              {title && <h1 className="truncate text-sm font-semibold text-zinc-800">{title}</h1>}
            </div>
            <div className="relative flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-xl border border-black/8 bg-white px-3 py-2 text-xs text-zinc-400 md:flex"><Command className="size-3" />K</div>
              <button aria-expanded={notificationsOpen} aria-label="Notifications" className="grid size-10 place-items-center rounded-xl border border-black/8 bg-white text-zinc-500 hover:text-zinc-950" onClick={() => { setNotificationsOpen(v => !v); setAccountOpen(false); }}><Bell className="size-4" /><span className="absolute right-12 top-2 size-1.5 rounded-full bg-zinc-950" /></button>
              {notificationsOpen && <div className="absolute right-0 top-12 z-50 w-[min(88vw,340px)] rounded-2xl border border-black/10 bg-white p-4 shadow-[0_18px_50px_rgba(0,0,0,.12)]">
                <div className="flex items-center justify-between"><div className="text-sm font-semibold">Notifications</div><button aria-label="Close notifications" className="grid size-7 place-items-center rounded-lg hover:bg-zinc-50" onClick={() => setNotificationsOpen(false)}><X className="size-3.5" /></button></div>
                <div className="mt-3 rounded-xl bg-zinc-50 p-3 text-xs leading-5 text-zinc-500">Team activity is the source of truth for task changes. Open a project to see live updates and conflict-safe edits.</div>
                <Link href="/dashboard" onClick={() => setNotificationsOpen(false)} className="mt-3 block text-xs font-semibold text-zinc-950 hover:underline">Open dashboard</Link>
              </div>}
              <button aria-expanded={accountOpen} aria-label="Open account menu" className="grid size-10 place-items-center rounded-full bg-zinc-950 text-xs font-bold text-white sm:grid" onClick={() => { setAccountOpen(v => !v); setNotificationsOpen(false); }}>{user.full_name.split(/\s+/).map(x => x[0]).slice(0,2).join("")}</button>
              {accountOpen && <div className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-black/10 bg-white p-2 shadow-[0_18px_50px_rgba(0,0,0,.12)]">
                <div className="border-b border-black/7 px-3 pb-3 pt-2"><div className="truncate text-sm font-semibold">{user.full_name}</div><div className="truncate text-xs text-zinc-400">{user.email ?? "Team member"}</div></div>
                <Link href="/dashboard" className="mt-1 flex rounded-xl px-3 py-2.5 text-sm text-zinc-600 hover:bg-zinc-50" onClick={() => setAccountOpen(false)}>Overview</Link>
                <button type="button" className="flex w-full rounded-xl px-3 py-2.5 text-left text-sm text-zinc-600 hover:bg-zinc-50" onClick={() => { setAccountOpen(false); router.push("/members"); }}>Members</button>
                <Link href="/settings" className="flex rounded-xl px-3 py-2.5 text-sm text-zinc-600 hover:bg-zinc-50" onClick={() => setAccountOpen(false)}>Settings</Link>
                <button className="flex w-full rounded-xl px-3 py-2.5 text-left text-sm text-rose-600 hover:bg-rose-50" onClick={signOut}>Sign out</button>
              </div>}
            </div>
          </div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
