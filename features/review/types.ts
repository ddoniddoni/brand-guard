import type { VisionAnalysisRecord } from "@/features/vision-ai/types";
import type {
  FindingSource,
  PolicyFinding,
  Severity,
  TextSegment,
} from "@/features/policy/types";

export type ReviewStatus =
  | "DRAFT"
  | "ANALYZING"
  | "COMPLETED"
  | "FAILED"
  | "REVIEWED";

export type ReviewStatusEventType =
  | "created"
  | "analysis_started"
  | "analysis_completed"
  | "analysis_failed"
  | "retry_started"
  | "report_saved";

export type ReviewStatusEvent = {
  createdAt: string;
  fromStatus?: ReviewStatus;
  id: string;
  message?: string;
  toStatus: ReviewStatus;
  type: ReviewStatusEventType;
};

export type ContentType =
  | "video_script"
  | "ad_copy"
  | "sns_caption"
  | "web_banner"
  | "image_only"
  | "mixed";

export type Channel =
  | "instagram"
  | "youtube"
  | "tiktok"
  | "web_banner"
  | "push"
  | "offline"
  | "homepage"
  | "newsletter";

export type OcrTextRegion = {
  confidence: number;
  /** Set when a reviewer corrected the recognized text; holds the OCR output. */
  correctedFrom?: string;
  height: number;
  id: string;
  imageId: string;
  lineNumber?: number;
  text: string;
  width: number;
  x: number;
  y: number;
};

export type OcrResult = {
  confidence: number;
  createdAt: string;
  errorMessage?: string;
  fileName?: string;
  fullText: string;
  id: string;
  imageId: string;
  imageUrl: string;
  language: string;
  regions: OcrTextRegion[];
  reviewJobId: string;
  status: "not_requested" | "succeeded" | "empty" | "failed";
};

export type ReviewJob = {
  brandName: string;
  channel: Channel;
  contentType: ContentType;
  createdAt: string;
  dictionaryId: string;
  id: string;
  imageUrls: string[];
  originalText?: string;
  reviewerName: string;
  status: ReviewStatus;
  title: string;
  updatedAt: string;
};

export type FindingDecisionValue =
  | "needs_revision"
  | "false_positive"
  | "accepted";

export type FindingDecision = {
  decidedAt: string;
  decision: FindingDecisionValue;
};

export type DecisionCounts = Record<FindingDecisionValue | "undecided", number>;

export type ReviewReport = {
  createdAt: string;
  decisionCounts?: DecisionCounts;
  id: string;
  ocrFindingCount: number;
  pastedTextFindingCount: number;
  reviewerMemo?: string;
  reviewJobId: string;
  revisionCount?: number;
  summary: string;
  totalFindingCount: number;
  visionFindingCount: number;
};

export type VisionConnectionState =
  | "not_configured"
  | "configured"
  | "connection_failed"
  | "mock_mode";

export type AppliedReplacement = {
  appliedAt: string;
  text: string;
};

export type RevisionRecheck = {
  checkedAt: string;
  findings: PolicyFinding[];
  /** The revised text that was checked, to tell when the result is stale. */
  text: string;
};

export type ReviewRevision = {
  /** Replacement text keyed by the pasted-text finding it resolves. */
  replacements: Record<string, AppliedReplacement>;
  recheck?: RevisionRecheck;
};

export type ReviewWorkspace = {
  /** Reviewer decisions keyed by finding id. Missing entries are undecided. */
  decisions?: Record<string, FindingDecision>;
  events: ReviewStatusEvent[];
  findings: PolicyFinding[];
  ocrResults: OcrResult[];
  report?: ReviewReport;
  reviewJob: ReviewJob;
  revision?: ReviewRevision;
  segments: TextSegment[];
  severityCounts: Record<Severity, number>;
  sourceCounts: Record<FindingSource, number>;
  /** Optional AI image analysis result (reference candidates, never verdicts). */
  visionAnalysis?: VisionAnalysisRecord;
  visionConnectionState: VisionConnectionState;
};
