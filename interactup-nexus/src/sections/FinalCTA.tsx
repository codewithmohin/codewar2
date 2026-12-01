import Reveal from "../components/Reveal";
import Button from "../components/Button";
import { WHATSAPP_COMMUNITY } from "../data/navigation";

export default function FinalCTA() {
  return (
    <section className="on-light section text-center">
      <div className="container-x">
        <Reveal><h2 className="text-[length:var(--fs-hero)] leading-[0.95] max-w-[12ch] mx-auto">You have a <em className="text-coral">place</em> here.</h2></Reveal>
        <Reveal delay={0.1}><p className="lede muted mt-8 mx-auto">Start small. Meet someone. Try something new. Discover what you&rsquo;re capable of.</p></Reveal>
        <Reveal delay={0.15}><div className="mt-10"><Button href={WHATSAPP_COMMUNITY}>Join the InteractUp Community</Button></div></Reveal>
      </div>
    </section>
  );
}
