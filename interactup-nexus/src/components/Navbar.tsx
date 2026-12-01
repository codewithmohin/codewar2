import { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { navLinks, teamLogin, WHATSAPP_COMMUNITY } from "../data/navigation";
import Button from "./Button";
import MobileMenu from "./MobileMenu";

const sectionIds = ["home", "explore", "initiatives", "community"];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("home");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sectionIds.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => { window.removeEventListener("scroll", onScroll); io.disconnect(); };
  }, []);

  return (
    <>
      <header
        className="fixed top-0 inset-x-0 z-50 transition-colors duration-200"
        style={{ background: scrolled ? "rgba(17,17,17,0.82)" : "transparent", backdropFilter: scrolled ? "blur(10px)" : "none", borderBottom: scrolled ? "1px solid var(--border-dark)" : "1px solid transparent" }}
      >
        <nav className="container-x flex items-center justify-between h-16 text-ivory" aria-label="Main">
          <a href="#home" className="flex items-center gap-2.5 no-underline text-ivory" aria-label="InteractUp home">
            <img src="/img/logo.png" alt="" width={34} height={34} className="rounded-full bg-ivory" />
            <span className="display text-2xl">InteractUp</span>
          </a>
          <ul className="hidden lg:flex items-center gap-8 list-none m-0 p-0 text-[14px]">
            {navLinks.map((l) => (
              <li key={l.href}>
                <a href={l.href} className={`no-underline transition-colors duration-150 hover:text-coral ${active === l.href.slice(1) ? "text-coral" : "text-ivory"}`} aria-current={active === l.href.slice(1) ? "true" : undefined}>
                  {l.label}
                </a>
              </li>
            ))}
            <li>
              <a href={teamLogin.href} target="_blank" rel="noopener noreferrer" className="no-underline text-muted-dark hover:text-ivory transition-colors duration-150">{teamLogin.label}</a>
            </li>
          </ul>
          <div className="flex items-center gap-3">
            <div className="hidden sm:block"><Button href={WHATSAPP_COMMUNITY} arrow={false} className="!min-h-10 !px-5 !text-[14px]">Join Community</Button></div>
            <button className="lg:hidden w-11 h-11 grid place-items-center text-ivory icon-btn" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={26} /></button>
          </div>
        </nav>
      </header>
      <MobileMenu open={open} onClose={() => setOpen(false)} active={active} />
    </>
  );
}
