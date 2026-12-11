"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { useRef } from "react";
import { cx } from "@/lib/utils";

export type SegmentedOption<T extends string> = {
  count?: number;
  icon?: ReactNode;
  label: string;
  value: T;
};

/**
 * Single-choice control rendered as a radio group (arrow keys move the
 * selection, like native radios). Used for filters and short enums.
 */
export function SegmentedControl<T extends string>({
  className,
  label,
  onChange,
  options,
  size = "sm",
  stretch = false,
  value,
}: {
  className?: string;
  label: string;
  onChange: (value: T) => void;
  options: Array<SegmentedOption<T>>;
  size?: "sm" | "md";
  stretch?: boolean;
  value: T;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;

    if (!step) {
      return;
    }

    event.preventDefault();
    const nextIndex = (index + step + options.length) % options.length;
    onChange(options[nextIndex].value);
    refs.current[nextIndex]?.focus();
  };

  return (
    <div
      aria-label={label}
      className={cx(
        "inline-flex items-center gap-0.5 rounded-full bg-[var(--color-surface-soft)] p-0.5",
        stretch && "flex w-full",
        className,
      )}
      role="radiogroup"
    >
      {options.map((option, index) => {
        const isActive = option.value === value;

        return (
          <button
            aria-checked={isActive}
            className={cx(
              "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium transition-[background-color,color,box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]",
              size === "sm" ? "min-h-7 px-3 text-xs" : "min-h-9 px-3.5 text-sm",
              stretch && "flex-1",
              isActive
                ? "bg-[var(--color-panel)] text-[var(--color-ink)] shadow-[0_0_0_1px_var(--color-hairline),0_1px_2px_rgba(0,0,0,0.06)]"
                : "text-[var(--color-muted)] hover:text-[var(--color-ink)]",
            )}
            key={option.value}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            ref={(element) => {
              refs.current[index] = element;
            }}
            role="radio"
            tabIndex={isActive ? 0 : -1}
            type="button"
          >
            {option.icon}
            {option.label}
            {option.count !== undefined ? (
              <span
                className={cx(
                  "tabular-nums",
                  isActive ? "text-[var(--color-muted)]" : "text-[var(--color-muted-soft)]",
                )}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
