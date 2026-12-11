import { ChevronDown } from "lucide-react";
import { ReviewStatusBadge } from "@/components/review/ReviewStatusBadge";
import { getReviewEventLabel } from "@/features/review/labels";
import type { ReviewStatusEvent } from "@/features/review/types";
import { formatDate } from "@/lib/format";

export function ReviewEventTimeline({ events }: { events: ReviewStatusEvent[] }) {
  return (
    <details className="group border-t border-[var(--color-hairline)]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-4 text-sm font-medium hover:bg-[var(--color-surface-soft)] sm:px-6 lg:px-10 [&::-webkit-details-marker]:hidden">
        <span>
          상태 변경 기록{" "}
          <span className="tabular-nums text-[var(--color-muted)]">
            {events.length}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className="text-[var(--color-muted)] transition-transform group-open:rotate-180"
          size={16}
          strokeWidth={1.8}
        />
      </summary>
      {events.length > 0 ? (
        <ol className="grid px-4 pb-6 sm:px-6 lg:px-10">
          {events.map((event, index) => (
            <li
              className="relative grid grid-cols-[16px_minmax(0,1fr)] gap-3 pb-5 last:pb-0"
              key={event.id}
            >
              {index < events.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-[7px] top-4 w-px bg-[var(--color-hairline)]"
                />
              ) : null}
              <span
                aria-hidden="true"
                className="relative z-10 mt-1 size-4 rounded-full border-4 border-[var(--color-canvas)] bg-[var(--color-ink)] ring-1 ring-[var(--color-hairline)]"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">
                    {getReviewEventLabel(event.type)}
                  </p>
                  <ReviewStatusBadge status={event.toStatus} />
                  <span className="text-xs text-[var(--color-muted)]">
                    {formatDate(event.createdAt)}
                  </span>
                </div>
                {event.message ? (
                  <p className="mt-1 text-sm leading-6 text-[var(--color-body)]">
                    {event.message}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="px-4 pb-6 text-sm text-[var(--color-muted)] sm:px-6 lg:px-10">
          저장된 상태 변경 기록이 없습니다.
        </p>
      )}
    </details>
  );
}
