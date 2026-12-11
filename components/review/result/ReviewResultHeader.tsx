import { ChevronLeft, Sparkles } from "lucide-react";
import Link from "next/link";
import { ReviewStatusBadge } from "@/components/review/ReviewStatusBadge";
import { SampleBadge } from "@/components/review/SampleBadge";
import { isSampleReview } from "@/features/demo/sample-data";
import {
  getContentTypeLabel,
  getReviewChannelLabel,
} from "@/features/policy/labels";
import type {
  DecisionCounts,
  ReviewJob,
  VisionConnectionState,
} from "@/features/review/types";
import { getVisionStatusLabel } from "@/features/vision-ai/labels";
import { formatDate } from "@/lib/format";

export function ReviewResultHeader({
  decisionCounts,
  reviewJob,
  totalCount,
  visionState,
}: {
  decisionCounts?: DecisionCounts;
  reviewJob: ReviewJob;
  totalCount: number;
  visionState: VisionConnectionState;
}) {
  const decidedCount = decisionCounts
    ? totalCount - decisionCounts.undecided
    : 0;
  const progress = totalCount > 0 ? decidedCount / totalCount : 0;
  const showProgress =
    decisionCounts &&
    totalCount > 0 &&
    (reviewJob.status === "COMPLETED" || reviewJob.status === "REVIEWED");

  return (
    <header className="z-20 border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] px-4 py-3 sm:px-6 lg:sticky lg:top-0 lg:flex lg:h-[var(--review-header-h)] lg:items-center lg:py-0">
      <div className="flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-3">
        <Link
          aria-label="검수 기록으로 돌아가기"
          className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-hairline)] hover:bg-[var(--color-surface-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]"
          href="/history"
        >
          <ChevronLeft aria-hidden="true" size={18} strokeWidth={1.8} />
        </Link>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-[var(--color-muted)]">
            콘텐츠 검수 리포트 · {reviewJob.brandName} ·{" "}
            {getContentTypeLabel(reviewJob.contentType)} ·{" "}
            {getReviewChannelLabel(reviewJob.channel)} ·{" "}
            {formatDate(reviewJob.createdAt)}
          </p>
          <div className="mt-0.5 flex min-w-0 items-center gap-2">
            <h1 className="truncate text-lg font-semibold leading-7 sm:text-xl">
              {reviewJob.title}
            </h1>
            {isSampleReview(reviewJob.id) ? <SampleBadge /> : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-4">
          {showProgress ? (
            <div className="hidden w-36 sm:block">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--color-muted)]">판정 진행</span>
                <span className="tabular-nums">
                  {decidedCount}/{totalCount}
                </span>
              </div>
              <div
                aria-label={`판정 진행 ${decidedCount}/${totalCount}`}
                aria-valuemax={totalCount}
                aria-valuemin={0}
                aria-valuenow={decidedCount}
                className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--color-surface-strong)]"
                role="progressbar"
              >
                <div
                  className="h-full rounded-full bg-[var(--color-ink)] transition-[width] duration-300"
                  style={{ width: `${progress * 100}%` }}
                />
              </div>
            </div>
          ) : null}
          <Link
            className="hidden min-h-7 items-center gap-1.5 rounded-full border border-[var(--color-hairline)] px-3 text-xs text-[var(--color-muted)] hover:text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)] lg:inline-flex"
            href="/settings/ai"
            title={getVisionHeaderHint(visionState)}
          >
            <Sparkles aria-hidden="true" size={13} strokeWidth={1.8} />
            {getVisionStatusLabel(visionState)}
          </Link>
          <ReviewStatusBadge status={reviewJob.status} />
        </div>
      </div>
    </header>
  );
}

function getVisionHeaderHint(state: VisionConnectionState) {
  if (state === "mock_mode") {
    return "Mock provider가 OCR 배치로 참고용 시각 검토 후보 예시를 만듭니다. 실제 이미지 분석 결과가 아닙니다.";
  }

  if (state === "configured") {
    return "서버에서 AI 이미지 분석을 실행합니다. 결과는 참고용이며 담당자 검토가 필요합니다.";
  }

  if (state === "connection_failed") {
    return "AI 이미지 분석 서버 설정을 확인해야 합니다. 텍스트와 OCR 검수는 그대로 동작합니다.";
  }

  return "텍스트와 OCR 기준으로 검수했습니다. API Key를 연결하면 시각 요소 분석을 추가할 수 있습니다.";
}
