"use client";

import { ArrowRight, Check, PencilLine, Undo2 } from "lucide-react";
import type { CSSProperties, FormEvent } from "react";
import { memo, useState } from "react";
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
  getFindingRegionBox,
  getHighlightRange,
  getSeverityColor,
} from "@/features/review/result-view";
import type {
  FindingDecisionValue,
  OcrResult,
} from "@/features/review/types";
import { cx } from "@/lib/utils";

export const FindingCard = memo(function FindingCard({
  appliedReplacement,
  canApplyReplacement,
  decision,
  finding,
  isSelected,
  ocrResults,
  onApplyReplacement,
  onDecide,
  onSelect,
}: {
  appliedReplacement?: string;
  canApplyReplacement: boolean;
  decision?: FindingDecisionValue;
  finding: PolicyFinding;
  isSelected: boolean;
  ocrResults: OcrResult[];
  onApplyReplacement: (finding: PolicyFinding, text: string | null) => void;
  onDecide: (finding: PolicyFinding, decision: FindingDecisionValue | null) => void;
  onSelect: (finding: PolicyFinding) => void;
}) {
  const location = getFindingLocationLabel(finding, ocrResults);
  const ocrResult = ocrResults.find(
    (result) => result.imageId === finding.imageId,
  );
  const region = getFindingRegionBox(finding, ocrResults);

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
          {appliedReplacement !== undefined ? (
            <span className="shrink-0 rounded-full bg-[var(--color-surface-strong)] px-2 py-0.5 text-[11px] font-medium">
              수정 적용
            </span>
          ) : null}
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

          <SuggestionBox
            appliedText={appliedReplacement}
            canApply={canApplyReplacement}
            finding={finding}
            onApply={(text) => onApplyReplacement(finding, text)}
          />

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

export function ContextQuote({ finding }: { finding: PolicyFinding }) {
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

function SuggestionBox({
  appliedText,
  canApply,
  finding,
  onApply,
}: {
  appliedText?: string;
  canApply: boolean;
  finding: PolicyFinding;
  onApply: (text: string | null) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const suggestion = finding.replacementSuggestion;

  if (!suggestion && !canApply && appliedText === undefined) {
    return null;
  }

  const startEditing = () => {
    setDraft(suggestion ?? "");
    setIsEditing(true);
  };

  const submitDraft = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (draft.trim()) {
      onApply(draft.trim());
      setIsEditing(false);
    }
  };

  return (
    <div className="grid gap-2 rounded-lg bg-[var(--color-surface-soft)] px-3 py-2.5">
      <p className="text-xs font-medium text-[var(--color-muted)]">
        {appliedText !== undefined ? "적용한 수정" : "수정 제안"}
      </p>

      {isEditing ? (
        <form className="grid gap-2" onSubmit={submitDraft}>
          <input
            aria-label="대체 표현 직접 입력"
            autoFocus
            className="app-input min-h-9 px-2.5 text-sm"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setIsEditing(false);
              }
            }}
            value={draft}
          />
          <div className="flex gap-1.5">
            <button
              className="inline-flex min-h-8 items-center rounded-full bg-[var(--color-primary)] px-3 text-xs font-medium text-[var(--color-on-primary)] disabled:opacity-50"
              disabled={!draft.trim()}
              type="submit"
            >
              적용
            </button>
            <button
              className="inline-flex min-h-8 items-center rounded-full px-3 text-xs font-medium text-[var(--color-muted)] hover:text-[var(--color-ink)]"
              onClick={() => setIsEditing(false)}
              type="button"
            >
              취소
            </button>
          </div>
        </form>
      ) : (
        <>
          {appliedText !== undefined || suggestion ? (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-6">
              <span className="text-[var(--color-muted)] line-through decoration-[var(--color-muted-soft)]">
                {finding.matchedTerm}
              </span>
              <ArrowRight
                aria-label="에서"
                className="shrink-0 text-[var(--color-muted)]"
                size={14}
                strokeWidth={1.8}
              />
              <span className="font-medium">{appliedText ?? suggestion}</span>
            </p>
          ) : null}

          {appliedText !== undefined ? (
            <div className="flex gap-1.5">
              <button
                className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[var(--color-hairline)] bg-[var(--color-panel)] px-3 text-xs font-medium hover:bg-[var(--color-surface-strong)]"
                onClick={() => onApply(null)}
                type="button"
              >
                <Undo2 aria-hidden="true" size={13} strokeWidth={1.8} />
                적용 취소
              </button>
              <button
                className="inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                onClick={() => {
                  setDraft(appliedText);
                  setIsEditing(true);
                }}
                type="button"
              >
                <PencilLine aria-hidden="true" size={13} strokeWidth={1.8} />
                고쳐 쓰기
              </button>
            </div>
          ) : canApply ? (
            <div className="flex flex-wrap gap-1.5">
              {suggestion ? (
                <button
                  aria-keyshortcuts="A"
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[var(--color-primary)] px-3 text-xs font-medium text-[var(--color-on-primary)] hover:bg-[var(--color-primary-active)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)] focus-visible:ring-offset-2"
                  onClick={() => onApply(suggestion)}
                  type="button"
                >
                  <Check aria-hidden="true" size={13} strokeWidth={2} />
                  수정 제안 적용
                </button>
              ) : null}
              <button
                className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[var(--color-hairline)] bg-[var(--color-panel)] px-3 text-xs font-medium hover:bg-[var(--color-surface-strong)]"
                onClick={startEditing}
                type="button"
              >
                <PencilLine aria-hidden="true" size={13} strokeWidth={1.8} />
                직접 입력
              </button>
            </div>
          ) : finding.source === "image_ocr" ? (
            <p className="text-xs leading-5 text-[var(--color-muted)]">
              이미지 속 문구는 디자인 원본에서 수정한 뒤 다시 검수하세요.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
