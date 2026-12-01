import { useState } from "react";
import SectionHeading from "../components/SectionHeading";
import InitiativeCard from "../components/InitiativeCard";
import Reveal from "../components/Reveal";
import { initiatives, type Category } from "../data/initiatives";

const cats: ("All" | Category)[] = ["All", "Community", "Wellness", "Speaking", "Career", "Startups", "Creative"];

export default function Initiatives() {
  const [cat, setCat] = useState<"All" | Category>("All");
  const list = cat === "All" ? initiatives : initiatives.filter((i) => i.category === cat);
  return (
    <section id="initiatives" className="on-light section">
      <div className="container-x">
        <SectionHeading eyebrow="07 · Initiatives" title="Find a place to begin." intro="Nine ways to join. Every button goes to the same registration page as the original site." />
        <div role="tablist" aria-label="Filter initiatives" className="mt-10 flex flex-wrap gap-2">
          {cats.map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)} className={`min-h-10 px-4 rounded-full border text-[14px] cursor-pointer pill ${cat === c ? "bg-obsidian text-ivory border-obsidian" : "bg-transparent border-[var(--border-light)]"}`}>{c}</button>
          ))}
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {list.map((i, idx) => <Reveal key={i.id} delay={(idx % 3) * 0.05} className="h-full"><InitiativeCard item={i} /></Reveal>)}
        </div>
        {list.length === 0 && <p className="muted mt-10 text-center text-[15px]">No programs in this category yet. Try All.</p>}
      </div>
    </section>
  );
}
