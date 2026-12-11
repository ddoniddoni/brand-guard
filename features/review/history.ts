import type {
  ReviewStatus,
  ReviewWorkspace,
} from "@/features/review/types";

export type ReviewHistoryStatusFilter =
  | "all"
  | "in_progress"
  | Extract<ReviewStatus, "COMPLETED" | "FAILED" | "REVIEWED">;

export type ReviewHistoryCounts = Record<ReviewHistoryStatusFilter, number>;

export function countReviewHistory(
  workspaces: ReviewWorkspace[],
): ReviewHistoryCounts {
  const counts: ReviewHistoryCounts = {
    COMPLETED: 0,
    FAILED: 0,
    REVIEWED: 0,
    all: workspaces.length,
    in_progress: 0,
  };

  workspaces.forEach((workspace) => {
    const status = workspace.reviewJob.status;

    if (status === "DRAFT" || status === "ANALYZING") {
      counts.in_progress += 1;
    } else {
      counts[status] += 1;
    }
  });

  return counts;
}

export type ReviewHistoryGroup = {
  label: string;
  workspaces: ReviewWorkspace[];
};

/** Groups records (newest first) under relative date headings. */
export function groupReviewHistoryByDate(
  workspaces: ReviewWorkspace[],
  now = new Date(),
): ReviewHistoryGroup[] {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = 24 * 60 * 60 * 1000;
  const groups = new Map<string, ReviewWorkspace[]>();

  [...workspaces]
    .sort((a, b) => b.reviewJob.updatedAt.localeCompare(a.reviewJob.updatedAt))
    .forEach((workspace) => {
      const time = new Date(workspace.reviewJob.updatedAt).getTime();
      const label =
        time >= startOfToday
          ? "오늘"
          : time >= startOfToday - day
            ? "어제"
            : time >= startOfToday - 6 * day
              ? "최근 7일"
              : monthFormatter.format(time);

      groups.set(label, [...(groups.get(label) ?? []), workspace]);
    });

  return [...groups].map(([label, items]) => ({ label, workspaces: items }));
}

const monthFormatter = new Intl.DateTimeFormat("ko-KR", {
  month: "long",
  year: "numeric",
});

export function filterReviewHistory({
  query,
  statusFilter,
  workspaces,
}: {
  query: string;
  statusFilter: ReviewHistoryStatusFilter;
  workspaces: ReviewWorkspace[];
}) {
  const normalizedQuery = query.trim().toLocaleLowerCase("ko-KR");

  return workspaces.filter((workspace) => {
    const statusMatched = matchesStatusFilter(
      workspace.reviewJob.status,
      statusFilter,
    );

    if (!statusMatched) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const searchableText = [
      workspace.reviewJob.title,
      workspace.reviewJob.brandName,
      workspace.reviewJob.reviewerName,
      workspace.reviewJob.originalText,
      workspace.report?.reviewerMemo,
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase("ko-KR");

    return searchableText.includes(normalizedQuery);
  });
}

function matchesStatusFilter(
  status: ReviewStatus,
  filter: ReviewHistoryStatusFilter,
) {
  if (filter === "all") {
    return true;
  }

  if (filter === "in_progress") {
    return status === "DRAFT" || status === "ANALYZING";
  }

  return status === filter;
}
