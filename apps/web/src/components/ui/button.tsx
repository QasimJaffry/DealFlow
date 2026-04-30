import clsx from "clsx";
import type { ButtonHTMLAttributes } from "react";

export function Button({
  className,
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  return (
    <button
      type="button"
      className={clsx(
        "inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50",
        variant === "primary" &&
          "bg-accent text-white shadow-sm ring-1 ring-accent/20 hover:bg-accent/[0.88] focus-visible:outline-accent",
        variant === "secondary" &&
          "border border-border bg-surface text-foreground shadow-sm hover:bg-background hover:border-foreground/20 focus-visible:outline-accent",
        variant === "ghost" &&
          "text-muted hover:bg-accent-soft/60 hover:text-accent focus-visible:outline-accent",
        variant === "danger" &&
          "bg-danger text-white shadow-sm ring-1 ring-danger/20 hover:bg-danger/90 focus-visible:outline-danger",
        className,
      )}
      {...props}
    />
  );
}
