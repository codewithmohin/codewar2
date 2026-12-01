import { motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import Button from "../components/Button";

const lines = ["You were never", "meant to grow", "alone."];
const ease = [0.22, 1, 0.36, 1] as const;

export default function Hero() {
  return (
    <section id="home" className="on-dark relative overflow-hidden min-h-[100svh] flex items-center pt-24 pb-20">
      <div aria-hidden="true" className="absolute -right-40 -top-40 w-[680px] h-[680px] rounded-full opacity-35" style={{ background: "radial-gradient(circle, var(--color-coral) 0%, transparent 65%)" }} />
      <div aria-hidden="true" className="hidden md:block absolute right-[4vw] top-[18vh] w-[28vw] max-w-[380px]">
        <motion.img src="/img/speaking_battle_intense.webp" alt="" width={477} height={703} decoding="async" fetchPriority="low" className="w-[62%] rounded-[var(--radius-medium)] ml-auto rotate-[4deg] shadow-2xl" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 0.95, y: 0 }} transition={{ duration: 1, delay: 0.5, ease }} />
        <motion.img src="/img/orators_arena.webp" alt="" width={573} height={717} decoding="async" fetchPriority="low" className="w-[55%] rounded-[var(--radius-medium)] -mt-16 -rotate-[5deg] shadow-2xl" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 0.95, y: 0 }} transition={{ duration: 1, delay: 0.7, ease }} />
      </div>
      <div className="container-x relative w-full">
        <p className="label text-sage mb-10 hero-fade">InteractUp &middot; A student community</p>
        <h1 className="text-[length:var(--fs-hero)] leading-[0.95] max-w-[13ch] md:max-w-[11ch]">
          {lines.map((l, i) => (
            <span key={l} className="line-mask">
              <span className={`block hero-line ${i === 2 ? "text-coral italic" : ""}`} style={{ animationDelay: `${0.05 + i * 0.1}s` }}>{l}</span>
            </span>
          ))}
        </h1>
        <p className="lede muted mt-8 max-w-[52ch] hero-fade" style={{ animationDelay: "0.3s" }}>
          A community for the curious, the ambitious, and the people still figuring it out.
        </p>
        <div className="mt-10 flex flex-wrap gap-4 hero-fade" style={{ animationDelay: "0.4s" }}>
          <Button href="#community">Find Your Circle</Button>
          <Button href="#explore" variant="ghost-dark">Explore the Community</Button>
        </div>
      </div>
      <a href="#explore" className="absolute bottom-6 left-1/2 -translate-x-1/2 text-muted-dark flex flex-col items-center gap-1 no-underline label" aria-label="Scroll to explore">
        Scroll <ChevronDown size={18} className="animate-bounce [animation-duration:2.4s]" />
      </a>
    </section>
  );
}
