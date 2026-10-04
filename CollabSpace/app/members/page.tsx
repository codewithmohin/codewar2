import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { getDashboardData } from "@/lib/data";
import { Avatar } from "@/components/ui";
import type { DashboardData } from "@/lib/types";

export const metadata = { title: "Members" };

export default async function MembersPage() {
  const data = await getDashboardData();
  if (!data) redirect("/login?next=/members");
  const dashboard = data as DashboardData;
  return <AppShell user={dashboard.user} demo={dashboard.demo} title="Members">
    <div className="mx-auto max-w-[1100px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div><div className="text-[11px] font-bold uppercase tracking-[.2em] text-zinc-400">Team</div><h1 className="mt-2 text-3xl font-semibold tracking-[-.04em]">Members</h1><p className="mt-2 text-sm leading-6 text-zinc-500">See who is part of the workspace and how collaboration is protected.</p></div>
        <Link href="/dashboard" className="btn-secondary"><ArrowLeft className="size-4" />Back</Link>
      </div>
      <div className="rounded-2xl border border-black/8 bg-white p-5 sm:p-6">
        <div className="space-y-2">{(dashboard.demo ? [dashboard.user, { id: "demo-rahul", full_name: "Rahul Kulkarni", email: "rahul@example.com" }, { id: "demo-aanya", full_name: "Aanya Shah", email: "aanya@example.com" }, { id: "demo-kabir", full_name: "Kabir Singh", email: "kabir@example.com" }] : [dashboard.user]).map((member, index) => <div key={member.id} className="flex items-center gap-3 rounded-xl border border-black/6 p-3"><Avatar profile={member} size="md" /><div className="min-w-0 flex-1"><div className="font-semibold">{member.full_name}</div><div className="truncate text-xs text-zinc-400">{member.email ?? "Team member"}</div></div><span className="rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-semibold text-zinc-600">{index === 0 ? "Owner" : "Member"}</span></div>)}</div>
      </div>
    </div>
  </AppShell>;
}
