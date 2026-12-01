import SectionHeading from "../components/SectionHeading";
import Reveal from "../components/Reveal";
import Button from "../components/Button";
import { initiatives } from "../data/initiatives";
import { WHATSAPP_CONTACT } from "../data/navigation";

const blueprint = initiatives.find((i) => i.id === "blueprint")!;
const points = [
  ["Test ideas in real time", "Weekly check-ins to share launch roadblocks and get early feedback."],
  ["Find a co-founder", "Mentorship directories, fundraising worksheets and a co-founder matchmaker."],
  ["Build real projects", "Co-create and co-lead community projects with the core team."],
];

export default function StartupLaunch() {
  return (
    <section id="startup" className="section" style={{ background: "var(--color-coral)", color: "var(--color-obsidian)" }}>
      <div className="container-x grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <Reveal><p className="label mb-5">09 · Startup launchpad</p></Reveal>
          <Reveal><h2 className="h2 max-w-[12ch]">Turn the idea into something real.</h2></Reveal>
          <Reveal delay={0.1}><p className="lede mt-6 max-w-[46ch]">For early-stage founders, co-founders and builders who learn by shipping.</p></Reveal>
          <Reveal delay={0.15}><div className="mt-9 flex flex-wrap gap-3"><Button href={blueprint.url} variant="dark">Apply to Blueprint Syndicate</Button><Button href={`${WHATSAPP_CONTACT}?text=Hi!%20I'm%20interested%20in%20joining%20the%20InteractUp%20Start-Up%20Group.`} variant="ghost-light">Join the Start-Up Group</Button></div></Reveal>
        </div>
        <ul className="lg:col-span-6 list-none p-0 m-0 border-t border-obsidian/30 self-end">
          {points.map(([t, d], i) => (
            <Reveal as="li" key={t} delay={i * 0.06} className="py-6 border-b border-obsidian/30 grid grid-cols-[2.5rem_1fr] gap-2"><span className="label pt-2">0{i + 1}</span><div><h3 className="text-[2rem] leading-none mb-2">{t}</h3><p>{d}</p></div></Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
