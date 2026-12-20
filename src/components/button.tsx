import Link from "next/link";
import type { ComponentProps } from "react";

const base =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-6 py-2.5 " +
  "font-medium transition-[transform,background-color,border-color] duration-150 " +
  "ease-out-strong active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60";

const variants = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  secondary: "border border-line bg-surface hover:border-primary",
  danger: "border border-danger text-danger hover:bg-surface",
};

type Variant = { variant?: keyof typeof variants };

function classes(variant: keyof typeof variants, extra = "") {
  return `${base} ${variants[variant]} ${extra}`;
}

export function Button({
  variant = "primary",
  className,
  ...props
}: ComponentProps<"button"> & Variant) {
  return <button {...props} className={classes(variant, className)} />;
}

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof Link> & Variant) {
  return <Link {...props} className={classes(variant, className)} />;
}
