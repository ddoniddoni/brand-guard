import type { Severity } from "@/features/policy/types";
import { getSeverityLabel } from "@/features/policy/labels";
import { getSeverityColor, severityOrder } from "@/features/review/result-view";
import { cx } from "@/lib/utils";

/** Stacked severity distribution; the accessible text lists every count. */
export function SeverityBar({
  className,
  counts,
}: {
  className?: string;
  counts: Record<Severity, number>;
}) {
  const total = severityOrder.reduce((sum, severity) => sum + counts[severity], 0);

  return (
    <div className={cx("grid gap-2", className)}>
      <div
        aria-hidden="true"
        className="flex h-1.5 gap-px overflow-hidden rounded-full bg-[var(--color-surface-strong)]"
      >
        {total > 0
          ? severityOrder.map((severity) =>
              counts[severity] > 0 ? (
                <span
                  key={severity}
                  style={{
                    background: getSeverityColor(severity),
                    width: `${(counts[severity] / total) * 100}%`,
                  }}
                />
              ) : null,
            )
          : null}
      </div>
      <p className="sr-only">
        {severityOrder
          .map((severity) => `${getSeverityLabel(severity)} ${counts[severity]}개`)
          .join(", ")}
      </p>
    </div>
  );
}
