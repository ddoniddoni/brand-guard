import { defaultDictionaryId } from "@/features/policy/mock-terms";
import type { ReviewCreateInput } from "@/features/review/schema";
import type { OcrTextRegion } from "@/features/review/types";

/**
 * Demo content for first-time visitors. The brand "노스스타" and the images in
 * /public/samples are fictional and were made for this project.
 */

export const sampleReviewIdPrefix = "review-sample-";

export function isSampleReview(reviewJobId: string) {
  return reviewJobId.startsWith(sampleReviewIdPrefix);
}

/** The campaign the "샘플 캠페인으로 체험하기" button runs through real OCR. */
export const sampleCampaign: {
  images: Array<{ fileName: string; path: string }>;
  input: ReviewCreateInput;
} = {
  images: [
    {
      fileName: "summer-cream-banner.png",
      path: "/samples/summer-cream-banner.png",
    },
  ],
  input: {
    brandName: "노스스타",
    channel: "instagram",
    contentType: "mixed",
    dictionaryId: defaultDictionaryId,
    originalText: [
      "[오프닝] 올여름, 건조한 피부 고민은 노스스타에게 맡기세요.",
      "[제품 소개] 업계 1위 노스스타 아쿠아 크림은 하루 한 번으로 무조건 효과를 느낄 수 있습니다.",
      "[사용 후기] 꾸준히 사용하면 트러블 완치까지 기대할 수 있어요.",
      "[혜택] 지금 가입하면 첫 구매 무료 보장 혜택을 드립니다.",
      "[이벤트] 7월 한 달간 리뷰를 남기면 전원 증정 이벤트도 함께 진행합니다.",
      "[클로징] 노스스타와 함께 가벼운 여름을 시작하세요.",
    ].join("\n"),
    title: "여름 보습 케어 캠페인 영상 대본",
  },
};

type SampleOcr = {
  confidence: number;
  fileName: string;
  path: string;
  regions: Array<Omit<OcrTextRegion, "imageId">>;
};

/** Real Tesseract output for the sample square image, captured once. */
export const troubleCareSquareOcr: SampleOcr = {
  confidence: 0.91,
  fileName: "trouble-care-square.png",
  path: "/samples/trouble-care-square.png",
  regions: [
    { confidence: 0.94, height: 0.0148, id: "sample-sq-1", text: "NORTHSTAR", width: 0.1907, x: 0.4083, y: 0.1111 },
    { confidence: 0.96, height: 0.0704, id: "sample-sq-2", text: "트러블 완치 도전", width: 0.4963, x: 0.2574, y: 0.1759 },
    { confidence: 0.96, height: 0.0704, id: "sample-sq-3", text: "무조건 효과 체감", width: 0.5019, x: 0.2574, y: 0.2694 },
    { confidence: 0.86, height: 0.0287, id: "sample-sq-4", text: "2주 집중 케어 MIX] 참여자 모집", width: 0.4074, x: 0.3028, y: 0.3935 },
    { confidence: 0.95, height: 0.012, id: "sample-sq-5", text: "NORTHSTAR", width: 0.1463, x: 0.4315, y: 0.6546 },
    { confidence: 0.96, height: 0.0093, id: "sample-sq-6", text: "AQUA CREAM", width: 0.1102, x: 0.4509, y: 0.6843 },
  ],
};

export const sampleHistoryCopy = {
  launchBanner: {
    originalText: [
      "가을 한정 리미티드 에디션 출시",
      "업계 1위 브랜드가 만든 데일리 보습 루틴",
      "첫 주문 무료 보장, 기간 한정 혜택을 놓치지 마세요.",
    ].join("\n"),
    title: "가을 신제품 런칭 배너 카피",
  },
  troubleCare: {
    memo: "텍스트의 '완치'와 '전원 증정'은 수정본으로 교체했습니다. 이미지의 '완치', '무조건 효과' 문구는 디자인팀에 수정을 요청했고, 수정된 소재로 다시 검수할 예정입니다.",
    originalText: [
      "2주 집중 케어 챌린지 참여자를 모집합니다!",
      "트러블 완치 도전, 지금 바로 시작해 보세요.",
      "참여자 전원 증정 혜택도 준비했어요.",
      "#노스스타 #트러블케어 #챌린지",
    ].join("\n"),
    title: "트러블 케어 챌린지 인스타그램 피드",
  },
};
