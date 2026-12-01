import type { Member } from "../data/committee";

export default function MemberCard({ m }: { m: Member }) {
  return (
    <figure className="m-0 group member">
      <div className="zoom overflow-hidden rounded-[var(--radius-medium)] bg-surface-dark aspect-[4/5] relative">
        {m.image ? (
          <img src={m.image} alt={`Portrait of ${m.name}`} width={640} height={640} loading="lazy" decoding="async" className="w-full h-full object-cover ph" />
        ) : (
          <div className="w-full h-full grid place-items-center display text-7xl text-muted-dark" aria-hidden="true">{m.name[0]}</div>
        )}
        <span className="sheen" aria-hidden="true" />
      </div>
      <figcaption className="pt-4">
        <p className="display text-[1.7rem] leading-none tracking-wide">{m.name}</p>
        <p className="label text-coral mt-2">{m.role}</p>
        <p className="text-[13px] muted mt-1">{m.tenure}</p>
        <p className="text-[14px] muted mt-2">{m.trait}</p>
      </figcaption>
    </figure>
  );
}
