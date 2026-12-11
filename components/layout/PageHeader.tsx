import type { ReactNode } from "react";

/**
 * Page title bar shared by every route. Its desktop height matches the
 * sidebar brand block (--app-header-h) so both hairlines meet in one line.
 */
export function PageHeader({
  action,
  description,
  meta,
  title,
}: {
  action?: ReactNode;
  description?: string;
  meta?: ReactNode;
  title: string;
}) {
  return (
    <header className="z-20 border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] px-4 py-4 sm:px-6 lg:sticky lg:top-0 lg:flex lg:h-[var(--app-header-h)] lg:items-center lg:px-8 lg:py-0">
      <div className="flex w-full min-w-0 flex-wrap items-center gap-x-6 gap-y-3">
        <div className="min-w-0 basis-full lg:basis-0 lg:flex-1">
          <h1 className="truncate text-lg font-semibold leading-7 sm:text-xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-0.5 text-xs text-[var(--color-muted)] lg:truncate">
              {description}
            </p>
          ) : null}
        </div>
        {meta ? <div className="flex shrink-0 items-center">{meta}</div> : null}
        {action ? <div className="ml-auto flex shrink-0 items-center gap-2">{action}</div> : null}
      </div>
    </header>
  );
}

/** Compact inline figures for the header (replaces stacked metric cards). */
export function HeaderStats({
  items,
}: {
  items: Array<{ label: string; tone?: string; value: number | string }>;
}) {
  return (
    <dl className="flex items-center divide-x divide-[var(--color-hairline)] text-xs">
      {items.map((item) => (
        <div className="flex items-baseline gap-1.5 px-3 first:pl-0 last:pr-0" key={item.label}>
          <dt className="text-[var(--color-muted)]">{item.label}</dt>
          <dd
            className="font-semibold tabular-nums"
            style={item.tone ? { color: item.tone } : undefined}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
