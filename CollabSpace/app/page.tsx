import Link from "next/link";
import { ArrowRight, Check, GitMerge, LockKeyhole, Play, RefreshCw, ShieldCheck, Users, Zap } from "lucide-react";
import { ConflictDemo } from "@/components/conflict-demo";

export default function LandingPage() {
  return <main className="min-h-screen overflow-hidden bg-[#f7f6f2] text-zinc-950">
    <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
      <Link href="/" className="flex items-center gap-3 font-semibold"><span className="grid size-9 place-items-center rounded-xl bg-zinc-950 text-white">C</span>CollabSpace</Link>
      <div className="flex items-center gap-3"><Link href="/login" className="hidden text-sm font-semibold text-zinc-500 hover:text-zinc-950 sm:inline">Sign in</Link><Link href="/login" className="btn-primary">Open workspace <ArrowRight className="size-4" /></Link></div>
    </nav>

    <section className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 lg:px-10 lg:pb-28 lg:pt-20">
      <div className="grid items-center gap-14 lg:grid-cols-[1.02fr_.98fr]">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-black/8 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-500"><span className="size-1.5 rounded-full bg-emerald-500" />Calm real-time collaboration</div>
          <h1 className="max-w-3xl text-5xl font-semibold tracking-[-.06em] leading-[.98] sm:text-6xl lg:text-7xl">One workspace.<br /><span className="text-zinc-400">No silent overwrites.</span></h1>
          <p className="mt-7 max-w-2xl text-lg leading-8 text-zinc-500 sm:text-xl">CollabSpace brings projects, tasks, files, comments, deadlines, activity, and presence into one quiet workspace — with version-safe editing when two people touch the same task.</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row"><Link href="/dashboard" className="btn-primary px-5 py-3">Explore the demo <ArrowRight className="size-4" /></Link><a href="#how-it-works" className="btn-secondary px-5 py-3"><Play className="size-4" />See how conflicts work</a></div>
          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-zinc-400"><span className="inline-flex items-center gap-1.5"><Check className="size-3.5" />Supabase RLS</span><span className="inline-flex items-center gap-1.5"><Check className="size-3.5" />Realtime presence</span><span className="inline-flex items-center gap-1.5"><Check className="size-3.5" />Private Storage</span></div>
        </div>

        <div className="relative mx-auto w-full max-w-xl">
          <div className="absolute -inset-4 rounded-[2rem] bg-white/50 blur-2xl" />
          <div className="relative rounded-[2rem] border border-black/8 bg-white p-4 shadow-[0_30px_90px_rgba(0,0,0,.1)] sm:p-5">
            <div className="flex items-center justify-between border-b border-black/7 pb-4"><div><div className="text-[10px] font-bold uppercase tracking-[.2em] text-zinc-400">Project</div><div className="mt-1 text-lg font-semibold">Website refresh</div></div><div className="flex items-center gap-2"><span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700"><span className="size-1.5 rounded-full bg-emerald-500" />Live</span><div className="flex -space-x-2"><span className="grid size-7 place-items-center rounded-full border-2 border-white bg-zinc-900 text-[9px] font-bold text-white">MN</span><span className="grid size-7 place-items-center rounded-full border-2 border-white bg-zinc-200 text-[9px] font-bold text-zinc-700">RK</span></div></div></div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{[{name:"Todo",n:2},{name:"In progress",n:2},{name:"Review",n:1},{name:"Done",n:3}].map((col)=><div key={col.name} className="rounded-xl bg-zinc-50 p-3"><div className="mb-3 flex items-center justify-between"><span className="text-[10px] font-bold text-zinc-500">{col.name}</span><span className="text-[10px] text-zinc-300">{col.n}</span></div><div className="space-y-2">{Array.from({length: Math.min(col.n,2)}).map((_,i)=><div key={i} className="rounded-lg border border-black/6 bg-white p-3"><div className="mb-2 flex gap-1"><span className="h-1.5 w-5 rounded-full bg-zinc-200" /><span className="h-1.5 w-7 rounded-full bg-zinc-100" /></div><div className="h-2 w-4/5 rounded-full bg-zinc-200" /><div className="mt-2 h-1.5 w-2/3 rounded-full bg-zinc-100" /></div>)}</div></div>)}</div>
            <ConflictDemo />
          </div>
        </div>
      </div>
    </section>

    <section id="how-it-works" className="border-y border-black/7 bg-white/60 py-16 sm:py-20"><div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10"><div className="max-w-2xl"><div className="text-[11px] font-bold uppercase tracking-[.2em] text-zinc-400">The core loop</div><h2 className="mt-3 text-3xl font-semibold tracking-[-.05em] sm:text-4xl">Realtime without losing control.</h2><p className="mt-3 text-sm leading-6 text-zinc-500">Fast collaboration is useful only when the database remains authoritative. CollabSpace treats realtime as a signal and PostgreSQL as the source of truth.</p></div><div className="mt-9 grid gap-4 md:grid-cols-3">{[{icon:RefreshCw,title:"1. Sync",text:"Postgres changes update open workspaces instantly, while reconnects re-fetch authoritative state."},{icon:LockKeyhole,title:"2. Guard",text:"Every task carries an integer version. A write is accepted only when the expected version still matches."},{icon:GitMerge,title:"3. Resolve",text:"A stale save returns HTTP 409 with the latest task so the UI can keep, discard, or merge deliberately."}].map(item=>{const I=item.icon;return <div key={item.title} className="rounded-2xl border border-black/8 bg-white p-6"><div className="grid size-10 place-items-center rounded-xl bg-zinc-950 text-white"><I className="size-4" /></div><h3 className="mt-6 font-semibold">{item.title}</h3><p className="mt-2 text-sm leading-6 text-zinc-500">{item.text}</p></div>})}</div></div></section>

    <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[[Zap,"Realtime"],[ShieldCheck,"RLS-first"],[Users,"Presence"],[LockKeyhole,"Private files"]].map(([icon,label])=>{const I=icon as typeof Zap;return <div key={label as string} className="rounded-2xl border border-black/8 bg-white p-5"><I className="size-4 text-zinc-400" /><div className="mt-8 text-sm font-semibold">{label as string}</div><div className="mt-1 text-xs text-zinc-400">Built into the workspace loop.</div></div>})}</div></section>

    <footer className="border-t border-black/7 px-5 py-8 sm:px-8 lg:px-10"><div className="mx-auto flex max-w-7xl flex-col gap-4 text-xs text-zinc-400 sm:flex-row sm:items-center sm:justify-between"><span>CollabSpace · a challenge-ready collaborative workspace</span><span>Realtime · Secure · Conflict-safe</span></div></footer>
  </main>;
}

