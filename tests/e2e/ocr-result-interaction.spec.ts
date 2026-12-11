import { expect, test } from "@playwright/test";
import type { ReviewWorkspace } from "@/features/review/types";

const pixelImage =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='100' viewBox='0 0 400 100'%3E%3Crect width='400' height='100' fill='white'/%3E%3C/svg%3E";

const reviewWorkspace: ReviewWorkspace = {
  events: [],
  findings: [
    {
      category: "guarantee_claim",
      confidence: 0.94,
      createdAt: "2026-07-10T00:00:00.000Z",
      highlightedText: "<mark>무료 보장</mark>",
      id: "finding-image-1",
      imageId: "image-1",
      lineNumber: 1,
      matchedTerm: "무료 보장",
      originalText: "무료 보장",
      policyTermId: "term-1",
      reason: "보장성 표현은 조건을 함께 확인해야 합니다.",
      regionId: "region-1",
      replacementSuggestion: "조건 충족 시 제공",
      reviewJobId: "review-ocr-ui",
      severity: "high",
      source: "image_ocr",
    },
    {
      category: "comparative_rank",
      confidence: 0.91,
      createdAt: "2026-07-10T00:00:00.000Z",
      highlightedText: "<mark>업계 1위</mark>",
      id: "finding-image-2",
      imageId: "image-2",
      lineNumber: 1,
      matchedTerm: "업계 1위",
      originalText: "업계 1위",
      policyTermId: "term-2",
      reason: "비교 근거 확인이 필요한 표현입니다.",
      regionId: "region-2",
      replacementSuggestion: "자체 조사 기준 상위권",
      reviewJobId: "review-ocr-ui",
      severity: "medium",
      source: "image_ocr",
    },
  ],
  ocrResults: [
    {
      confidence: 0.94,
      createdAt: "2026-07-10T00:00:00.000Z",
      fileName: "first.png",
      fullText: "무료 보장",
      id: "ocr-1",
      imageId: "image-1",
      imageUrl: pixelImage,
      language: "kor+eng",
      regions: [
        {
          confidence: 0.94,
          height: 0.2,
          id: "region-1",
          imageId: "image-1",
          lineNumber: 1,
          text: "무료 보장",
          width: 0.7,
          x: 0.1,
          y: 0.15,
        },
      ],
      reviewJobId: "review-ocr-ui",
      status: "succeeded",
    },
    {
      confidence: 0.91,
      createdAt: "2026-07-10T00:00:00.000Z",
      fileName: "second.png",
      fullText: "업계 1위",
      id: "ocr-2",
      imageId: "image-2",
      imageUrl: pixelImage,
      language: "kor+eng",
      regions: [
        {
          confidence: 0.91,
          height: 0.18,
          id: "region-2",
          imageId: "image-2",
          lineNumber: 1,
          text: "업계 1위",
          width: 0.64,
          x: 0.18,
          y: 0.42,
        },
      ],
      reviewJobId: "review-ocr-ui",
      status: "succeeded",
    },
  ],
  reviewJob: {
    brandName: "노스스타",
    channel: "instagram",
    contentType: "mixed",
    createdAt: "2026-07-10T00:00:00.000Z",
    dictionaryId: "dict-brandguard-default",
    id: "review-ocr-ui",
    imageUrls: [pixelImage, pixelImage],
    reviewerName: "김민서",
    status: "COMPLETED",
    title: "OCR 결과 상호작용 테스트",
    updatedAt: "2026-07-10T00:00:00.000Z",
  },
  segments: [
    {
      id: "segment-1",
      imageId: "image-1",
      lineNumber: 1,
      normalizedText: "무료 보장",
      regionId: "region-1",
      reviewJobId: "review-ocr-ui",
      source: "image_ocr",
      text: "무료 보장",
    },
    {
      id: "segment-2",
      imageId: "image-2",
      lineNumber: 1,
      normalizedText: "업계 1위",
      regionId: "region-2",
      reviewJobId: "review-ocr-ui",
      source: "image_ocr",
      text: "업계 1위",
    },
  ],
  severityCounts: {
    critical: 0,
    high: 1,
    low: 0,
    medium: 1,
  },
  sourceCounts: {
    image_ocr: 2,
    pasted_text: 0,
    vision_ai: 0,
  },
  visionConnectionState: "not_configured",
};

