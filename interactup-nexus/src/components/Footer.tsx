import { navLinks, WHATSAPP_COMMUNITY, WHATSAPP_CONTACT } from "../data/navigation";
import { initiatives } from "../data/initiatives";
import Button from "./Button";

const ln = "no-underline text-ivory/80 hover:text-coral transition-colors duration-200 inline-block py-1";

export default function Footer() {
  return (
    <footer className="on-dark section !pb-8 border-t border-[var(--border-dark)]">
      <div className="container-x">
        <div className="grid gap-10 lg:grid-cols-12 pb-14 border-b border-[var(--border-dark)] items-end">
          <h2 className="lg:col-span-8 text-[clamp(2.25rem,6vw,5rem)] leading-[1.02]">Ready to find your <em className="text-coral">people</em>?</h2>
          <div className="lg:col-span-4 lg:text-right"><Button href={WHATSAPP_COMMUNITY}>Join the community</Button></div>
        </div>
        <div className="grid gap-12 pt-14 grid-cols-2 lg:grid-cols-12">
          <div className="col-span-2 lg:col-span-4">
            <a href="#home" className="flex items-center gap-3 no-underline text-ivory mb-5"><img src="/img/logo.png" alt="" width={44} height={44} className="rounded-full bg-ivory" /><span className="display text-3xl">InteractUp</span></a>
            <p className="muted max-w-[36ch] leading-relaxed">A student and young-professional community for speaking, support, careers and startups. Free to join.</p>
          </div>
          <nav className="lg:col-span-2 lg:col-start-6" aria-label="Footer">
            <p className="label text-gold mb-4">Navigate</p>
            <ul className="list-none p-0 m-0 grid gap-1 text-[15px]">{navLinks.map((l) => <li key={l.href}><a href={l.href} className={ln}>{l.label}</a></li>)}</ul>
          </nav>
          <div className="lg:col-span-3">
            <p className="label text-gold mb-4">Initiatives</p>
            <ul className="list-none p-0 m-0 grid gap-1 text-[15px]">{initiatives.slice(1).map((i) => <li key={i.id}><a href={i.url} target="_blank" rel="noopener noreferrer" className={ln}>{i.name}</a></li>)}</ul>
          </div>
          <div className="col-span-2 lg:col-span-2">
            <p className="label text-gold mb-4">Talk to us</p>
            <ul className="list-none p-0 m-0 grid gap-1 text-[15px]">
              <li><a href={WHATSAPP_COMMUNITY} target="_blank" rel="noopener noreferrer" className={ln}>WhatsApp community</a></li>
              <li><a href={WHATSAPP_CONTACT} target="_blank" rel="noopener noreferrer" className={ln}>WhatsApp contact</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-14 pt-6 border-t border-[var(--border-dark)] text-[13px] muted flex flex-wrap gap-x-6 gap-y-2 justify-between"><span>&copy; {new Date().getFullYear()} InteractUp. Redesign concept.</span><a href="#home" className="no-underline muted hover:text-coral">Back to top &uarr;</a></div>
      </div>
    </footer>
  );
}
