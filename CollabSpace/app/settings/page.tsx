import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Bell, LockKeyhole, SlidersHorizontal } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { getDashboardData } from "@/lib/data";
import type { DashboardData } from "@/lib/types";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const data = await getDashboardData();
  if (!data) redirect("/login?next=/settings");
  const dashboard = data as DashboardData;
  return <AppShell user={dashboard.user} demo={dashboard.demo} title="Settings">
    <div className="mx-auto max-w-[900px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><div className="text-[11px] font-bold uppercase tracking-[.2em] text-zinc-400">Workspace preferences</div><h1 className="mt-2 text-3xl font-semibold tracking-[-.04em]">Settings</h1><p className="mt-2 text-sm leading-6 text-zinc-500">Controls stay deliberately simple so the workspace remains calm.</p></div><Link href="/dashboard" className="btn-secondary"><ArrowLeft className="size-4" />Back</Link></div>
      <div className="space-y-3">
        <SettingRow icon={<Bell className="size-4" />} title="Notifications" text="Project activity is the canonical stream for task changes, comments and uploads." />
        <SettingRow icon={<LockKeyhole className="size-4" />} title="Security" text="Supabase Auth, workspace membership RLS and private Storage policies protect production data." />
        <SettingRow icon={<SlidersHorizontal className="size-4" />} title="Editing safety" text="Every task write checks the expected integer version and rejects stale updates with HTTP 409." />
      </div>
      {dashboard.demo && <div className="mt-6 rounded-2xl border border-black/8 bg-white p-4 text-sm leading-6 text-zinc-500">These settings are ready for preview. Connect Supabase to persist workspace settings.</div>}
    </div>
  </AppShell>;
}

function SettingRow({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return <section className="flex gap-4 rounded-2xl border border-black/8 bg-white p-5"><div className="grid size-10 shrink-0 place-items-center rounded-xl bg-zinc-100 text-zinc-600">{icon}</div><div className="min-w-0"><h2 className="font-semibold">{title}</h2><p className="mt-1 text-sm leading-6 text-zinc-500">{text}</p></div></section>;
}
