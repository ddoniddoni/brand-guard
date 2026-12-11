"use client";

import { FileClock, Plus, Printer, Search } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { HeaderStats, PageHeader } from "@/components/layout/PageHeader";
import { ReviewStatusBadge } from "@/components/review/ReviewStatusBadge";
import { SampleBadge } from "@/components/review/SampleBadge";
import { buttonClassName } from "@/components/ui/Button";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SeverityBar } from "@/components/ui/SeverityBar";
import { isSampleReview } from "@/features/demo/sample-data";
import {
  getContentTypeLabel,
  getReviewChannelLabel,
} from "@/features/policy/labels";
import { countDecisions } from "@/features/review/decisions";
import {
  countReviewHistory,
  filterReviewHistory,
  groupReviewHistoryByDate,
} from "@/features/review/history";
import type { ReviewHistoryStatusFilter } from "@/features/review/history";
import { getStoredReviewWorkspaces } from "@/features/review/local-review-store";
import type { ReviewWorkspace } from "@/features/review/types";
import { formatShortDateTime } from "@/lib/format";
import { cx } from "@/lib/utils";

const statusFilters: Array<{
  label: string;
  value: ReviewHistoryStatusFilter;
}> = [
  { label: "전체", value: "all" },
  { label: "진행 중", value: "in_progress" },
  { label: "분석 완료", value: "COMPLETED" },
  { label: "재시도 필요", value: "FAILED" },
  { label: "리포트 저장", value: "REVIEWED" },
];

