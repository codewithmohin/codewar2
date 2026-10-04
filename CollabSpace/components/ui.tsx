import type { ReactNode } from "react";
import { cn, initials } from "@/lib/utils";
import type { Profile } from "@/lib/types";

export function Avatar({ profile, size = "md", active = false }: { profile?: Profile | null; size?: "sm" | "md" | "lg"; active?: boolean }) {
  const sizes = { sm: "size-7 text-[10px]", md: "size-8 text-[11px]", lg: "size-10 text-xs" };
  return (
    <div className={cn("relative grid shrink-0 place-items-center rounded-full bg-zinc-100 font-bold text-zinc-600 ring-1 ring-black/5", sizes[size])} title={profile?.full_name ?? "Unknown teammate"}>
      {initials(profile?.full_name)}
      {active && <span className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-white bg-emerald-500" />}
    </div>
  );
}

export function AvatarStack({ profiles, max = 3 }: { profiles: Profile[]; max?: number }) {
  const visible = profiles.slice(0, max);
  const remaining = Math.max(0, profiles.length - visible.length);
  return (
    <div className="flex items-center -space-x-2">
      {visible.map((profile) => <div key={profile.id} className="rounded-full border-2 border-white"><Avatar profile={profile} size="sm" active /></div>)}
      {remaining > 0 && <div className="grid size-7 place-items-center rounded-full border-2 border-white bg-zinc-100 text-[10px] font-bold text-zinc-500">+{remaining}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, icon }: { label: string; value: string | number; hint: string; icon?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-black/8 bg-white p-5 shadow-[0_8px_30px_rgba(0,0,0,.025)]">
      <div className="mb-7 flex items-start justify-between">
        <span className="text-sm text-zinc-500">{label}</span>
        {icon && <span className="grid size-8 place-items-center rounded-lg bg-zinc-50 text-zinc-500">{icon}</span>}
      </div>
      <div className="text-3xl font-semibold tracking-[-.04em]">{value}</div>
      <div className="mt-1 text-xs text-zinc-400">{hint}</div>
    </div>
  );
}

export function SectionHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-zinc-400">{eyebrow}</div>}
        <h2 className="text-2xl font-semibold tracking-[-.04em]">{title}</h2>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-zinc-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}
