import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Trophy, Pause, Flame } from "lucide-react";
import SectionHeading from "../components/SectionHeading";

const levels = ["Bronze 2", "Bronze 1", "Silver 2", "Silver 1", "Gold 2", "Gold 1"];
const ease = [0.22, 1, 0.36, 1] as const;

export default function StreakArena() {
  const [level, setLevel] = useState(-1);
  const [wins, setWins] = useState(0);
  const [tick, setTick] = useState(0);
  const [paused, setPaused] = useState(false);
  const [feed, setFeed] = useState("Win or lose a round to see how the ladder works.");
  const win = () => {
    setPaused(false); setTick((t) => t + 1);
    if (level >= levels.length - 1) { setFeed("You are at the top level. Gold 1 is the maximum."); return; }
    setLevel(level + 1); setWins(wins + 1); setFeed(`Win. You moved up to ${levels[level + 1]}.`);
  };
  const lose = () => {
    setPaused(true); setTick((t) => t + 1);
    setFeed(level < 0 ? "Loss. No level yet, and nothing is lost. Your next win starts the ladder." : `Loss. Your streak pauses, but you stay at ${levels[level]}. Your next win picks up from here.`);
  };
  const pct = ((level + 1) / levels.length) * 100;

  return (
    <section id="streak" className="on-dark section overflow-hidden">
      <motion.div aria-hidden="true" className="pointer-events-none absolute -left-32 top-1/3 w-[520px] h-[520px] rounded-full" style={{ background: "radial-gradient(circle, rgba(217,183,110,0.18), transparent 65%)" }} animate={{ scale: [1, 1.15, 1], opacity: [0.7, 1, 0.7] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }} />
      <div className="container-x relative grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHeading eyebrow="06 · Streak arena" title="Losing never resets you." accent="text-gold" intro="Win soft-skill competitions, fluency debates and showcases to climb the ladder. A loss only pauses your streak. Every certificate carries a verification ID you can add to a resume or LinkedIn." />
          <div className="mt-10 flex flex-wrap gap-3">
            <button onClick={win} className="btn btn-primary border-0"><Trophy size={18} />Win a round</button>
            <button onClick={lose} className="btn btn-ghost-dark"><Pause size={18} />Lose a round</button>
          </div>
          <AnimatePresence mode="wait">
            <motion.p key={tick + feed} className="mt-8 text-[15px] muted min-h-14 max-w-[46ch]" aria-live="polite" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease }}>{feed}</motion.p>
          </AnimatePresence>
        </div>
        <div className="lg:col-span-7">
          <div className="rounded-[var(--radius-large)] border border-[var(--border-dark)] bg-surface-dark/60 p-6 md:p-8 backdrop-blur">
            <div className="flex items-end justify-between gap-6 mb-6">
              <div className="min-w-0">
                <p className="label muted">Current level</p>
                <div className="h-[3rem] sm:h-[3.4rem] overflow-hidden relative">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.p key={level} className="display text-4xl sm:text-5xl text-gold whitespace-nowrap" initial={{ y: "100%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-100%", opacity: 0 }} transition={{ duration: 0.5, ease }}>{level < 0 ? "Newcomer" : levels[level]}</motion.p>
                  </AnimatePresence>
                </div>
              </div>
              <div className="text-right">
                <p className="label muted flex items-center gap-1.5 justify-end"><Flame size={14} className={paused ? "text-muted-dark" : "text-coral"} aria-hidden="true" />Win streak</p>
                <motion.p key={wins} className="display text-5xl" initial={{ scale: 1.35, color: "#f45b35" }} animate={{ scale: 1, color: "#f4f0e8" }} transition={{ duration: 0.6, ease }}>{wins}</motion.p>
              </div>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden mb-6" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Ladder progress">
              <motion.div className="h-full rounded-full" style={{ background: "linear-gradient(90deg, var(--color-coral), var(--color-gold))" }} initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease }} />
            </div>
            <ol className="list-none p-0 m-0 grid gap-2">
              {levels.map((l, i) => {
                const on = i <= level, cur = i === level;
                return (
                  <motion.li key={l} className="relative overflow-hidden rounded-[var(--radius-small)] border px-4 py-3 flex items-center justify-between" initial={false} animate={{ borderColor: cur ? "rgba(217,183,110,0.9)" : "rgba(255,255,255,0.12)", x: cur ? 6 : 0 }} transition={{ duration: 0.5, ease }}>
                    <motion.span aria-hidden="true" className="absolute inset-y-0 left-0 bg-gold/20" initial={false} animate={{ width: on ? "100%" : "0%" }} transition={{ duration: 0.7, ease }} />
                    <span className={`relative text-[15px] ${cur ? "text-gold font-medium" : on ? "" : "muted"}`}>{l}</span>
                    <span className="relative label muted">{cur ? "Current" : on ? "Reached" : "Locked"}</span>
                  </motion.li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
