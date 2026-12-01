import type { ReactNode } from "react";
import Reveal from "./Reveal";

type Props = { eyebrow: string; title: ReactNode; intro?: ReactNode; accent?: string; className?: string };

export default function SectionHeading({ eyebrow, title, intro, accent = "text-coral", className = "" }: Props) {
  return (
    <Reveal className={className}>
      <p className={`label mb-5 ${accent}`}>{eyebrow}</p>
      <h2 className="h2 max-w-[16ch]">{title}</h2>
      {intro && <p className="lede muted mt-8">{intro}</p>}
    </Reveal>
  );
}
