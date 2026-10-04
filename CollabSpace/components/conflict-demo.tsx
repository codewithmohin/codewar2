"use client";

import { useState } from "react";
import { AlertTriangle, Check, GitMerge } from "lucide-react";

export function ConflictDemo() {
  const [choice, setChoice] = useState<"mine" | "latest" | "merged" | null>(null);

  const message = choice === "mine"
    ? "Your version is selected. In a real save, it would be written against the latest version."
    : choice === "latest"
      ? "Latest version selected. Your draft stays preserved and the newest database state wins."
      : choice === "merged"
        ? "Merge preview applied. Only non-overlapping changes are combined automatically."
        : "Your draft is preserved. Choose what to keep before writing again.";

  return (
    <div className="mt-4 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3">
      <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-rose-100 text-rose-700"><AlertTriangle className="size-4" /></div>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-bold text-rose-800">This task changed while you were editing.</div>
        <div className="mt-1 text-[11px] leading-5 text-rose-700">{message}</div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button type="button" onClick={() => setChoice("mine")} className={choice === "mine" ? "rounded-lg bg-zinc-950 px-2 py-1 text-[10px] font-bold text-white" : "rounded-lg bg-white px-2 py-1 text-[10px] font-bold text-zinc-600 ring-1 ring-black/5 hover:bg-zinc-100"}>Keep mine</button>
          <button type="button" onClick={() => setChoice("latest")} className={choice === "latest" ? "rounded-lg bg-zinc-950 px-2 py-1 text-[10px] font-bold text-white" : "rounded-lg bg-white px-2 py-1 text-[10px] font-bold text-zinc-600 ring-1 ring-black/5 hover:bg-zinc-100"}>Keep latest</button>
          <button type="button" onClick={() => setChoice("merged")} className={choice === "merged" ? "inline-flex items-center gap-1 rounded-lg bg-zinc-950 px-2 py-1 text-[10px] font-bold text-white" : "inline-flex items-center gap-1 rounded-lg bg-zinc-950 px-2 py-1 text-[10px] font-bold text-white hover:bg-zinc-800"}><GitMerge className="size-3" />Merge changes</button>
        </div>
        {choice && <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700"><Check className="size-3" />Selection recorded</div>}
      </div>
    </div>
  );
}
