import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import MemberCard from "../components/MemberCard";
import { committee } from "../data/committee";

const ease = [0.22, 1, 0.36, 1] as const;
const words = ["Meet", "the", "National", "Core", "Committee."];

export default function CoreCommittee() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const glow = useTransform(scrollYProgress, [0, 1], ["-8%", "12%"]);
  return (
    <section id="committee" ref={ref} className="cine section">
      <motion.div aria-hidden="true" className="absolute right-[-10%] w-[60vw] max-w-[760px] aspect-square rounded-full pointer-events-none" style={{ y: glow, top: "10%", background: "radial-gradient(circle, rgba(244,91,53,0.16), transparent 65%)" }} />
      <div className="container-x relative">
        <p className="label text-coral mb-6">08 · The people</p>
        <motion.h2 className="h2 !max-w-[14ch]" aria-label="Meet the National Core Committee." initial="h" whileInView="s" viewport={{ once: true, margin: "0px 0px -10% 0px" }} variants={{ s: { transition: { staggerChildren: 0.09 } } }}>
          {words.map((w) => (
            <span key={w} className="line-mask mr-[0.28em]" style={{ display: "inline-block" }} aria-hidden="true">
              <motion.span className={`inline-block ${w === "Committee." ? "text-coral italic" : ""}`} variants={{ h: { y: "110%" }, s: { y: 0, transition: { duration: 1, ease } } }}>{w}</motion.span>
            </span>
          ))}
        </motion.h2>
        <motion.p className="lede muted mt-8" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1, delay: 0.5 }}>Student and alumni leaders who steer InteractUp. Tenure 2026 - 2027.</motion.p>
        <div className="mt-20 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 md:gap-x-7 gap-y-14">
          {committee.map((m, i) => (
            <motion.div key={m.name} className={i % 2 ? "lg:translate-y-10" : ""} initial={{ opacity: 0, y: 60, clipPath: "inset(0 0 18% 0)" }} whileInView={{ opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)" }} viewport={{ once: true, margin: "-8% 0px" }} transition={{ duration: 1.1, delay: (i % 4) * 0.1, ease }}>
              <MemberCard m={m} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
