import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

type Props = {
  href: string;
  children: ReactNode;
  variant?: "primary" | "ghost-dark" | "ghost-light" | "dark";
  external?: boolean;
  arrow?: boolean;
  className?: string;
};

export default function Button({ href, children, variant = "primary", external, arrow = true, className = "" }: Props) {
  const ext = external ?? /^https?:/.test(href);
  return (
    <a
      href={href}
      className={`btn btn-${variant} ${className}`}
      {...(ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
      {arrow && <ArrowRight size={18} aria-hidden="true" />}
    </a>
  );
}
