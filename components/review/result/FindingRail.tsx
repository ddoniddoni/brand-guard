"use client";

import { FindingCard } from "@/components/review/result/FindingCard";
import { getSeverityLabel } from "@/features/policy/labels";
import type { PolicyFinding, Severity } from "@/features/policy/types";
import type {
  SeverityFilter,
  SourceFilter,
} from "@/features/review/result-state";
import {
  getSeverityColor,
  severityOrder,
} from "@/features/review/result-view";
import type {
  AppliedReplacement,
  DecisionCounts,
  FindingDecision,
  FindingDecisionValue,
  OcrResult,
} from "@/features/review/types";
import { cx } from "@/lib/utils";

export function FindingRail({
  applicableFindingIds,
  decisionCounts,
  decisions,
  findings,
  ocrResults,
  onApplyReplacement,
  onDecide,
  onSelect,
  onSeverityFilterChange,
  onSourceFilterChange,
  onToggleUndecidedOnly,
  replacements,
  selectedFindingId,
  severityCounts,
  severityFilter,
  showUndecidedOnly,
  sourceCounts,
  sourceFilter,
  totalCount,
}: {
  applicableFindingIds: Set<string>;
  decisionCounts: DecisionCounts;
  decisions: Record<string, FindingDecision> | undefined;
  findings: PolicyFinding[];
  ocrResults: OcrResult[];
  onApplyReplacement: (finding: PolicyFinding, text: string | null) => void;
  onDecide: (finding: PolicyFinding, decision: FindingDecisionValue | null) => void;
  onSelect: (finding: PolicyFinding) => void;
  onSeverityFilterChange: (value: SeverityFilter) => void;
  onSourceFilterChange: (value: SourceFilter) => void;
  onToggleUndecidedOnly: () => void;
  replacements: Record<string, AppliedReplacement> | undefined;
  selectedFindingId: string;
  severityCounts: Record<Severity, number>;
  severityFilter: SeverityFilter;
  showUndecidedOnly: boolean;
  sourceCounts: Record<"pasted_text" | "image_ocr", number>;
  sourceFilter: SourceFilter;
  totalCount: number;
}) {
  const decidedCount = totalCount - decisionCounts.undecided;

  return (
    <section
      aria-labelledby="finding-rail-title"
      className="flex min-h-0 flex-1 flex-col"
    >
      <header className="grid gap-3 border-b border-[var(--color-hairline)] px-5 pb-3.5 pt-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-base font-semibold" id="finding-rail-title">
            검토 후보{" "}
            <span className="tabular-nums text-[var(--color-muted)]">
              {totalCount}
            </span>
          </h2>
          <p className="text-xs tabular-nums text-[var(--color-muted)] lg:hidden">
            판정 {decidedCount}/{totalCount}
          </p>
        </div>

        {totalCount > 0 ? (
          <SeverityDistribution counts={severityCounts} total={totalCount} />
        ) : null}

        {totalCount > 0 ? (
          <div className="grid gap-2">
            <FilterRow label="출처">
              {(
                [
                  ["all", "전체", totalCount],
                  ["pasted_text", "원문", sourceCounts.pasted_text],
                  ["image_ocr", "이미지", sourceCounts.image_ocr],
                ] as const
              ).map(([value, label, count]) => (
                <FilterChip
                  count={count}
                  isActive={sourceFilter === value}
                  key={value}
                  label={label}
                  onClick={() => onSourceFilterChange(value)}
                />
              ))}
            </FilterRow>
            <FilterRow label="심각도">
              {severityOrder.map((severity) => (
                <FilterChip
                  count={severityCounts[severity]}
                  dotColor={getSeverityColor(severity)}
                  isActive={severityFilter === severity}
                  key={severity}
                  label={getSeverityLabel(severity)}
                  onClick={() =>
                    onSeverityFilterChange(
                      severityFilter === severity ? "all" : severity,
                    )
                  }
                />
              ))}
            </FilterRow>
            <label className="flex w-fit cursor-pointer items-center gap-2 text-xs text-[var(--color-body)]">
              <input
                checked={showUndecidedOnly}
                className="size-3.5 accent-[var(--color-primary)]"
                onChange={onToggleUndecidedOnly}
                type="checkbox"
              />
              미판정 후보만 보기
            </label>
          </div>
        ) : null}
      </header>

      <div
        className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto px-4 py-4"
        data-testid="finding-list"
      >
        {findings.length > 0 ? (
          findings.map((finding) => (
            <FindingCard
              appliedReplacement={replacements?.[finding.id]?.text}
              canApplyReplacement={applicableFindingIds.has(finding.id)}
              decision={decisions?.[finding.id]?.decision}
              finding={finding}
              isSelected={finding.id === selectedFindingId}
              key={finding.id}
              ocrResults={ocrResults}
              onApplyReplacement={onApplyReplacement}
              onDecide={onDecide}
              onSelect={onSelect}
            />
          ))
        ) : (
          <EmptyFindings hasAny={totalCount > 0} />
        )}
      </div>

      {findings.length > 0 ? (
        <p className="hidden border-t border-[var(--color-hairline)] px-5 py-2 text-[11px] text-[var(--color-muted)] lg:block">
          <Kbd>↑</Kbd> <Kbd>↓</Kbd> 이동 · <Kbd>1</Kbd> 수정 필요 ·{" "}
          <Kbd>2</Kbd> 오탐 · <Kbd>3</Kbd> 허용 · <Kbd>A</Kbd> 제안 적용
        </p>
      ) : null}
    </section>
  );
}

