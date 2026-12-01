import { ArrowUpRight } from "lucide-react";
import type { Initiative } from "../data/initiatives";
import { accentClass } from "../data/initiatives";

export default function InitiativeCard({ item, dark = false }: { item: Initiative; dark?: boolean }) {
  return (
    <article className={`lift rounded-[var(--radius-medium)] border p-6 flex flex-col h-full ${dark ? "border-[var(--border-dark)] bg-surface-dark" : "border-[var(--border-light)] bg-ivory"}`}>
      <div className="flex items-center justify-between mb-8">
        <span className="label flex items-center gap-2"><span className={`inline-block w-2 h-2 rounded-full ${accentClass[item.accent]}`} aria-hidden="true" />{item.category}</span>
        <span className={`label ${dark ? "text-muted-dark" : "text-muted-light"}`}>{item.cost}</span>
      </div>
      <h3 className="text-[1.75rem] leading-[1.05] mb-3">{item.name}</h3>
      <p className={`text-[15px] mb-3 ${dark ? "text-muted-dark" : "text-muted-light"}`}>{item.desc}</p>
      <p className={`text-[14px] mb-6 ${dark ? "text-muted-dark" : "text-muted-light"}`}><strong className="font-medium">What you get:</strong> {item.offers}</p>
      <div className="mt-auto flex items-center justify-between">
        <span className="label text-muted-light">{item.rhythm}</span>
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="tlink text-coral text-[15px]" aria-label={`${item.cta}: ${item.name} (opens in a new tab)`}>{item.cta}<ArrowUpRight size={16} aria-hidden="true" /></a>
      </div>
    </article>
  );
}
