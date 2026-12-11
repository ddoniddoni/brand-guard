import type {
  ImageRegion,
  VisionAiFinding,
  VisionAnalysisProvider,
  VisionAnalysisResult,
  VisionImageInput,
} from "@/features/vision-ai/types";

type OcrRegion = VisionImageInput["ocrRegions"][number];

const BENEFIT_PATTERN = /무료|증정|할인|\d+\s*%|이벤트|혜택|사은품|1\+1|공짜|free/i;
const CONDITION_PATTERN = /기간|조건|선착순|한정|대상|단,|유의|기준|\d+\s*[.\/]\s*\d+|~|명/;
const FALSE_POSITIVE_NOTE =
  "Mock 결과입니다. 이미지 원본을 분석하지 않고 OCR 문구의 위치와 크기로 만든 예시이며, 실제 판단은 담당자가 합니다.";

/**
 * Deterministic stand-in for a vision model. It never looks at pixels: every
 * candidate is derived from OCR region geometry, so the UI, storage and
 * report flow can be exercised end to end without an API key.
 */
export const mockVisionProvider: VisionAnalysisProvider = {
  async analyzeImages(input): Promise<VisionAnalysisResult> {
    const findings = input.images.flatMap((image, index) =>
      analyzeImageLayout(input.reviewJobId, image, index),
    );

    if (input.images.length === 0) {
      return {
        findings: [],
        summary: "Mock AI 이미지 분석 모드입니다. 분석할 이미지가 없습니다.",
      };
    }

    return {
      findings,
      summary: `Mock provider가 이미지 ${input.images.length}장의 OCR 배치에서 시각 검토 후보 ${findings.length}개를 예시로 만들었습니다. 실제 이미지 분석 결과가 아닙니다.`,
    };
  },
};

function analyzeImageLayout(
  reviewJobId: string,
  image: VisionImageInput,
  imageIndex: number,
): VisionAiFinding[] {
  const label = `이미지 ${imageIndex + 1}`;
  const id = (suffix: string) => `${reviewJobId}-vision-${image.imageId}-${suffix}`;
  const regions = image.ocrRegions.filter((region) => region.text.trim().length > 0);

  if (regions.length === 0) {
    return [
      {
        confidence: 0.4,
        description:
          "OCR로 읽힌 문구가 없어 문구 정책 검사를 하지 못했습니다. 시각 요소만으로 메시지가 전달되는지 담당자가 직접 확인하세요.",
        evidence: [`${label}: OCR 문구 영역 0개`],
        falsePositiveNote: FALSE_POSITIVE_NOTE,
        id: id("no-text"),
        imageId: image.imageId,
        severity: "low",
        title: "문구가 없는 이미지 — 시각 요소 직접 확인",
      },
    ];
  }

  const findings: VisionAiFinding[] = [];
  const benefit = largest(regions.filter((region) => BENEFIT_PATTERN.test(region.text)));

  if (benefit) {
    const conditions = regions.filter(
      (region) => region.id !== benefit.id && CONDITION_PATTERN.test(region.text),
    );
    const condition = largest(conditions);
    const ratio = condition ? condition.height / benefit.height : 0;

    if (!condition) {
      findings.push({
        confidence: 0.55,
        description:
          "혜택을 강조한 문구가 보이지만 같은 이미지에서 기간·대상·조건 문구를 찾지 못했습니다. 조건이 다른 소재에 있는지 확인하세요.",
        evidence: [`${label}: 혜택 문구 "${benefit.text}"`, "OCR에서 조건 표기를 찾지 못함"],
        falsePositiveNote: FALSE_POSITIVE_NOTE,
        id: id("benefit-condition"),
        imageId: image.imageId,
        regions: [toRegion(benefit, "혜택 문구")],
        severity: "medium",
        title: "혜택 강조 대비 조건 표기 확인",
      });
    } else if (ratio < 0.5) {
      findings.push({
        confidence: 0.6,
        description:
          "혜택 문구에 비해 조건 문구가 작게 배치되어 있습니다. 조건이 소비자에게 충분히 보이는 크기와 대비인지 확인하세요.",
        evidence: [
          `${label}: 혜택 문구 "${benefit.text}"`,
          `조건 문구 "${condition.text}" 글자 높이 약 ${Math.round(ratio * 100)}%`,
        ],
        falsePositiveNote: FALSE_POSITIVE_NOTE,
        id: id("benefit-condition"),
        imageId: image.imageId,
        regions: [toRegion(benefit, "혜택 문구"), toRegion(condition, "조건 문구")],
        severity: "medium",
        title: "혜택 강조 대비 조건 표기 크기 확인",
      });
    }
  }

  const headline = largest(regions);

  if (headline && headline.id !== benefit?.id && headline.height > 0.06) {
    findings.push({
      confidence: 0.5,
      description:
        "이미지에서 가장 크게 보이는 문구입니다. 정책 매칭 여부와 별개로 핵심 메시지가 캠페인 의도와 맞는지 확인하세요.",
      evidence: [`${label}: "${headline.text}"`, `이미지 높이의 약 ${Math.round(headline.height * 100)}%`],
      falsePositiveNote: FALSE_POSITIVE_NOTE,
      id: id("headline"),
      imageId: image.imageId,
      regions: [toRegion(headline, "가장 큰 문구")],
      severity: "low",
      title: "가장 크게 노출된 문구 확인",
    });
  }

  const unclear = regions.filter((region) => region.confidence < 0.7);

  if (unclear.length > 0) {
    findings.push({
      confidence: 0.45,
      description:
        "OCR 신뢰도가 낮은 영역입니다. 작은 글씨, 장식 요소, 낮은 대비일 수 있으니 원본에서 문구를 직접 확인하세요.",
      evidence: unclear
        .slice(0, 3)
        .map((region) => `"${region.text}" 인식 신뢰도 ${Math.round(region.confidence * 100)}%`),
      falsePositiveNote: FALSE_POSITIVE_NOTE,
      id: id("unclear"),
      imageId: image.imageId,
      regions: unclear.slice(0, 3).map((region) => toRegion(region, "판독 확인")),
      severity: "low",
      title: "판독이 어려운 영역 확인",
    });
  }

  return findings;
}

function largest(regions: OcrRegion[]) {
  return regions.reduce<OcrRegion | undefined>(
    (best, region) => (!best || region.height > best.height ? region : best),
    undefined,
  );
}

function toRegion(region: OcrRegion, label: string): ImageRegion {
  const padding = 0.006;
  const x = Math.max(0, region.x - padding);
  const y = Math.max(0, region.y - padding);

  return {
    confidence: region.confidence,
    height: Math.min(1 - y, region.height + padding * 2),
    id: `${region.id}-vision`,
    label,
    width: Math.min(1 - x, region.width + padding * 2),
    x,
    y,
  };
}
