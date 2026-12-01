import Reveal from "../components/Reveal";
import Button from "../components/Button";

export default function CommunityIntro() {
  return (
    <section id="explore" className="on-light section">
      <div className="container-x grid gap-12 lg:grid-cols-12 items-end">
        <div className="lg:col-span-8">
          <Reveal><p className="label text-coral mb-6">01 &middot; Discover</p></Reveal>
          <Reveal><h2 className="text-[length:var(--fs-hero)] leading-[0.95]">Everyone <em>starts</em> somewhere.</h2></Reveal>
          <Reveal delay={0.1}>
            <p className="lede muted mt-10">
              &ldquo;You don&rsquo;t have to be great to start, but you have to start to be great.&rdquo; InteractUp is a free, supportive community where students, MBAs, CAs and creatives meet as genuine peers, build confidence and make lifelong friends.
            </p>
          </Reveal>
          <Reveal delay={0.15}><div className="mt-8"><Button href="#impact" variant="ghost-light">See what we stand for</Button></div></Reveal>
        </div>
        <Reveal className="lg:col-span-4" delay={0.1}>
          <div className="zoom overflow-hidden rounded-[var(--radius-large)] aspect-[4/5] bg-surface-light">
            <img src="/img/meetup_bangalore.webp" alt="Poster for an InteractUp professional meetup in Bangalore" width={478} height={717} loading="lazy" decoding="async" className="w-full h-full object-cover" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
