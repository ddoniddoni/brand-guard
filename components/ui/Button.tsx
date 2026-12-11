import type { ButtonHTMLAttributes } from "react";
import { cx } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-canvas)] disabled:cursor-not-allowed";

const variants: Record<ButtonVariant, string> = {
  danger:
    "border border-[var(--color-hairline)] text-[var(--color-risk-critical-text)] hover:border-[var(--color-risk-critical-text)] hover:bg-[var(--color-risk-critical-bg)] disabled:opacity-50",
  ghost:
    "text-[var(--color-body)] hover:bg-[var(--color-surface-soft)] hover:text-[var(--color-ink)] disabled:opacity-50",
  primary:
    "bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-active)] disabled:bg-[var(--color-primary-disabled)]",
  secondary:
    "border border-[var(--color-hairline)] bg-[var(--color-panel)] text-[var(--color-ink)] hover:bg-[var(--color-surface-soft)] disabled:opacity-50",
};

const sizes: Record<ButtonSize, string> = {
  lg: "min-h-12 px-5 text-sm",
  md: "min-h-10 px-4 text-sm",
  sm: "min-h-8 px-3 text-xs",
};

/** Class list for anything that should look like a button (links included). */
export function buttonClassName({
  className,
  size = "md",
  variant = "secondary",
}: {
  className?: string;
  size?: ButtonSize;
  variant?: ButtonVariant;
} = {}) {
  return cx(base, variants[variant], sizes[size], className);
}

export function Button({
  className,
  size,
  type = "button",
  variant,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: ButtonSize;
  variant?: ButtonVariant;
}) {
  return (
    <button
      className={buttonClassName({ className, size, variant })}
      type={type}
      {...props}
    />
  );
}