export function ReviewHistoryClient() {
  const [hasLoaded, setHasLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<ReviewHistoryStatusFilter>("all");
  const [workspaces, setWorkspaces] = useState<ReviewWorkspace[]>([]);
  const deferredQuery = useDeferredValue(query);

  useEffect(() => {
    queueMicrotask(() => {
      setWorkspaces(getStoredReviewWorkspaces());
      setHasLoaded(true);
    });
  }, []);

  const counts = useMemo(() => countReviewHistory(workspaces), [workspaces]);
  const undecidedTotal = useMemo(
    () =>
      workspaces.reduce(
        (sum, workspace) =>
          sum + countDecisions(workspace.findings, workspace.decisions).undecided,
        0,
      ),
    [workspaces],
  );
  const groups = useMemo(
    () =>
      groupReviewHistoryByDate(
        filterReviewHistory({ query: deferredQuery, statusFilter, workspaces }),
      ),
    [deferredQuery, statusFilter, workspaces],
  );
  const visibleCount = groups.reduce((sum, group) => sum + group.workspaces.length, 0);
  const isSearchPending = query !== deferredQuery;

  return (
    <>
      <PageHeader
        action={
          <Link className={buttonClassName({ variant: "primary" })} href="/reviews/new">
            <Plus aria-hidden="true" size={16} strokeWidth={1.8} />
            새 검수
          </Link>
        }
        description="검수 진행 상태와 판정 결과, 저장된 리포트와 담당자 메모를 다시 확인합니다."
        meta={
          hasLoaded ? (
            <HeaderStats
              items={[
                { label: "전체 검수", value: counts.all },
                { label: "리포트 저장", value: counts.REVIEWED },
                { label: "미판정 후보", value: undecidedTotal },
              ]}
            />
          ) : null
        }
        title="검수 기록"
      />

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-b border-[var(--color-hairline)] px-4 py-3.5 sm:px-6 lg:px-8">
        <label className="relative w-full sm:w-72">
          <span className="sr-only">검수 기록 검색</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)]"
            size={15}
            strokeWidth={1.8}
          />
          <input
            className="app-input h-9 w-full pl-9 pr-3 text-sm"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="제목, 브랜드, 담당자, 메모 검색"
            type="search"
            value={query}
          />
        </label>
        <div className="-mx-4 max-w-[100vw] overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <SegmentedControl
            label="검수 상태 필터"
            onChange={setStatusFilter}
            options={statusFilters.map((option) => ({
              ...option,
              count: hasLoaded ? counts[option.value] : undefined,
            }))}
            value={statusFilter}
          />
        </div>
        <p aria-live="polite" className="ml-auto text-xs text-[var(--color-muted)]">
          {isSearchPending ? "검색 중…" : `${visibleCount}개의 검수 기록`}
        </p>
      </div>

      {!hasLoaded ? (
        <HistoryLoadingState />
      ) : visibleCount > 0 ? (
        <div className={cx("pb-10", isSearchPending && "opacity-70")}>
          {groups.map((group) => (
            <section aria-label={group.label} key={group.label}>
              <h2 className="sticky top-0 z-10 border-b border-[var(--color-hairline-soft)] bg-[var(--color-canvas)] px-4 pb-2 pt-5 text-xs font-medium text-[var(--color-muted)] sm:px-6 lg:top-[var(--app-header-h)] lg:px-8">
                {group.label}
                <span className="ml-1.5 tabular-nums text-[var(--color-muted-soft)]">
                  {group.workspaces.length}
                </span>
              </h2>
              <ul>
                {group.workspaces.map((workspace) => (
                  <HistoryRow key={workspace.reviewJob.id} workspace={workspace} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <HistoryEmptyState hasStoredRecords={workspaces.length > 0} />
      )}
    </>
  );
}

function HistoryRow({ workspace }: { workspace: ReviewWorkspace }) {
  const { reviewJob } = workspace;
  const total = workspace.findings.length;
  const decisions = countDecisions(workspace.findings, workspace.decisions);
  const decided = total - decisions.undecided;
  const revisionCount = workspace.revision
    ? Object.keys(workspace.revision.replacements).length
    : 0;
  const isAnalyzed = reviewJob.status === "COMPLETED" || reviewJob.status === "REVIEWED";
  const href = `/reviews/${reviewJob.id}`;

  return (
    <li className="history-row group relative grid gap-x-8 gap-y-3 border-b border-[var(--color-hairline-soft)] px-4 py-4 transition-colors hover:bg-[var(--color-surface-soft)] sm:px-6 md:grid-cols-[minmax(0,1fr)_220px_264px] md:items-center lg:px-8">
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            className="truncate text-[15px] font-semibold after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-sm focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-[var(--color-info-border)]"
            href={href}
          >
            {reviewJob.title}
          </Link>
          {isSampleReview(reviewJob.id) ? <SampleBadge /> : null}
        </div>
        <p className="mt-1 truncate text-xs text-[var(--color-muted)]">
          {reviewJob.brandName} · {getContentTypeLabel(reviewJob.contentType)} ·{" "}
          {getReviewChannelLabel(reviewJob.channel)} · 담당자 {reviewJob.reviewerName}
        </p>
        {workspace.report?.reviewerMemo ? (
          <p className="mt-2 line-clamp-1 max-w-3xl text-sm text-[var(--color-body)]">
            {workspace.report.reviewerMemo}
          </p>
        ) : null}
      </div>

      <div className="min-w-0">
        {isAnalyzed ? (
          <>
            <div className="flex items-baseline justify-between gap-3 text-xs">
              <span className="font-medium text-[var(--color-ink)]">검토 후보 {total}개</span>
              <span className="tabular-nums text-[var(--color-muted)]">
                {total > 0 ? `판정 ${decided}/${total}` : "후보 없음"}
                {revisionCount > 0 ? ` · 수정 ${revisionCount}` : ""}
              </span>
            </div>
            <SeverityBar className="mt-2" counts={workspace.severityCounts} />
          </>
        ) : (
          <p className="text-xs text-[var(--color-muted)]">
            {reviewJob.status === "FAILED" ? "OCR 재시도가 필요합니다." : "분석 중입니다."}
          </p>
        )}
      </div>

      <div className="flex items-center gap-3 md:grid md:grid-cols-[minmax(0,1fr)_92px_32px] md:justify-items-end">
        <ReviewStatusBadge status={reviewJob.status} />
        <time
          className="w-[92px] text-xs tabular-nums text-[var(--color-muted)] md:text-right"
          dateTime={reviewJob.updatedAt}
        >
          {formatShortDateTime(reviewJob.updatedAt)}
        </time>
        <span className="relative z-10 ml-auto inline-flex w-8 justify-end md:ml-0">
          {workspace.report ? (
            <Link
              aria-label="인쇄용 리포트 보기"
              className="inline-grid size-8 place-items-center rounded-full text-[var(--color-muted)] hover:bg-[var(--color-surface-strong)] hover:text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]"
              href={`${href}/report`}
              title="인쇄용 리포트 보기 · PDF 저장"
            >
              <Printer aria-hidden="true" size={15} strokeWidth={1.8} />
            </Link>
          ) : null}
        </span>
      </div>
    </li>
  );
}

function HistoryLoadingState() {
  return (
    <div aria-label="검수 기록을 불러오고 있습니다" role="status">
      {[0, 1, 2].map((index) => (
        <div
          className="grid gap-3 border-b border-[var(--color-hairline-soft)] px-4 py-5 sm:px-6 md:grid-cols-[minmax(0,1fr)_220px_264px] md:items-center lg:px-8"
          key={index}
        >
          <div className="grid gap-2">
            <span className="h-4 w-2/5 animate-pulse rounded bg-[var(--color-surface-strong)]" />
            <span className="h-3 w-3/5 animate-pulse rounded bg-[var(--color-surface-soft)]" />
          </div>
          <span className="h-3 animate-pulse rounded bg-[var(--color-surface-soft)]" />
          <span className="h-6 animate-pulse rounded-full bg-[var(--color-surface-soft)]" />
        </div>
      ))}
    </div>
  );
}

function HistoryEmptyState({
  hasStoredRecords,
}: {
  hasStoredRecords: boolean;
}) {
  return (
    <section className="grid justify-items-center px-6 py-20 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-[var(--color-surface-soft)] text-[var(--color-muted)]">
        <FileClock aria-hidden="true" size={20} strokeWidth={1.8} />
      </span>
      <h2 className="mt-4 text-base font-semibold">
        {hasStoredRecords
          ? "조건에 맞는 검수 기록이 없습니다"
          : "저장된 검수 기록이 없습니다"}
      </h2>
      <p className="mt-1.5 max-w-sm text-sm leading-6 text-[var(--color-muted)]">
        {hasStoredRecords
          ? "검색어나 상태 필터를 바꿔 다시 확인해 주세요."
          : "콘텐츠 검수를 실행하면 상태와 리포트를 이곳에서 다시 확인할 수 있습니다."}
      </p>
      {!hasStoredRecords ? (
        <Link
          className={buttonClassName({ className: "mt-6", variant: "primary" })}
          href="/reviews/new"
        >
          콘텐츠 검수 시작
        </Link>
      ) : null}
    </section>
  );
}
