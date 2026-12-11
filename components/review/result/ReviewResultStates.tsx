import { AlertTriangle, Loader2, RotateCcw } from "lucide-react";
import Link from "next/link";
import type { ReviewStatus } from "@/features/review/types";

export function ReviewResultLoading() {
  return (
    <div aria-busy="true" aria-label="검수 결과를 불러오는 중" className="grid">
      <div className="flex h-[var(--review-header-h)] items-center gap-4 border-b border-[var(--color-hairline)] px-6">
        <div className="size-9 animate-pulse rounded-full bg-[var(--color-surface-strong)]" />
        <div className="grid gap-2">
          <div className="h-3 w-56 animate-pulse rounded bg-[var(--color-surface-strong)]" />
          <div className="h-5 w-72 animate-pulse rounded bg-[var(--color-surface-strong)]" />
        </div>
      </div>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="grid content-start gap-4 px-10 py-10">
          {[92, 78, 85, 60].map((width) => (
            <div
              className="h-4 animate-pulse rounded bg-[var(--color-surface-strong)]"
              key={width}
              style={{ width: `${width}%` }}
            />
          ))}
        </div>
        <div className="grid content-start gap-3 border-l border-[var(--color-hairline)] p-5">
          {[0, 1, 2].map((item) => (
            <div
              className="h-24 animate-pulse rounded-xl bg-[var(--color-surface-soft)]"
              key={item}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function MissingReviewState({ storageError }: { storageError: string }) {
  return (
    <div className="mx-auto grid w-full max-w-xl px-5 py-20 text-center">
      <p className="text-xs text-[var(--color-muted)]">검수 결과</p>
      <h1 className="mt-2 text-2xl font-semibold">
        검수 리포트를 찾을 수 없습니다
      </h1>
      <p className="mt-3 text-sm leading-6 text-[var(--color-body)]">
        {storageError ||
          "브라우저 저장소에 해당 검수 결과가 없습니다. 새 콘텐츠 검수를 다시 시작해 주세요."}
      </p>
      <div className="mt-6 flex justify-center gap-2">
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--color-primary)] px-5 text-sm font-medium text-[var(--color-on-primary)]"
          href="/reviews/new"
        >
          콘텐츠 검수 시작
        </Link>
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--color-hairline)] px-5 text-sm font-medium hover:bg-[var(--color-surface-soft)]"
          href="/history"
        >
          검수 기록 보기
        </Link>
      </div>
    </div>
  );
}

export function ReviewStatusPanel({
  failureMessage,
  isRetrying,
  onRetry,
  progressLabel,
  status,
  storageError,
}: {
  failureMessage?: string;
  isRetrying: boolean;
  onRetry: () => void;
  progressLabel: string;
  status: ReviewStatus;
  storageError: string;
}) {
  const isAnalyzing = status === "ANALYZING" || isRetrying;

  return (
    <section className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-6">
      <div className="flex items-start gap-4 rounded-2xl border border-[var(--color-hairline)] p-6 sm:p-8">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-risk-high-bg)] text-[var(--color-risk-high-text)]">
          {isAnalyzing ? (
            <Loader2
              aria-hidden="true"
              className="animate-spin"
              size={20}
              strokeWidth={1.8}
            />
          ) : (
            <AlertTriangle aria-hidden="true" size={20} strokeWidth={1.8} />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-[var(--color-muted)]">
            {isAnalyzing ? "콘텐츠 재분석" : "검수 처리 실패"}
          </p>
          <h2 className="mt-2 text-2xl font-semibold">
            {isAnalyzing
              ? "이미지 OCR 검수를 다시 진행하고 있습니다"
              : "이미지 OCR을 완료하지 못했습니다"}
          </h2>
          <p
            aria-live="polite"
            className="mt-3 text-sm leading-6 text-[var(--color-body)]"
          >
            {isAnalyzing
              ? progressLabel || "저장된 이미지를 불러와 OCR을 다시 실행합니다."
              : failureMessage ||
                "업로드한 이미지의 문구를 추출하지 못했습니다. 이미지를 확인한 뒤 다시 시도해 주세요."}
          </p>

          {!isAnalyzing ? (
            <button
              className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--color-primary)] px-5 text-sm font-medium text-[var(--color-on-primary)] hover:bg-[var(--color-primary-active)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]"
              onClick={onRetry}
              type="button"
            >
              <RotateCcw aria-hidden="true" size={16} strokeWidth={1.8} />
              이미지 OCR 다시 시도
            </button>
          ) : null}

          {storageError ? (
            <p
              className="mt-4 text-sm text-[var(--color-risk-high-text)]"
              role="alert"
            >
              {storageError}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
