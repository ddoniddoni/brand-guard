import type {
  PolicyFinding,
  Severity,
  TextSegment,
} from "@/features/policy/types";
import type { OcrResult } from "@/features/review/types";

export const severityOrder: Severity[] = ["critical", "high", "medium", "low"];

const severityRank: Record<Severity, number> = {
  critical: 3,
  high: 2,
  low: 0,
  medium: 1,
};

/** CSS color token for a severity, used by marks, overlays and badges alike. */
export function getSeverityColor(severity: Severity) {
  return `var(--color-risk-${severity}-text)`;
}

export function getHighestSeverity(findings: PolicyFinding[]) {
  return findings.reduce<Severity | null>((highest, finding) => {
    if (!highest || severityRank[finding.severity] > severityRank[highest]) {
      return finding.severity;
    }

    return highest;
  }, null);
}

export type HighlightRange = {
  end: number;
  start: number;
};

/**
 * Where the match sits inside `finding.originalText`. Findings saved before
 * offsets were recorded fall back to a case-insensitive search.
 */
export function getHighlightRange(finding: PolicyFinding): HighlightRange | null {
  if (
    typeof finding.matchStart === "number" &&
    typeof finding.matchEnd === "number" &&
    finding.matchEnd > finding.matchStart
  ) {
    return { end: finding.matchEnd, start: finding.matchStart };
  }

  const index = finding.originalText
    .toLocaleLowerCase("ko-KR")
    .indexOf(finding.matchedTerm.toLocaleLowerCase("ko-KR"));

  return index < 0
    ? null
    : { end: index + finding.matchedTerm.length, start: index };
}

export function getFindingSegmentId(
  finding: PolicyFinding,
  segments: TextSegment[],
) {
  if (finding.segmentId) {
    return finding.segmentId;
  }

  return segments.find(
    (segment) =>
      segment.source === finding.source &&
      segment.text === finding.originalText &&
      segment.lineNumber === finding.lineNumber,
  )?.id;
}

export function getFindingLocationLabel(
  finding: PolicyFinding,
  ocrResults: OcrResult[],
) {
  if (finding.source === "pasted_text") {
    return finding.lineNumber ? `원문 ${finding.lineNumber}번째 줄` : "원문";
  }

  const imageIndex = ocrResults.findIndex(
    (result) => result.imageId === finding.imageId,
  );
  const regionIndex =
    imageIndex >= 0
      ? ocrResults[imageIndex].regions.findIndex(
          (region) => region.id === finding.regionId,
        )
      : -1;
  const imageLabel = imageIndex >= 0 ? `이미지 ${imageIndex + 1}` : "이미지";

  return regionIndex >= 0
    ? `${imageLabel} · 영역 ${regionIndex + 1}`
    : `${imageLabel} OCR 문구`;
}

/** Document order: pasted text first by position, then images by region. */
export function sortFindingsByPosition(
  findings: PolicyFinding[],
  ocrResults: OcrResult[],
) {
  const imageOrder = new Map(
    ocrResults.map((result, index) => [result.imageId, index]),
  );
  const regionOrder = new Map(
    ocrResults.flatMap((result) =>
      result.regions.map((region, index) => [region.id, index] as const),
    ),
  );

  return [...findings].sort((a, b) => {
    const sourceDelta = sourceRank(a) - sourceRank(b);

    if (sourceDelta !== 0) {
      return sourceDelta;
    }

    if (a.source === "image_ocr") {
      const imageDelta =
        (imageOrder.get(a.imageId ?? "") ?? 0) -
        (imageOrder.get(b.imageId ?? "") ?? 0);

      if (imageDelta !== 0) {
        return imageDelta;
      }

      const regionDelta =
        (regionOrder.get(a.regionId ?? "") ?? 0) -
        (regionOrder.get(b.regionId ?? "") ?? 0);

      if (regionDelta !== 0) {
        return regionDelta;
      }
    }

    return (
      (a.sentenceIndex ?? 0) - (b.sentenceIndex ?? 0) ||
      (a.lineNumber ?? 0) - (b.lineNumber ?? 0) ||
      (a.matchStart ?? 0) - (b.matchStart ?? 0)
    );
  });
}

function sourceRank(finding: PolicyFinding) {
  if (finding.source === "pasted_text") {
    return 0;
  }

  return finding.source === "image_ocr" ? 1 : 2;
}
