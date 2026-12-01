import { useState } from "react";
import type { EventItem } from "../data/events";

export default function GalleryCard({ item, className = "", onOpen }: { item: EventItem; className?: string; onOpen: (e: EventItem) => void }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <button onClick={() => onOpen(item)} className={`zoom lift group relative overflow-hidden rounded-[var(--radius-medium)] bg-surface-dark shadow-[0_1px_0_rgba(0,0,0,0.04)] hover:shadow-[0_24px_40px_-20px_rgba(0,0,0,0.5)] text-left cursor-pointer p-0 border-0 ${className}`}>
      <span className={`block relative ${loaded ? "" : "skeleton"}`} style={{ aspectRatio: `${item.w} / ${item.h}` }}>
        <img
          src={item.src}
          alt={`Poster: ${item.title}`}
          width={item.w}
          height={item.h}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          className={`w-full h-auto block transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`}
        />
      </span>
      <span className="absolute inset-x-0 bottom-0 p-4 pt-20 text-ivory translate-y-1 opacity-95 transition-transform duration-500 group-hover:translate-y-0" style={{ background: "linear-gradient(to top, rgba(10,10,10,0.96) 35%, transparent)" }}>
        <span className="label text-gold block mb-1">{item.tag}</span>
        <span className="display text-[1.1rem] md:text-[1.4rem] leading-tight block">{item.title}</span>
      </span>
    </button>
  );
}
