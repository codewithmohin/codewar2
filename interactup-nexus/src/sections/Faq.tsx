import Reveal from "../components/Reveal";
import SectionHeading from "../components/SectionHeading";
import { faqs } from "../data/faq";

export default function Faq() {
  return (
    <section id="faq" className="on-surface section" aria-labelledby="faq-heading">
      <div className="container-x grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHeading eyebrow="11 · FAQ" title="Questions, answered." accent="text-coral" intro="Short, direct answers about joining InteractUp, what it costs and how the community works." />
          <Reveal delay={0.1}>
            <p className="text-[13px] muted mt-8">Last updated: December 2026 · Maintained by the InteractUp Core Committee.</p>
          </Reveal>
        </div>
        <div className="lg:col-span-7">
          <h2 id="faq-heading" className="sr-only">Frequently asked questions</h2>
          <div className="border-t rule-light">
            {faqs.map((f, i) => (
              <Reveal key={f.q} delay={i * 0.04}>
                <div className="py-7 border-b rule-light">
                  <h3 className="text-[clamp(1.4rem,2.4vw,1.9rem)] leading-[1.1] mb-3">{f.q}</h3>
                  <p className="muted max-w-[58ch]">{f.a}</p>
                  {f.points && (
                    <ul className="mt-4 grid gap-2 list-none p-0">
                      {f.points.map((p) => (
                        <li key={p} className="flex items-center gap-3 text-[15px]">
                          <span className="w-1.5 h-1.5 rounded-full bg-coral shrink-0" aria-hidden="true" />
                          {p}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
