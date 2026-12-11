"use client";

import { Pencil } from "lucide-react";
import type { ReactNode } from "react";
import { SeverityBadge } from "@/components/ui/SeverityBadge";
import {
  getMatchTypeLabel,
  getPolicyCategoryLabel,
  getPolicyTermTypeLabel,
  getSeverityLabel,
} from "@/features/policy/labels";
import type { PolicyTerm } from "@/features/policy/types";
import { cx } from "@/lib/utils";

/**
 * Dictionary table. Columns collapse as space shrinks: on mobile only the
 * term (with an inline summary), the switch and edit remain; while the edit
 * panel is open (`compact`) secondary columns wait for wide screens.
 */
export function PolicyTermTable({
  compact,
  onEdit,
  onToggle,
  selectedTermId,
  terms,
}: {
  compact: boolean;
  onEdit: (term: PolicyTerm) => void;
  onToggle: (term: PolicyTerm) => void;
  selectedTermId: string;
  terms: PolicyTerm[];
}) {
  const secondary = compact ? "hidden 2xl:table-cell" : "hidden xl:table-cell";

  return (
    <table className="w-full table-fixed border-collapse text-left text-sm">
      <thead className="sticky top-0 z-10 bg-[var(--color-canvas)] text-xs text-[var(--color-muted)] lg:top-[var(--app-header-h)]">
        <tr className="border-b border-[var(--color-hairline)]">
          <TableHead>표현</TableHead>
          <TableHead className="hidden w-[92px] md:table-cell">유형</TableHead>
          <TableHead className="hidden w-[84px] md:table-cell">심각도</TableHead>
          <TableHead className={cx("w-[168px]", secondary)}>카테고리</TableHead>
          <TableHead className={cx("w-[104px]", secondary)}>매칭</TableHead>
          <TableHead
            className={cx("w-[23%]", compact ? "hidden" : "hidden lg:table-cell")}
          >
            대체 표현
          </TableHead>
          <TableHead className="w-[64px]">사용</TableHead>
          <TableHead className="w-[56px] sm:w-[72px] lg:w-[80px]">
            <span className="sr-only">수정</span>
          </TableHead>
        </tr>
      </thead>
      <tbody>
        {terms.map((term) => (
          <PolicyTermRow
            compact={compact}
            isSelected={term.id === selectedTermId}
            key={term.id}
            onEdit={onEdit}
            onToggle={onToggle}
            secondary={secondary}
            term={term}
          />
        ))}
      </tbody>
    </table>
  );
}

function TableHead({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <th className={cx("whitespace-nowrap px-3 py-2.5 font-medium first:pl-4 sm:first:pl-6 lg:first:pl-8", className)}>
      {children}
    </th>
  );
}

function PolicyTermRow({
  compact,
  isSelected,
  onEdit,
  onToggle,
  secondary,
  term,
}: {
  compact: boolean;
  isSelected: boolean;
  onEdit: (term: PolicyTerm) => void;
  onToggle: (term: PolicyTerm) => void;
  secondary: string;
  term: PolicyTerm;
}) {
  const muted = !term.enabled && "opacity-55";

  return (
    <tr
      aria-selected={isSelected}
      className={cx(
        "cursor-pointer border-b border-[var(--color-hairline-soft)] align-middle transition-colors",
        isSelected
          ? "bg-[var(--color-selected-row)] shadow-[inset_2px_0_0_var(--color-ink)]"
          : "hover:bg-[var(--color-surface-soft)]",
      )}
      onClick={() => onEdit(term)}
    >
      <td className={cx("py-3 pl-4 pr-3 sm:pl-6 lg:pl-8", muted)}>
        <p className="flex min-w-0 items-center gap-2">
          <span
            className={cx(
              "truncate font-medium text-[var(--color-ink)]",
              term.matchType === "regex" && "font-mono text-[13px]",
            )}
            title={term.term}
          >
            {term.term}
          </span>
        </p>
        <p className="mt-0.5 truncate text-xs text-[var(--color-muted)]" title={term.reason}>
          {term.reason}
        </p>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--color-muted)] md:hidden">
          <TypeLabel type={term.type} />
          <span>· {getSeverityLabel(term.severity)}</span>
          {term.replacementSuggestion ? (
            <span className="truncate">→ {term.replacementSuggestion}</span>
          ) : null}
        </p>
      </td>
      <td className={cx("hidden whitespace-nowrap px-3 py-3 md:table-cell", muted)}>
        <TypeLabel type={term.type} />
      </td>
      <td className={cx("hidden whitespace-nowrap px-3 py-3 md:table-cell", muted)}>
        <SeverityBadge severity={term.severity} />
      </td>
      <td
        className={cx("truncate whitespace-nowrap px-3 py-3 text-[var(--color-body)]", secondary, muted)}
        title={getPolicyCategoryLabel(term.category)}
      >
        {getPolicyCategoryLabel(term.category)}
      </td>
      <td className={cx("whitespace-nowrap px-3 py-3 text-[var(--color-body)]", secondary, muted)}>
        {getMatchTypeLabel(term.matchType)}
      </td>
      <td
        className={cx(
          "truncate whitespace-nowrap px-3 py-3",
          compact ? "hidden" : "hidden lg:table-cell",
          term.replacementSuggestion ? "text-[var(--color-body)]" : "text-[var(--color-muted-soft)]",
          muted,
        )}
        title={term.replacementSuggestion ?? "대체 표현 없음"}
      >
        {term.replacementSuggestion ?? "—"}
      </td>
      <td className="px-3 py-3" onClick={(event) => event.stopPropagation()}>
        <Switch
          checked={term.enabled}
          label={`${term.term} 사용`}
          onChange={(enabled) =>
            onToggle({ ...term, enabled, updatedAt: new Date().toISOString() })
          }
        />
      </td>
      <td className="py-3 pr-4 sm:pr-6 lg:pr-8" onClick={(event) => event.stopPropagation()}>
        <button
          aria-label={`${term.term} 수정`}
          className="inline-grid size-8 place-items-center rounded-full text-[var(--color-muted)] hover:bg-[var(--color-surface-strong)] hover:text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]"
          onClick={() => onEdit(term)}
          type="button"
        >
          <Pencil aria-hidden="true" size={14} strokeWidth={1.8} />
        </button>
      </td>
    </tr>
  );
}

function TypeLabel({ type }: { type: PolicyTerm["type"] }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[var(--color-body)]">
      <span
        aria-hidden="true"
        className={cx(
          "size-2 rounded-[2px]",
          type === "forbidden"
            ? "bg-[var(--color-ink)]"
            : "border border-[var(--color-muted)]",
        )}
      />
      {getPolicyTermTypeLabel(type)}
    </span>
  );
}

function Switch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      aria-checked={checked}
      aria-label={label}
      className={cx(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-canvas)]",
        checked ? "bg-[var(--color-ink)]" : "bg-[var(--color-surface-strong)]",
      )}
      onClick={() => onChange(!checked)}
      role="switch"
      type="button"
    >
      <span
        aria-hidden="true"
        className={cx(
          "inline-block size-4 rounded-full bg-[var(--color-canvas)] shadow-sm transition-transform",
          checked ? "translate-x-[18px]" : "translate-x-0.5",
        )}
      />
    </button>
  );
}
