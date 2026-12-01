import SectionHeading from "../components/SectionHeading";
import Reveal from "../components/Reveal";
import CountUp from "../components/CountUp";

const pillars = [
  { n: "01", title: "Supportive Peer Network", body: "No card-swapping ego. Students, MBAs, CAs and creatives connect as genuine, supportive peers.", tone: "text-gold" },
  { n: "02", title: "Fearless Expression", body: "Crush stage anxiety in weekly certified fluency batches and impromptu speaking games.", tone: "text-coral" },
  { n: "03", title: "Wellness and Authentic Bonds", body: "Curated wellness circles that give real life support. Strangers become family.", tone: "text-sage" },
];
// Only numbers that appear on interactup.in.
const stats: [number, string][] = [[5000, "members"], [14, "inclusive initiatives"], [400, "business casing outlines solved"], [300, "students who conquered stage anxiety"]];

export default function Impact() {
  return (
    <section id="impact" className="on-dark section">
      <div className="container-x">
        <SectionHeading eyebrow="02 · What we stand for" title="Three ideas hold it together." accent="text-gold" />
        <div className="mt-16 border-t rule-dark">
          {pillars.map((p, i) => (
            <Reveal key={p.n} delay={i * 0.05}>
              <div className="grid md:grid-cols-12 gap-4 md:gap-8 py-8 md:py-10 border-b rule-dark items-baseline">
                <span className={`label md:col-span-1 ${p.tone}`}>{p.n}</span>
                <h3 className="md:col-span-6 text-[clamp(1.9rem,4vw,3.25rem)]">{p.title}</h3>
                <p className="md:col-span-5 muted max-w-[44ch]">{p.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <dl className="mt-20 grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12 m-0 border-t rule-dark pt-12">
          {stats.map(([n, l], i) => (
            <Reveal key={l} delay={i * 0.08} className="stat">
              <dt className="display stat-num text-ivory"><CountUp to={n} suffix="+" /></dt>
              <dd className="label muted m-0 mt-4 max-w-[22ch] leading-relaxed">{l}</dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}