function SeverityDistribution({
  counts,
  total,
}: {
  counts: Record<Severity, number>;
  total: number;
}) {
  return (
    <div className="grid gap-2">
      <div
        aria-hidden="true"
        className="flex h-1.5 overflow-hidden rounded-full bg-[var(--color-surface-strong)]"
      >
        {severityOrder.map((severity) =>
          counts[severity] > 0 ? (
            <span
              key={severity}
              style={{
                background: getSeverityColor(severity),
                width: `${(counts[severity] / total) * 100}%`,
              }}
            />
          ) : null,
        )}
      </div>
      <p className="sr-only">
        {severityOrder
          .map((severity) => `${getSeverityLabel(severity)} ${counts[severity]}개`)
          .join(", ")}
      </p>
    </div>
  );
}

function FilterRow({
  children,
  label,
}: {
  children: React.ReactNode;
  label: string;
}) {
  return (
    <div
      aria-label={`${label} 필터`}
      className="flex items-center gap-2"
      role="group"
    >
      <span className="w-10 shrink-0 text-xs text-[var(--color-muted)]">
        {label}
      </span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function FilterChip({
  count,
  dotColor,
  isActive,
  label,
  onClick,
}: {
  count?: number;
  dotColor?: string;
  isActive: boolean;
  label: string;
  onClick: () => void;
}) {
  const isEmpty = count === 0;

  return (
    <button
      aria-pressed={isActive}
      className={cx(
        "inline-flex min-h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]",
        isActive
          ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]"
          : "border-[var(--color-hairline)] hover:bg-[var(--color-surface-soft)]",
        isEmpty && !isActive ? "text-[var(--color-muted-soft)]" : null,
      )}
      onClick={onClick}
      type="button"
    >
      {dotColor ? (
        <span
          aria-hidden="true"
          className="size-1.5 rounded-full"
          style={{ background: dotColor }}
        />
      ) : null}
      {label}
      {typeof count === "number" ? (
        <span className="tabular-nums opacity-70">{count}</span>
      ) : null}
    </button>
  );
}

function EmptyFindings({ hasAny }: { hasAny: boolean }) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--color-hairline)] px-4 py-8 text-center">
      <p className="text-sm font-medium">
        {hasAny ? "조건에 맞는 검토 후보가 없습니다" : "정책과 일치한 표현이 없습니다"}
      </p>
      <p className="mt-1.5 text-xs leading-5 text-[var(--color-muted)]">
        {hasAny
          ? "필터를 바꾸면 다른 후보를 확인할 수 있습니다."
          : "등록된 정책 기준으로는 검토 후보가 없지만, 맥락에 따른 최종 확인은 담당자가 진행해야 합니다."}
      </p>
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex min-w-[18px] items-center justify-center rounded border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-1 font-mono text-[10px] leading-4">
      {children}
    </kbd>
  );
}
