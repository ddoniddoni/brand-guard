import { expect, test } from "@playwright/test";

test("first visit shows sample review history that opens as a full report", async ({
  page,
}) => {
  await page.goto("/history");

  await expect(page.getByText("트러블 케어 챌린지 인스타그램 피드")).toBeVisible();
  await expect(page.getByText("가을 신제품 런칭 배너 카피")).toBeVisible();
  await expect(page.getByText("샘플", { exact: true })).toHaveCount(2);

  await page.getByRole("link", { name: "트러블 케어 챌린지 인스타그램 피드" }).click();
  await expect(
    page.getByRole("heading", { name: "트러블 케어 챌린지 인스타그램 피드" }),
  ).toBeVisible();
  await expect(page.getByText("리포트 저장됨").first()).toBeVisible();
  await expect(
    page.getByRole("progressbar", { name: "판정 진행 4/4" }),
  ).toBeVisible();

  // The sample image is served from /public and survives persistence.
  await page.getByRole("tab", { name: /이미지 OCR/ }).click();
  const image = page.getByRole("img", {
    name: "trouble-care-square.png OCR 검수 이미지",
  });
  await expect
    .poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);

  await page.getByRole("tab", { name: /수정본/ }).click();
  await expect(
    page.getByText("수정본에서 등록된 정책과 일치한 표현이 없습니다"),
  ).toBeVisible();

  // Samples are seeded once; they do not come back after a reload.
  await page.goto("/history");
  await expect(page.getByText("샘플", { exact: true })).toHaveCount(2);
});

test("sample campaign button runs the real review flow with OCR", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto("/reviews/new");
  await page.getByRole("button", { name: "샘플 캠페인으로 체험하기" }).click();

  await expect(page.getByRole("status")).toBeVisible();
  await page.waitForURL(/\/reviews\/review-local-.+$/, { timeout: 60_000 });
  await expect(
    page.getByRole("heading", { name: "여름 보습 케어 캠페인 영상 대본" }),
  ).toBeVisible();

  const findingList = page.getByTestId("finding-list");
  await expect(findingList.getByText("완치").first()).toBeVisible();
  await expect(
    page
      .getByRole("group", { name: "심각도 필터" })
      .getByRole("button", { name: /긴급 1/ }),
  ).toBeVisible();

  // Real Tesseract OCR on the sample banner finds its policy expressions.
  const imageTab = page.getByRole("tab", { name: /이미지 OCR/ });
  await imageTab.click();
  await expect(
    page.getByRole("button", { name: /OCR 영역: 첫 구매 무료 보장/ }),
  ).toHaveClass(/ocr-region-flagged/);
});
