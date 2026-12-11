import {
  sampleHistoryCopy,
  sampleReviewIdPrefix,
  troubleCareSquareOcr,
} from "@/features/demo/sample-data";
import { getDefaultPolicyTerms } from "@/features/policy/local-policy-store";
import type { PolicyTerm } from "@/features/policy/types";
import { analyzeContent } from "@/features/review/analysis";
import {
  applyFindingDecision,
  countDecisions,
} from "@/features/review/decisions";
import {
  applyReplacement,
  recheckRevision,
} from "@/features/review/revision";
import {
  initializeReviewWorkspace,
  transitionReviewWorkspace,
} from "@/features/review/state-machine";
import type {
  FindingDecisionValue,
  OcrResult,
  ReviewJob,
  ReviewWorkspace,
} from "@/features/review/types";

const DAY = 24 * 60 * 60 * 1000;

/**
 * Builds the sample review history shown on a first visit, so the history and
 * report screens are not empty before someone runs their own review. Each
 * record goes through the same analysis and state machine as a real review.
 */
export function createSampleReviewWorkspaces(now = Date.now()) {
  const policyTerms = getDefaultPolicyTerms();

  return [
    createTroubleCareReview(policyTerms, now - 2 * DAY),
    createLaunchBannerReview(policyTerms, now - 5 * DAY),
  ];
}

function createTroubleCareReview(policyTerms: PolicyTerm[], createdAt: number) {
  const id = `${sampleReviewIdPrefix}trouble-care`;
  const imageId = `${id}-image-1`;
  const ocrResult: OcrResult = {
    confidence: troubleCareSquareOcr.confidence,
    createdAt: new Date(createdAt).toISOString(),
    fileName: troubleCareSquareOcr.fileName,
    fullText: troubleCareSquareOcr.regions.map((region) => region.text).join("\n"),
    id: `${imageId}-ocr`,
    imageId,
    imageUrl: troubleCareSquareOcr.path,
    language: "kor+eng",
    regions: troubleCareSquareOcr.regions.map((region, index) => ({
      ...region,
      imageId,
      lineNumber: index + 1,
    })),
    reviewJobId: id,
    status: "succeeded",
  };
  let workspace = analyzeSample({
    createdAt,
    id,
    ocrResults: [ocrResult],
    originalText: sampleHistoryCopy.troubleCare.originalText,
    policyTerms,
    reviewJob: {
      brandName: "노스스타",
      channel: "instagram",
      contentType: "sns_caption",
      title: sampleHistoryCopy.troubleCare.title,
    },
  });

  // A finished review: every candidate decided, text fixes applied and
  // re-checked, memo written and the report saved.
  const customReplacements: Record<string, string> = {
    완치: "완화",
    "전원 증정": "선착순 100명 증정",
  };

  workspace.findings.forEach((finding) => {
    workspace = decide(workspace, finding.id, "needs_revision");

    const replacement = customReplacements[finding.matchedTerm];

    if (finding.source === "pasted_text" && replacement) {
      workspace = applyReplacement(workspace, finding.id, replacement);
    }
  });
  workspace = recheckRevision(workspace, policyTerms);
  workspace = saveSampleReport(workspace, sampleHistoryCopy.troubleCare.memo);

  return withEventTimes(workspace, createdAt);
}

function createLaunchBannerReview(policyTerms: PolicyTerm[], createdAt: number) {
  const workspace = analyzeSample({
    createdAt,
    id: `${sampleReviewIdPrefix}launch-banner`,
    ocrResults: [],
    originalText: sampleHistoryCopy.launchBanner.originalText,
    policyTerms,
    reviewJob: {
      brandName: "노스스타",
      channel: "web_banner",
      contentType: "ad_copy",
      title: sampleHistoryCopy.launchBanner.title,
    },
  });

  return withEventTimes(workspace, createdAt);
}

function analyzeSample({
  createdAt,
  id,
  ocrResults,
  originalText,
  policyTerms,
  reviewJob,
}: {
  createdAt: number;
  id: string;
  ocrResults: OcrResult[];
  originalText: string;
  policyTerms: PolicyTerm[];
  reviewJob: Pick<ReviewJob, "brandName" | "channel" | "contentType" | "title">;
}) {
  const timestamp = new Date(createdAt).toISOString();
  const draft = initializeReviewWorkspace({
    ...analyzeContent({ ocrResults, originalText, policyTerms, reviewJobId: id }),
    decisions: {},
    events: [],
    ocrResults,
    reviewJob: {
      ...reviewJob,
      createdAt: timestamp,
      dictionaryId: "dict-brandguard-default",
      id,
      imageUrls: ocrResults.map((result) => result.imageUrl),
      originalText,
      reviewerName: "김민서",
      status: "DRAFT",
      updatedAt: timestamp,
    },
    visionConnectionState: "not_configured",
  });
  const analyzing = transitionReviewWorkspace(
    draft,
    "ANALYZING",
    "콘텐츠 검수를 시작했습니다.",
  );

  return transitionReviewWorkspace(
    analyzing,
    "COMPLETED",
    ocrResults.length > 0
      ? "정책 사전 매칭과 이미지 OCR 검수를 완료했습니다."
      : "정책 사전 매칭을 완료했습니다.",
  );
}

function decide(
  workspace: ReviewWorkspace,
  findingId: string,
  decision: FindingDecisionValue,
): ReviewWorkspace {
  return {
    ...workspace,
    decisions: applyFindingDecision(workspace.decisions, findingId, decision),
  };
}

function saveSampleReport(workspace: ReviewWorkspace, memo: string) {
  const decisionCounts = countDecisions(workspace.findings, workspace.decisions);
  const revisionCount = Object.keys(workspace.revision?.replacements ?? {}).length;

  return transitionReviewWorkspace(
    {
      ...workspace,
      report: {
        createdAt: workspace.reviewJob.updatedAt,
        decisionCounts,
        id: `${workspace.reviewJob.id}-report`,
        ocrFindingCount: workspace.sourceCounts.image_ocr,
        pastedTextFindingCount: workspace.sourceCounts.pasted_text,
        reviewerMemo: memo,
        reviewJobId: workspace.reviewJob.id,
        revisionCount,
        summary: `총 ${workspace.findings.length}개의 검토 후보 중 수정 필요 ${decisionCounts.needs_revision}개입니다.`,
        totalFindingCount: workspace.findings.length,
        visionFindingCount: 0,
      },
    },
    "REVIEWED",
    "검수 메모와 리포트를 저장했습니다.",
  );
}

/** Spreads the status events over the review's day instead of "just now". */
function withEventTimes(workspace: ReviewWorkspace, createdAt: number) {
  const events = workspace.events.map((event, index) => ({
    ...event,
    createdAt: new Date(createdAt + index * 6 * 60 * 1000).toISOString(),
  }));
  const updatedAt = events[events.length - 1]?.createdAt ?? workspace.reviewJob.updatedAt;

  return {
    ...workspace,
    events,
    report: workspace.report
      ? { ...workspace.report, createdAt: updatedAt }
      : undefined,
    reviewJob: { ...workspace.reviewJob, updatedAt },
  };
}
