import SectionHeading from "../components/SectionHeading";
import Reveal from "../components/Reveal";
import { ArrowUpRight } from "lucide-react";
import { initiatives } from "../data/initiatives";

export default function ApplicationPortal() {
  return (
    <section id="portal" className="on-dark section">
      <div className="container-x">
        <SectionHeading eyebrow="10 · Apply" title="One place to apply." accent="text-sage" intro="Which program, what it offers, what it costs, and where to sign up." />
        <div className="mt-12 border-t rule-dark">
          <div className="hidden md:grid grid-cols-12 gap-4 py-3 label muted border-b rule-dark"><span className="col-span-4">Program</span><span className="col-span-4">What it offers</span><span className="col-span-2">Cost</span><span className="col-span-2 text-right">How to apply</span></div>
          {initiatives.map((i, idx) => (
            <Reveal key={i.id} delay={(idx % 4) * 0.03}>
              <div className="grid md:grid-cols-12 gap-2 md:gap-4 py-6 border-b rule-dark items-start">
                <h3 className="md:col-span-4 text-[1.6rem]">{i.name}</h3>
                <p className="md:col-span-4 muted text-[15px]">{i.offers}</p>
                <p className="md:col-span-2 text-[15px]"><span className={`inline-block px-3 py-1 rounded-full border border-[var(--border-dark)] text-[13px] ${i.cost.startsWith("Paid") ? "text-gold" : "text-sage"}`}>{i.cost}</span></p>
                <div className="md:col-span-2 md:text-right"><a href={i.url} target="_blank" rel="noopener noreferrer" className="tlink text-coral" aria-label={`${i.cta}: ${i.name} (opens in a new tab)`}>{i.cta}<ArrowUpRight size={16} aria-hidden="true" /></a></div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
