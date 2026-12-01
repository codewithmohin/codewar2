import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import SectionHeading from "../components/SectionHeading";
import { initiatives } from "../data/initiatives";

const circles = [
  { id: "speaking", label: "Public speaking", text: "Beat stage fear with small-batch coaching and weekend debates.", ids: ["fluency", "whatsapp"] },
  { id: "wellness", label: "Wellness", text: "A circle of 10-12 peers who listen. Strangers become supportive friends.", ids: ["connect"] },
  { id: "career", label: "Career networking", text: "City meetups, referrals and a stronger LinkedIn presence.", ids: ["mba", "nonmba", "linkedin"] },
  { id: "startup", label: "Startup collaboration", text: "Co-create projects and lead them with the core team.", ids: ["blueprint"] },
  { id: "creative", label: "Creative expression", text: "Scripts, acting and storytelling. Beginners welcome.", ids: ["theatre"] },
  { id: "peer", label: "Peer learning", text: "Teach what you learn in 10 minutes and learn six topics in an hour.", ids: ["mind", "whatsapp"] },
];

export default function CircleMatches() {
  const [sel, setSel] = useState(circles[0]);
  const matched = initiatives.filter((i) => sel.ids.includes(i.id));
  return (
    <section id="community" className="on-light section" style={{ background: "var(--color-lavender)" }}>
      <div className="container-x grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <SectionHeading eyebrow="04 · Find your circle" title="What do you want to grow?" accent="text-obsidian" intro="Pick what matters to you right now. We will show the programs that fit." />
          <div role="radiogroup" aria-label="Interest areas" className="mt-10 flex flex-wrap gap-3">
            {circles.map((c) => (
              <button key={c.id} role="radio" aria-checked={sel.id === c.id} onClick={() => setSel(c)}
                className={`min-h-11 px-5 rounded-full border text-[15px] cursor-pointer pill ${sel.id === c.id ? "bg-obsidian text-ivory border-obsidian" : "bg-transparent text-obsidian border-[var(--border-light)]"}`}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="lg:col-span-6">
          <AnimatePresence mode="wait">
            <motion.div key={sel.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} aria-live="polite">
              <p className="display text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.1]">{sel.text}</p>
              <ul className="list-none p-0 m-0 mt-8 grid gap-3">
                {matched.map((m) => (
                  <li key={m.id}>
                    <a href={m.url} target="_blank" rel="noopener noreferrer" className="lift no-underline text-obsidian flex items-center justify-between gap-4 p-5 rounded-[var(--radius-medium)] bg-ivory">
                      <span><span className="display text-2xl block">{m.name}</span><span className="text-[14px] muted">{m.cost} &middot; {m.rhythm}</span></span>
                      <span className="label text-coral shrink-0">{m.cta} &rarr;</span>
                    </a>
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
