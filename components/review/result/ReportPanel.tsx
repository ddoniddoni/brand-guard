"use client";

import { Download, Loader2, Printer, Save, Sparkles } from "lucide-react";
import Link from "next/link";
import type {
  DecisionCounts,
  VisionConnectionState,
} from "@/features/review/types";
import { getVisionStatusLabel } from "@/features/vision-ai/labels";

export function ReportPanel({
  decisionCounts,
  isSaving,
  memo,
  onExport,
  onMemoChange,
  onSave,
  reviewId,
  savedAt,
  savedNotice,
  storageError,
  visionState,
}: {
  decisionCounts: DecisionCounts;
  isSaving: boolean;
  memo: string;
  onExport: () => void;
  onMemoChange: (value: string) => void;
  onSave: () => void;
  reviewId: string;
  savedAt?: string;
  savedNotice: boolean;
  storageError: string;
  visionState: VisionConnectionState;
}) {
  return (
    <section
      aria-label="검수 리포트"
      className="grid gap-2.5 border-t border-[var(--color-hairline)] bg-[var(--color-canvas)] px-5 py-3.5"
    >
      <label className="grid gap-1.5">
        <span className="flex items-center justify-between text-xs font-medium text-[var(--color-muted)]">
          검수 메모
          {decisionCounts.undecided > 0 ? (
            <span className="font-normal text-[var(--color-risk-medium-text)]">
              미판정 {decisionCounts.undecided}건
            </span>
          ) : null}
        </span>
        <textarea
          className="app-input min-h-[60px] w-full resize-y px-3 py-2 text-sm leading-6"
          onChange={(event) => onMemoChange(event.target.value)}
          placeholder="담당자 확인 내용과 수정 여부를 남기세요."
          rows={2}
          value={memo}
        />
      </label>

      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2">
        <button
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--color-primary)] px-4 text-sm font-medium text-[var(--color-on-primary)] hover:bg-[var(--color-primary-active)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)] focus-visible:ring-offset-2 disabled:opacity-60"
          disabled={isSaving}
          onClick={onSave}
          type="button"
        >
          {isSaving ? (
            <Loader2 aria-hidden="true" className="animate-spin" size={16} />
          ) : (
            <Save aria-hidden="true" size={16} strokeWidth={1.8} />
          )}
          검수 리포트 저장
        </button>
        <Link
          aria-label="리포트 인쇄 보기"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--color-hairline)] px-3.5 text-sm font-medium hover:bg-[var(--color-surface-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]"
          href={`/reviews/${reviewId}/report`}
          title="인쇄용 리포트 보기 · PDF 저장"
        >
          <Printer aria-hidden="true" size={16} strokeWidth={1.8} />
        </Link>
        <button
          aria-label="리포트 내보내기"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--color-hairline)] px-3.5 text-sm font-medium hover:bg-[var(--color-surface-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)] disabled:cursor-not-allowed disabled:opacity-45"
          disabled={!savedAt}
          onClick={onExport}
          title={savedAt ? "Markdown 리포트 내보내기" : "리포트를 먼저 저장하세요"}
          type="button"
        >
          <Download aria-hidden="true" size={16} strokeWidth={1.8} />
        </button>
      </div>

      <div aria-live="polite" className="text-xs empty:hidden">
        {storageError ? (
          <p className="text-[var(--color-risk-high-text)]" role="alert">
            {storageError}
          </p>
        ) : savedNotice ? (
          <p className="text-[var(--color-semantic-success)]">
            검수 리포트가 저장되었습니다.
          </p>
        ) : null}
      </div>

      <Link
        className="flex items-center gap-2 text-xs text-[var(--color-muted)] hover:text-[var(--color-ink)] lg:hidden"
        href="/settings/ai"
      >
        <Sparkles aria-hidden="true" size={13} strokeWidth={1.8} />
        {getVisionStatusLabel(visionState)} ·{" "}
        {visionState === "mock_mode" || visionState === "configured"
          ? "시각 검토 후보는 이미지 OCR 탭에서 참고용으로 확인합니다"
          : "텍스트와 OCR 기준으로 검수했습니다"}
      </Link>
    </section>
  );
}
