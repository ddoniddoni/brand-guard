"use client";

import { ArrowRight, Check } from "lucide-react";
import type { CSSProperties } from "react";
import { memo } from "react";
import { RegionCrop } from "@/components/review/result/RegionCrop";
import { SeverityBadge } from "@/components/ui/SeverityBadge";
import { getPolicyCategoryLabel } from "@/features/policy/labels";
import type { PolicyFinding } from "@/features/policy/types";
import {
  findingDecisionOptions,
  getDecisionLabel,
} from "@/features/review/decisions";
import {
  getFindingLocationLabel,
  getHighlightRange,
  getSeverityColor,
} from "@/features/review/result-view";
import type {
  FindingDecisionValue,
  OcrResult,
} from "@/features/review/types";
import { cx } from "@/lib/utils";

export const FindingCard = memo(function FindingCard({
  decision,
  finding,
  isSelected,
  ocrResults,
  onDecide,
  onSelect,
}: {
  decision?: FindingDecisionValue;
  finding: PolicyFinding;
  isSelected: boolean;
  ocrResults: OcrResult[];
  onDecide: (finding: PolicyFinding, decision: FindingDecisionValue | null) => void;
  onSelect: (finding: PolicyFinding) => void;
}) {
  const location = getFindingLocationLabel(finding, ocrResults);
  const ocrResult = ocrResults.find(
    (result) => result.imageId === finding.imageId,
  );
  const region = ocrResult?.regions.find(
    (item) => item.id === finding.regionId,
  );

  return (
    <article
      className={cx(
        "finding-card rounded-xl border bg-[var(--color-panel)] transition-[border-color,box-shadow]",
        isSelected
          ? "finding-card-selected border-[var(--color-ink)]"
          : "border-[var(--color-hairline)] hover:border-[var(--color-muted-soft)]",
      )}
      data-finding-card={finding.id}
      style={{ "--sev": getSeverityColor(finding.severity) } as CSSProperties}
    >
      <button
        aria-expanded={isSelected}
        className="grid w-full gap-2 rounded-xl px-4 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-info-border)]"
        onClick={() => onSelect(finding)}
        type="button"
      >
        <span className="flex items-center gap-2">
          <SeverityBadge severity={finding.severity} />
          <span className="min-w-0 flex-1 truncate text-xs text-[var(--color-muted)]">
            {location}
          </span>
          {decision ? <DecisionChip decision={decision} /> : null}
        </span>
        <span className="text-[15px] font-semibold leading-6">
          {finding.matchedTerm}
        </span>
        {!isSelected ? (
          <span className="line-clamp-1 text-xs leading-5 text-[var(--color-muted)]">
            {finding.originalText}
          </span>
        ) : null}
      </button>

      {isSelected ? (
        <div className="grid gap-3 px-4 pb-4">
          {finding.source === "image_ocr" && ocrResult?.imageUrl && region ? (
            <figure className="grid gap-1.5">
              <RegionCrop
                alt={`${location} 영역 확대`}
                imageUrl={ocrResult.imageUrl}
                region={region}
              />
              <figcaption className="text-xs text-[var(--color-muted)]">
                인식 신뢰도 {Math.round((finding.confidence ?? region.confidence) * 100)}%
                {(finding.confidence ?? region.confidence) < 0.7
                  ? " · 낮은 신뢰도, 원본 확인 필요"
                  : ""}
              </figcaption>
            </figure>
          ) : null}

          <blockquote className="border-l-2 border-[var(--color-hairline)] pl-3 text-sm leading-6 text-[var(--color-body)]">
            <ContextQuote finding={finding} />
          </blockquote>

          <p className="text-sm leading-6">
            <span className="mr-1.5 text-xs font-medium text-[var(--color-muted)]">
              {getPolicyCategoryLabel(finding.category)}
            </span>
            {finding.reason}
          </p>

          {finding.replacementSuggestion ? (
            <div className="rounded-lg bg-[var(--color-surface-soft)] px-3 py-2.5">
              <p className="text-xs font-medium text-[var(--color-muted)]">
                수정 제안
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-6">
                <span className="text-[var(--color-muted)] line-through decoration-[var(--color-muted-soft)]">
                  {finding.matchedTerm}
                </span>
                <ArrowRight
                  aria-label="에서"
                  className="shrink-0 text-[var(--color-muted)]"
                  size={14}
                  strokeWidth={1.8}
                />
                <span className="font-medium">
                  {finding.replacementSuggestion}
                </span>
              </p>
            </div>
          ) : null}

          <div className="grid gap-1.5">
            <p className="text-xs font-medium text-[var(--color-muted)]">
              담당자 판정
            </p>
            <div
              aria-label="담당자 판정"
              className="grid grid-cols-3 gap-1.5"
              role="group"
            >
              {findingDecisionOptions.map((option, index) => {
                const isActive = decision === option;

                return (
                  <button
                    aria-keyshortcuts={String(index + 1)}
                    aria-pressed={isActive}
                    className={cx(
                      "flex min-h-9 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]",
                      isActive
                        ? decisionActiveClass[option]
                        : "border-[var(--color-hairline)] hover:bg-[var(--color-surface-soft)]",
                    )}
                    key={option}
                    onClick={() => onDecide(finding, isActive ? null : option)}
                    type="button"
                  >
                    {isActive ? (
                      <Check aria-hidden="true" size={13} strokeWidth={2.2} />
                    ) : null}
                    {getDecisionLabel(option)}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-xs leading-5 text-[var(--color-muted)]">
            자동 확정 판정이 아닙니다. 실제 캠페인 맥락에 따라 담당자 검토가
            필요합니다.
          </p>
        </div>
      ) : null}
    </article>
  );
});

const decisionActiveClass: Record<FindingDecisionValue, string> = {
  accepted:
    "border-[var(--color-risk-low-text)] bg-[var(--color-risk-low-bg)] text-[var(--color-risk-low-text)]",
  false_positive:
    "border-[var(--color-ink)] bg-[var(--color-surface-strong)] text-[var(--color-ink)]",
  needs_revision:
    "border-[var(--color-risk-high-text)] bg-[var(--color-risk-high-bg)] text-[var(--color-risk-high-text)]",
};

export function DecisionChip({ decision }: { decision: FindingDecisionValue }) {
  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
        decisionActiveClass[decision],
      )}
    >
      <Check aria-hidden="true" size={11} strokeWidth={2.4} />
      {getDecisionLabel(decision)}
    </span>
  );
}

function ContextQuote({ finding }: { finding: PolicyFinding }) {
  const range = getHighlightRange(finding);
  const text = finding.originalText;

  if (!range) {
    return <>{text}</>;
  }

  return (
    <>
      {text.slice(0, range.start)}
      <mark className="finding-mark rounded-[3px] px-0.5 text-inherit">
        {text.slice(range.start, range.end)}
      </mark>
      {text.slice(range.end)}
    </>
  );
}
