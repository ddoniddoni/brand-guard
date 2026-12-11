import type { Severity } from "@/features/policy/types";
import type { VisionConnectionState } from "@/features/review/types";

export type ImageRegion = {
  confidence: number;
  height: number;
  id: string;
  label: string;
  width: number;
  x: number;
  y: number;
};

export type VisionAiFinding = {
  confidence: number;
  description: string;
  evidence: string[];
  falsePositiveNote: string;
  id: string;
  /** Image the finding refers to; regions are normalized to that image (0-1). */
  imageId?: string;
  regions?: ImageRegion[];
  severity: Severity;
  title: string;
};

/** OCR layout the client may send without the image pixels themselves. */
export type VisionImageInput = {
  fileName?: string;
  imageId: string;
  ocrRegions: Array<{
    confidence: number;
    height: number;
    id: string;
    text: string;
    width: number;
    x: number;
    y: number;
  }>;
};

export type VisionAnalysisInput = {
  brandName: string;
  images: VisionImageInput[];
  /** Image data, sent only to providers that declare `needsImageData`. */
  imageUrls: string[];
  ocrText: string;
  policySummary: string;
  reviewJobId: string;
};

export type VisionAnalysisResult = {
  findings: VisionAiFinding[];
  summary: string;
};

export type VisionAnalysisProvider = {
  analyzeImages(input: VisionAnalysisInput): Promise<VisionAnalysisResult>;
};

export type VisionProviderId =
  | "disabledVisionProvider"
  | "mockVisionProvider"
  | "serverVisionProvider";

export type VisionConnection = {
  detail: string;
  /** Whether the provider needs image pixels (mock and disabled do not). */
  needsImageData: boolean;
  provider: VisionProviderId;
  state: VisionConnectionState;
};

/** Stored with a review: which provider produced which candidates, and when. */
export type VisionAnalysisRecord = VisionAnalysisResult & {
  analyzedAt: string;
  provider: VisionProviderId;
  state: VisionConnectionState;
};

export function canRunVisionAnalysis(state: VisionConnectionState) {
  return state === "mock_mode" || state === "configured";
}
