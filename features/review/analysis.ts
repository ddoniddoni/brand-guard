import { runPolicyFilter } from "@/features/policy/filter-engine";
import { normalizeText } from "@/features/policy/normalize-text";
import { splitTextIntoSegments } from "@/features/policy/split-text";
import type {
  FindingSource,
  PolicyFinding,
  PolicyTerm,
  Severity,
  TextSegment,
} from "@/features/policy/types";
import type { OcrResult, ReviewWorkspace } from "@/features/review/types";

type AnalysisResult = Pick<
  ReviewWorkspace,
  "findings" | "segments" | "severityCounts" | "sourceCounts"
>;

/** Runs the policy filter over pasted text and every OCR result. */
export function analyzeContent({
  ocrResults,
  originalText,
  policyTerms,
  reviewJobId,
}: {
  ocrResults: OcrResult[];
  originalText: string;
  policyTerms: PolicyTerm[];
  reviewJobId: string;
}): AnalysisResult {
  const textSegments = splitTextIntoSegments({
    reviewJobId,
    source: "pasted_text",
    text: originalText,
  });
  const pastedTextFindings = runPolicyFilter({
    policyTerms,
    reviewJobId,
    source: "pasted_text",
    textSegments,
  }).findings;
  const ocr = analyzeOcr({ ocrResults, policyTerms, reviewJobId });

  return summarize({
    findings: [...pastedTextFindings, ...ocr.findings],
    segments: [...textSegments, ...ocr.segments],
  });
}

/**
 * Applies a reviewer's correction to one OCR region and re-checks all OCR
 * text. Pasted-text findings are left as they are, and decisions are kept for
 * every finding that still exists after the re-check.
 */
export function correctOcrRegion({
  imageId,
  policyTerms,
  regionId,
  text,
  workspace,
}: {
  imageId: string;
  policyTerms: PolicyTerm[];
  regionId: string;
  text: string;
  workspace: ReviewWorkspace;
}): ReviewWorkspace {
  const nextText = text.replace(/\s+/g, " ").trim();
  const ocrResults = workspace.ocrResults.map((result) => {
    if (result.imageId !== imageId) {
      return result;
    }

    const regions = result.regions.map((region) => {
      if (region.id !== regionId || region.text === nextText) {
        return region;
      }

      const correctedFrom = region.correctedFrom ?? region.text;

      return {
        ...region,
        correctedFrom: correctedFrom === nextText ? undefined : correctedFrom,
        text: nextText,
      };
    });

    return {
      ...result,
      fullText: regions.map((region) => region.text).join("\n"),
      regions,
    };
  });
  const reviewJobId = workspace.reviewJob.id;
  const ocr = analyzeOcr({ ocrResults, policyTerms, reviewJobId });
  const pastedFindings = workspace.findings.filter(
    (finding) => finding.source !== "image_ocr",
  );
  const pastedSegments = workspace.segments.filter(
    (segment) => segment.source !== "image_ocr",
  );
  const analysis = summarize({
    findings: [...pastedFindings, ...ocr.findings],
    segments: [...pastedSegments, ...ocr.segments],
  });
  const findingIds = new Set(analysis.findings.map((finding) => finding.id));
  const decisions = Object.fromEntries(
    Object.entries(workspace.decisions ?? {}).filter(([findingId]) =>
      findingIds.has(findingId),
    ),
  );

  return {
    ...workspace,
    ...analysis,
    decisions,
    ocrResults,
  };
}

function analyzeOcr({
  ocrResults,
  policyTerms,
  reviewJobId,
}: {
  ocrResults: OcrResult[];
  policyTerms: PolicyTerm[];
  reviewJobId: string;
}) {
  const segments = ocrResults.flatMap((result) =>
    createOcrTextSegments({ result, reviewJobId }),
  );
  const findings = runPolicyFilter({
    policyTerms,
    reviewJobId,
    source: "image_ocr",
    textSegments: segments,
  }).findings;
  const spanningFindings = ocrResults.flatMap((result) =>
    findLineSpanningMatches({ policyTerms, result, reviewJobId }),
  );

  return { findings: [...findings, ...spanningFindings], segments };
}

function createOcrTextSegments({
  result,
  reviewJobId,
}: {
  result: OcrResult;
  reviewJobId: string;
}) {
  if (result.regions.length > 0) {
    return result.regions.flatMap((region) =>
      splitTextIntoSegments({
        reviewJobId,
        source: "image_ocr",
        text: region.text,
      }).map(
        (segment): TextSegment => ({
          ...segment,
          confidence: region.confidence,
          id: `${segment.id}-${result.imageId}-${region.id}`,
          imageId: result.imageId,
          lineNumber: region.lineNumber,
          regionId: region.id,
        }),
      ),
    );
  }

  return splitTextIntoSegments({
    reviewJobId,
    source: "image_ocr",
    text: result.fullText,
  }).map((segment): TextSegment => ({
    ...segment,
    confidence: result.confidence,
    id: `${segment.id}-${result.imageId}`,
    imageId: result.imageId,
  }));
}

/**
 * Ad images often break one phrase across lines ("무료" / "보장"), which OCR
 * returns as separate regions. Each pair of consecutive regions is checked as
 * one line, and only matches that actually cross the line break are kept, so
 * nothing found inside a single region is reported twice.
 */
function findLineSpanningMatches({
  policyTerms,
  result,
  reviewJobId,
}: {
  policyTerms: PolicyTerm[];
  result: OcrResult;
  reviewJobId: string;
}): PolicyFinding[] {
  return result.regions.slice(0, -1).flatMap((first, index) => {
    const second = result.regions[index + 1];
    const boundary = first.text.length;
    const text = `${first.text} ${second.text}`;
    const segment: TextSegment = {
      confidence: Math.min(first.confidence, second.confidence),
      id: `${reviewJobId}-image_ocr-span-${result.imageId}-${first.id}-${second.id}`,
      imageId: result.imageId,
      lineNumber: first.lineNumber,
      normalizedText: normalizeText(text),
      regionId: first.id,
      reviewJobId,
      source: "image_ocr",
      text,
    };

    return runPolicyFilter({
      policyTerms,
      reviewJobId,
      source: "image_ocr",
      textSegments: [segment],
    })
      .findings.filter(
        (finding) =>
          (finding.matchStart ?? 0) < boundary &&
          (finding.matchEnd ?? 0) > boundary + 1,
      )
      .map((finding) => ({ ...finding, regionIds: [first.id, second.id] }));
  });
}

function summarize({
  findings,
  segments,
}: {
  findings: PolicyFinding[];
  segments: TextSegment[];
}): AnalysisResult {
  return {
    findings,
    segments,
    severityCounts: countBySeverity(findings),
    sourceCounts: countBySource(findings),
  };
}

function countBySeverity(findings: PolicyFinding[]) {
  return findings.reduce<Record<Severity, number>>(
    (counts, finding) => {
      counts[finding.severity] += 1;
      return counts;
    },
    { critical: 0, high: 0, low: 0, medium: 0 },
  );
}

function countBySource(findings: PolicyFinding[]) {
  return findings.reduce<Record<FindingSource, number>>(
    (counts, finding) => {
      counts[finding.source] += 1;
      return counts;
    },
    { image_ocr: 0, pasted_text: 0, vision_ai: 0 },
  );
}
