import type { PolicyTerm } from "@/features/policy/types";
import type { ReviewWorkspace } from "@/features/review/types";
import { analyzeReviewImagesAction } from "@/features/vision-ai/actions";
import type {
  VisionAnalysisInput,
  VisionAnalysisRecord,
  VisionConnection,
} from "@/features/vision-ai/types";

/** Builds the provider request. Image data is attached only when required. */
export function createVisionAnalysisInput(
  workspace: ReviewWorkspace,
  policyTerms: PolicyTerm[],
  connection: Pick<VisionConnection, "needsImageData">,
): VisionAnalysisInput {
  const enabled = policyTerms.filter((term) => term.enabled);
  const forbidden = enabled.filter((term) => term.type === "forbidden");
  const caution = enabled.filter((term) => term.type === "caution");

  return {
    brandName: workspace.reviewJob.brandName,
    images: workspace.ocrResults.slice(0, 10).map((result) => ({
      fileName: result.fileName,
      imageId: result.imageId,
      ocrRegions: result.regions.slice(0, 300).map((region) => ({
        confidence: clampUnit(region.confidence),
        height: clampUnit(region.height),
        id: region.id,
        text: region.text.slice(0, 500),
        width: clampUnit(region.width),
        x: clampUnit(region.x),
        y: clampUnit(region.y),
      })),
    })),
    imageUrls: connection.needsImageData
      ? workspace.ocrResults.flatMap((result) => (result.imageUrl ? [result.imageUrl] : []))
      : [],
    ocrText: workspace.ocrResults
      .map((result) => result.fullText)
      .join("\n")
      .slice(0, 20_000),
    policySummary: [
      `금지어 ${forbidden.length}개: ${forbidden.map((term) => term.term).join(", ")}`,
      `주의어 ${caution.length}개: ${caution.map((term) => term.term).join(", ")}`,
    ]
      .join("\n")
      .slice(0, 4_000),
    reviewJobId: workspace.reviewJob.id,
  };
}

export async function requestVisionAnalysis(
  workspace: ReviewWorkspace,
  policyTerms: PolicyTerm[],
  connection: Pick<VisionConnection, "needsImageData">,
): Promise<VisionAnalysisRecord> {
  const result = await analyzeReviewImagesAction(
    createVisionAnalysisInput(workspace, policyTerms, connection),
  );

  if (!result.ok) {
    throw new Error(result.message);
  }

  return result.record;
}

/** Pure updater: attaches a vision result to a workspace. */
export function applyVisionAnalysis(
  workspace: ReviewWorkspace,
  record: VisionAnalysisRecord,
): ReviewWorkspace {
  return {
    ...workspace,
    sourceCounts: { ...workspace.sourceCounts, vision_ai: record.findings.length },
    visionAnalysis: record,
    visionConnectionState: record.state,
  };
}

function clampUnit(value: number) {
  return Math.min(1, Math.max(0, value));
}
