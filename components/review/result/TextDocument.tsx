"use client";

import type { CSSProperties, KeyboardEvent } from "react";
import { Fragment, memo, useMemo } from "react";
import {
  getPolicyCategoryLabel,
  getSeverityLabel,
} from "@/features/policy/labels";
import type { PolicyFinding, TextSegment } from "@/features/policy/types";
import {
  getFindingSegmentId,
  getHighlightRange,
  getSeverityColor,
} from "@/features/review/result-view";
import type { FindingDecision } from "@/features/review/types";
import { cx } from "@/lib/utils";

type DocumentLine = {
  lineNumber: number;
  segments: TextSegment[];
};

type SegmentHighlight = {
  end: number;
  finding: PolicyFinding;
  start: number;
};

export const TextDocument = memo(function TextDocument({
  decisions,
  findings,
  onSelectFinding,
  segments,
  selectedFindingId,
}: {
  decisions: Record<string, FindingDecision> | undefined;
  findings: PolicyFinding[];
  onSelectFinding: (findingId: string) => void;
  segments: TextSegment[];
  selectedFindingId: string;
}) {
  const lines = useMemo(() => groupSegmentsByLine(segments), [segments]);
  const highlightsBySegment = useMemo(
    () => groupHighlightsBySegment(findings, segments),
    [findings, segments],
  );

  if (lines.length === 0) {
    return (
      <div className="px-6 py-16 text-center lg:px-12">
        <p className="text-sm font-medium">입력된 원문 텍스트가 없습니다</p>
        <p className="mt-2 text-sm text-[var(--color-muted)]">
          이 검수는 이미지 OCR 문구만으로 진행되었습니다.
        </p>
      </div>
    );
  }

  return (
    <article
      aria-label="검수 원문"
      className="px-4 py-6 sm:px-6 lg:px-10 lg:py-10"
    >
      <ol className="mx-auto grid max-w-3xl">
        {lines.map((line) => (
          <li
            className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3 sm:grid-cols-[2.5rem_minmax(0,1fr)] sm:gap-5"
            key={line.lineNumber}
          >
            <span
              aria-hidden="true"
              className="select-none pt-[7px] text-right font-mono text-xs tabular-nums text-[var(--color-muted-soft)]"
            >
              {line.lineNumber}
            </span>
            <p className="break-keep py-1 text-[15px] leading-8 text-[var(--color-body)] sm:text-base sm:leading-9">
              {line.segments.map((segment, index) => (
                <Fragment key={segment.id}>
                  {index > 0 ? " " : null}
                  <SegmentText
                    decisions={decisions}
                    highlights={highlightsBySegment.get(segment.id) ?? []}
                    onSelectFinding={onSelectFinding}
                    selectedFindingId={selectedFindingId}
                    text={segment.text}
                  />
                </Fragment>
              ))}
            </p>
          </li>
        ))}
      </ol>
    </article>
  );
});

function SegmentText({
  decisions,
  highlights,
  onSelectFinding,
  selectedFindingId,
  text,
}: {
  decisions: Record<string, FindingDecision> | undefined;
  highlights: SegmentHighlight[];
  onSelectFinding: (findingId: string) => void;
  selectedFindingId: string;
  text: string;
}) {
  if (highlights.length === 0) {
    return <>{text}</>;
  }

  const parts: React.ReactNode[] = [];
  let cursor = 0;

  highlights.forEach(({ end, finding, start }) => {
    if (start < cursor) {
      return;
    }

    if (start > cursor) {
      parts.push(text.slice(cursor, start));
    }

    parts.push(
      <FindingMark
        decision={decisions?.[finding.id]?.decision}
        finding={finding}
        isSelected={finding.id === selectedFindingId}
        key={finding.id}
        onSelect={onSelectFinding}
        text={text.slice(start, end)}
      />,
    );
    cursor = end;
  });

  if (cursor < text.length) {
    parts.push(text.slice(cursor));
  }

  return <>{parts}</>;
}

function FindingMark({
  decision,
  finding,
  isSelected,
  onSelect,
  text,
}: {
  decision?: FindingDecision["decision"];
  finding: PolicyFinding;
  isSelected: boolean;
  onSelect: (findingId: string) => void;
  text: string;
}) {
  const isSettled = decision === "false_positive" || decision === "accepted";

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(finding.id);
    }
  };

  return (
    <mark
      aria-label={`검토 후보 ${text}, ${getSeverityLabel(finding.severity)}, ${getPolicyCategoryLabel(finding.category)}`}
      aria-pressed={isSelected}
      className={cx(
        "finding-mark cursor-pointer rounded-[3px] px-0.5 text-inherit transition-[background-color,box-shadow] focus-visible:outline-none",
        isSettled ? "finding-mark-settled" : null,
        isSelected ? "finding-mark-selected" : null,
      )}
      data-finding-mark={finding.id}
      onClick={() => onSelect(finding.id)}
      onKeyDown={handleKeyDown}
      role="button"
      style={{ "--sev": getSeverityColor(finding.severity) } as CSSProperties}
      tabIndex={0}
    >
      {text}
    </mark>
  );
}

function groupSegmentsByLine(segments: TextSegment[]): DocumentLine[] {
  const lines = new Map<number, TextSegment[]>();

  segments.forEach((segment, index) => {
    const lineNumber = segment.lineNumber ?? index + 1;
    lines.set(lineNumber, [...(lines.get(lineNumber) ?? []), segment]);
  });

  return [...lines.entries()]
    .sort(([a], [b]) => a - b)
    .map(([lineNumber, lineSegments]) => ({
      lineNumber,
      segments: lineSegments,
    }));
}

function groupHighlightsBySegment(
  findings: PolicyFinding[],
  segments: TextSegment[],
) {
  const highlights = new Map<string, SegmentHighlight[]>();

  findings.forEach((finding) => {
    const segmentId = getFindingSegmentId(finding, segments);
    const range = getHighlightRange(finding);

    if (!segmentId || !range) {
      return;
    }

    highlights.set(segmentId, [
      ...(highlights.get(segmentId) ?? []),
      { ...range, finding },
    ]);
  });

  highlights.forEach((items) =>
    items.sort((a, b) => a.start - b.start || b.end - a.end),
  );

  return highlights;
}
