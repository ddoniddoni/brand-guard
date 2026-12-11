"use client";

import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  RefreshCw,
} from "lucide-react";
import { useState } from "react";
import { SeverityBadge } from "@/components/ui/SeverityBadge";
import type { PolicyFinding } from "@/features/policy/types";
import type { RevisionLine } from "@/features/review/revision";
import type { RevisionRecheck } from "@/features/review/types";
import { cx } from "@/lib/utils";

type ViewMode = "diff" | "clean";

export function RevisionView({
  appliedCount,
  lines,
  onRecheck,
  onSelectFinding,
  recheck,
  revisedText,
  selectedFindingId,
}: {
  appliedCount: number;
  lines: RevisionLine[];
  onRecheck: () => void;
  onSelectFinding: (findingId: string) => void;
  recheck?: RevisionRecheck;
  revisedText: string;
  selectedFindingId: string;
}) {
  const [mode, setMode] = useState<ViewMode>("diff");
  const [copied, setCopied] = useState(false);

  if (appliedCount === 0) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <p className="text-sm font-medium">아직 적용한 수정 제안이 없습니다</p>
        <p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">
          원문 후보 카드에서 &lsquo;수정 제안 적용&rsquo;을 누르거나 표현을 직접
          입력하면, 이곳에 수정본과 변경 내역이 만들어집니다.
        </p>
      </div>
    );
  }

  const isRecheckStale = Boolean(recheck && recheck.text !== revisedText);

  const copyRevision = async () => {
    try {
      await navigator.clipboard.writeText(revisedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="grid gap-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-3">
        <div
          aria-label="수정본 보기 방식"
          className="flex rounded-full border border-[var(--color-hairline)] p-0.5"
          role="group"
        >
          {(
            [
              ["diff", "변경 비교"],
              ["clean", "수정본"],
            ] as const
          ).map(([value, label]) => (
            <button
              aria-pressed={mode === value}
              className={cx(
                "min-h-8 rounded-full px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]",
                mode === value
                  ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                  : "text-[var(--color-muted)] hover:text-[var(--color-ink)]",
              )}
              key={value}
              onClick={() => setMode(value)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--color-muted)]">
            수정 {appliedCount}건 적용
          </span>
          <button
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--color-hairline)] px-3.5 text-xs font-medium hover:bg-[var(--color-surface-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]"
            onClick={copyRevision}
            type="button"
          >
            {copied ? (
              <Check aria-hidden="true" size={14} strokeWidth={2} />
            ) : (
              <Copy aria-hidden="true" size={14} strokeWidth={1.8} />
            )}
            {copied ? "복사됨" : "수정본 복사"}
          </button>
          <button
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--color-primary)] px-3.5 text-xs font-medium text-[var(--color-on-primary)] hover:bg-[var(--color-primary-active)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)] focus-visible:ring-offset-2"
            onClick={onRecheck}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={14} strokeWidth={1.8} />
            수정본 다시 검사
          </button>
        </div>
      </div>

      <article
        aria-label={mode === "diff" ? "수정 전후 비교" : "수정본"}
        className="mx-auto w-full max-w-3xl"
      >
        <ol className="grid">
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
              <p className="min-h-9 whitespace-pre-wrap break-keep py-1 text-[15px] leading-8 text-[var(--color-body)] sm:text-base sm:leading-9">
                {line.chunks.map((chunk, index) =>
                  chunk.kind === "same" ? (
                    <span key={index}>{chunk.text}</span>
                  ) : mode === "diff" ? (
                    <span
                      aria-label={`수정 내역: ${chunk.original}에서 ${chunk.replacement}로 변경`}
                      aria-pressed={chunk.findingId === selectedFindingId}
                      className={cx(
                        "cursor-pointer rounded-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]",
                        chunk.findingId === selectedFindingId
                          ? "ring-2 ring-[var(--color-ink)] ring-offset-1"
                          : null,
                      )}
                      data-finding-mark={chunk.findingId}
                      key={index}
                      onClick={() => onSelectFinding(chunk.findingId)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          onSelectFinding(chunk.findingId);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                    >
                      <del className="revision-del">{chunk.original}</del>
                      <ins className="revision-ins">{chunk.replacement}</ins>
                    </span>
                  ) : (
                    <span key={index}>{chunk.replacement}</span>
                  ),
                )}
              </p>
            </li>
          ))}
        </ol>
      </article>

      <RecheckResult isStale={isRecheckStale} recheck={recheck} />
    </div>
  );
}

function RecheckResult({
  isStale,
  recheck,
}: {
  isStale: boolean;
  recheck?: RevisionRecheck;
}) {
  if (!recheck) {
    return (
      <p className="mx-auto w-full max-w-3xl rounded-lg border border-dashed border-[var(--color-hairline)] px-4 py-3 text-sm text-[var(--color-muted)]">
        수정본을 다시 검사하면 대체 표현이 다른 정책에 걸리지 않는지 확인할 수
        있습니다.
      </p>
    );
  }

  if (isStale) {
    return (
      <p
        className="mx-auto flex w-full max-w-3xl items-center gap-2 rounded-lg border border-[var(--color-risk-medium-text)] bg-[var(--color-risk-medium-bg)] px-4 py-3 text-sm text-[var(--color-risk-medium-text)]"
        role="status"
      >
        <AlertTriangle aria-hidden="true" size={16} strokeWidth={1.8} />
        마지막 검사 이후 수정본이 바뀌었습니다. 다시 검사해 주세요.
      </p>
    );
  }

  if (recheck.findings.length === 0) {
    return (
      <section
        aria-label="수정본 재검사 결과"
        className="mx-auto w-full max-w-3xl rounded-lg border border-[var(--color-risk-low-text)] bg-[var(--color-risk-low-bg)] px-4 py-3 text-[var(--color-risk-low-text)]"
        role="status"
      >
        <p className="flex items-center gap-2 text-sm font-medium">
          <CheckCircle2 aria-hidden="true" size={16} strokeWidth={1.8} />
          수정본에서 등록된 정책과 일치한 표현이 없습니다
        </p>
        <p className="mt-1 text-xs leading-5 opacity-85">
          정책 사전 기준의 결과입니다. 공개 전 최종 문맥 확인은 담당자가
          진행해야 합니다.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="수정본 재검사 결과"
      className="mx-auto grid w-full max-w-3xl gap-2"
      role="status"
    >
      <p className="text-sm font-medium">
        수정본에 검토 후보 {recheck.findings.length}개가 남아 있습니다
      </p>
      <ul className="divide-y divide-[var(--color-hairline)] overflow-hidden rounded-lg border border-[var(--color-hairline)]">
        {recheck.findings.map((finding) => (
          <RecheckItem finding={finding} key={finding.id} />
        ))}
      </ul>
    </section>
  );
}

function RecheckItem({ finding }: { finding: PolicyFinding }) {
  return (
    <li className="flex items-center gap-3 px-3 py-2.5 text-sm">
      <SeverityBadge severity={finding.severity} />
      <span className="font-medium">{finding.matchedTerm}</span>
      <span className="ml-auto text-xs text-[var(--color-muted)]">
        수정본 {finding.lineNumber}번째 줄
      </span>
    </li>
  );
}
