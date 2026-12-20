import type { ComponentProps } from "react";

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div {...props} className={`rounded-card border border-line bg-surface p-4 ${className}`} />
  );
}
