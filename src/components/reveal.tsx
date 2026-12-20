import type { ReactNode } from "react";

// Slides content up as it scrolls into view. Pure CSS: no JavaScript, never hidden, and browsers
// without scroll timelines simply show it in place.
export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`reveal ${className}`}>{children}</div>;
}