test("user switches OCR images and keeps regions synchronized with findings", async ({
  page,
}) => {
  await page.addInitScript((workspace) => {
    window.localStorage.setItem(
      "brandguard.review-workspaces.v1",
      JSON.stringify({ reviews: [workspace], version: 1 }),
    );
  }, reviewWorkspace);

  await page.goto("/reviews/review-ocr-ui");

  // Image-only reviews open on the image evidence tab.
  await expect(page.getByRole("tab", { name: /이미지 OCR/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );

  const imageStage = page.getByTestId("ocr-image-stage");
  const findingList = page.getByTestId("finding-list");
  const firstImage = page.getByRole("img", {
    name: "first.png OCR 검수 이미지",
  });
  const [stageBox, imageBox, listBox] = await Promise.all([
    imageStage.boundingBox(),
    firstImage.boundingBox(),
    findingList.boundingBox(),
  ]);

  // The stage hugs the image and the candidate rail sits beside it.
  expect(
    Math.abs((stageBox?.height ?? 0) - (imageBox?.height ?? 0)),
  ).toBeLessThanOrEqual(2);
  expect(
    (stageBox?.width ?? 0) / Math.max(stageBox?.height ?? 1, 1),
  ).toBeGreaterThan(3.8);
  expect(listBox?.x ?? 0).toBeGreaterThan(
    (stageBox?.x ?? 0) + (stageBox?.width ?? 0),
  );

  const secondImageButton = page.getByRole("button", {
    name: /이미지 2 second\.png/,
  });
  await secondImageButton.click();
  await expect(secondImageButton).toHaveAttribute("aria-pressed", "true");

  const secondRegion = page.getByRole("button", {
    name: "1번째 OCR 영역: 업계 1위",
  });
  await secondRegion.click();
  await expect(secondRegion).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("비교 근거 확인이 필요한 표현입니다.")).toBeVisible();

  // Selecting a candidate in the rail brings its image and region back.
  await findingList
    .locator("[data-finding-card]")
    .filter({ hasText: "무료 보장" })
    .getByRole("button", { expanded: false })
    .click();
  await expect(
    page.getByRole("button", { name: /이미지 1 first\.png/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "1번째 OCR 영역: 무료 보장" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByText("보장성 표현은 조건을 함께 확인해야 합니다."),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: /영역 확대/ })).toBeVisible();

  // Keyboard review: "2" marks the selected candidate as a false positive and
  // moves to the next undecided one.
  await page.keyboard.press("2");
  await expect(
    findingList.locator("[data-finding-card]").filter({ hasText: "무료 보장" }),
  ).toContainText("오탐");
  await expect(
    page.getByRole("button", { name: "1번째 OCR 영역: 업계 1위" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("progressbar", { name: "판정 진행 1/2" }),
  ).toBeVisible();
});

test("reviewer corrects misread OCR text and the policy check reruns across lines", async ({
  page,
}) => {
  const misreadWorkspace: ReviewWorkspace = {
    ...reviewWorkspace,
    findings: [],
    ocrResults: [
      {
        ...reviewWorkspace.ocrResults[0],
        fullText: "이번 주말 무료\n보잠 이벤트",
        regions: [
          {
            confidence: 0.9,
            height: 0.2,
            id: "region-a",
            imageId: "image-1",
            lineNumber: 1,
            text: "이번 주말 무료",
            width: 0.6,
            x: 0.1,
            y: 0.2,
          },
          {
            confidence: 0.58,
            height: 0.2,
            id: "region-b",
            imageId: "image-1",
            lineNumber: 2,
            text: "보잠 이벤트",
            width: 0.5,
            x: 0.1,
            y: 0.5,
          },
        ],
      },
    ],
    reviewJob: {
      ...reviewWorkspace.reviewJob,
      id: "review-ocr-correction",
      imageUrls: [pixelImage],
      title: "OCR 교정 테스트",
    },
    segments: [],
    severityCounts: { critical: 0, high: 0, low: 0, medium: 0 },
    sourceCounts: { image_ocr: 0, pasted_text: 0, vision_ai: 0 },
  };

  await page.addInitScript((workspace) => {
    window.localStorage.setItem(
      "brandguard.review-workspaces.v1",
      JSON.stringify({ reviews: [workspace], version: 1 }),
    );
  }, misreadWorkspace);

  await page.goto("/reviews/review-ocr-correction");
  await expect(page.getByText("정책과 일치한 표현이 없습니다")).toBeVisible();

  await page.getByRole("button", { name: "2번째 영역 문구 교정" }).click();
  await page.getByRole("textbox", { name: "OCR 문구 교정" }).fill("보장 이벤트");
  await page.getByRole("button", { name: "교정 후 다시 검사" }).click();

  // "무료" / "보장" sit on separate OCR lines; the phrase is still found.
  const card = page
    .getByTestId("finding-list")
    .locator("[data-finding-card]")
    .filter({ hasText: "무료 보장" });
  await expect(card).toBeVisible();
  await expect(card).toContainText("영역 1-2 (줄바꿈)");
  await expect(page.getByText("교정됨")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "1번째 OCR 영역: 이번 주말 무료" }),
  ).toHaveClass(/ocr-region-flagged/);
  await expect(
    page.getByRole("button", { name: "2번째 OCR 영역: 보장 이벤트" }),
  ).toHaveClass(/ocr-region-flagged/);
});
