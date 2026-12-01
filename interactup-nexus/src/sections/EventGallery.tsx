import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import SectionHeading from "../components/SectionHeading";
import GalleryCard from "../components/GalleryCard";
import { events, eventFilters, type EventItem } from "../data/events";


export default function EventGallery() {
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState<EventItem | null>(null);
  const list = filter === "all" ? events : events.filter((e) => e.category === filter);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [open]);

  return (
    <section id="gallery" className="on-surface section">
      <div className="container-x">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8">
          <SectionHeading eyebrow="05 · The live archive" title="Sessions, talks and battles." accent="text-coral" intro="Posters and moments from our masterclasses, debates and meetups." />
          <div role="tablist" aria-label="Filter events" className="flex flex-wrap gap-2">
            {eventFilters.map((f) => (
              <button key={f.id} role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)} className={`min-h-10 px-4 rounded-full border text-[14px] cursor-pointer pill ${filter === f.id ? "bg-obsidian text-ivory border-obsidian" : "bg-transparent border-[var(--border-light)]"}`}>{f.label}</button>
            ))}
          </div>
        </div>
        <motion.div key={filter} className="masonry mt-14" initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.06 } } }}>
          {list.map((e) => (
            <motion.div key={e.id} variants={{ h: { opacity: 0, y: 30, scale: 0.98 }, s: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } } }}>
              <GalleryCard item={e} onOpen={setOpen} className="w-full block" />
            </motion.div>
          ))}
        </motion.div>
        {list.length === 0 && <p className="muted mt-14 text-center text-[15px]">No events in this filter yet. Try the All tab.</p>}
      </div>
      <AnimatePresence>
        {open && (
          <motion.div role="dialog" aria-modal="true" aria-label={open.title} className="fixed inset-0 z-[70] bg-obsidian/90 grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(null)}>
            <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.96, opacity: 0 }} transition={{ duration: 0.2 }} className="max-w-[920px] w-full max-h-[90vh] grid md:grid-cols-2 bg-ivory rounded-[var(--radius-large)] overflow-hidden" onClick={(e) => e.stopPropagation()}>
              <img src={open.src} alt={`Poster: ${open.title}`} width={open.w} height={open.h} decoding="async" className="w-full h-full max-h-[50vh] md:max-h-[90vh] object-contain bg-obsidian" />
              <div className="p-6 md:p-8 relative overflow-auto">
                <button autoFocus onClick={() => setOpen(null)} className="absolute top-3 right-3 w-11 h-11 grid place-items-center bg-transparent border-0 cursor-pointer" aria-label="Close"><X /></button>
                <p className="label text-coral mb-3">{open.tag}</p>
                <h3 className="text-4xl mb-4">{open.title}</h3>
                <p className="muted">{open.desc}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
