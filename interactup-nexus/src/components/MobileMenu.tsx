import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { navLinks, teamLogin, WHATSAPP_COMMUNITY } from "../data/navigation";
import Button from "./Button";

export default function MobileMenu({ open, onClose, active }: { open: boolean; onClose: () => void; active: string }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog" aria-modal="true" aria-label="Menu"
          className="fixed inset-0 z-[60] bg-obsidian text-ivory flex flex-col"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
        >
          <div className="container-x flex items-center justify-between h-16">
            <span className="display text-2xl">InteractUp</span>
            <button className="w-11 h-11 grid place-items-center icon-btn" aria-label="Close menu" onClick={onClose}><X size={26} /></button>
          </div>
          <ul className="container-x list-none m-0 pt-8 flex flex-col gap-1">
            {navLinks.map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={onClose} className={`display no-underline block py-2 text-[clamp(2.5rem,12vw,4rem)] leading-[1.05] ${active === l.href.slice(1) ? "text-coral" : "text-ivory"}`}>{l.label}</a>
              </li>
            ))}
            <li><a href={teamLogin.href} target="_blank" rel="noopener noreferrer" className="no-underline text-muted-dark block py-4">{teamLogin.label}</a></li>
          </ul>
          <div className="container-x mt-auto pb-10"><Button href={WHATSAPP_COMMUNITY} className="w-full justify-center">Join Community</Button></div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
