import { expect, test } from "@playwright/test";

// Runs against a server started with VISION_AI_MODE=mock (see playwright.config.ts).

test("sample review can run the mock vision provider from the OCR tab", async ({
  page,
}) => {
  await page.goto("/history");
  await page
    .getByRole("link", { name: "트러블 케어 챌린지 인스타그램 피드" })
    .click();

  await expect(page.getByText("AI 이미지 분석 Mock").first()).toBeVisible();
  await page.getByRole("tab", { name: /이미지 OCR/ }).click();

  const panel = page.getByRole("region", { name: "AI 이미지 분석" });
  await panel.getByRole("button", { name: "AI 이미지 분석 실행" }).click();

  await expect(page.getByTestId("vision-panel")).toBeVisible();
  await expect(page.getByTestId("vision-panel")).toContainText("Mock");
  await expect(page.getByTestId("vision-panel")).toContainText(
    "실제 이미지 분석 결과가 아닙니다",
  );

  // Vision candidates are reference-only: the decision progress is unchanged.
  await expect(
    page.getByRole("progressbar", { name: "판정 진행 4/4" }),
  ).toBeVisible();

  // The result persists with the review and reaches the printable report.
  await page.reload();
  await page.getByRole("tab", { name: /이미지 OCR/ }).click();
  await expect(page.getByTestId("vision-panel")).toBeVisible();

  await page.goto(page.url() + "/report");
  await expect(
    page.getByRole("heading", { name: /AI 이미지 분석 \(Mock\)/ }),
  ).toBeVisible();
});

test("new review with an image runs mock vision after OCR", async ({ page }) => {
  await page.setViewportSize({ height: 500, width: 1200 });
  await page.setContent(`
    <main style="display:flex;align-items:center;justify-content:center;width:1200px;height:500px;background:#fff;">
      <p style="margin:0;color:#000;font:700 112px/1 Arial,sans-serif;letter-spacing:2px;">FREE GIFT</p>
    </main>
  `);
  const imageBuffer = await page.screenshot();

  await page.goto("/reviews/new");
  await expect(page.getByText(/AI 이미지 분석 Mock —/)).toBeVisible();
  await page.getByLabel("검수 제목").fill("Mock 비전 검수");
  await page.getByLabel("브랜드명").fill("노스스타");
  await page.getByRole("textbox", { name: "대본 또는 광고 문구" }).fill("");
  await page.locator('input[type="file"]').setInputFiles({
    buffer: imageBuffer,
    mimeType: "image/png",
    name: "vision-mock.png",
  });
  await page.getByRole("button", { name: "콘텐츠 검수 시작" }).click();
  await expect(page.getByText("AI 이미지 분석 실행")).toBeVisible();

  await page.waitForURL(/\/reviews\/review-local-.+$/, { timeout: 45_000 });
  await page.getByRole("tab", { name: /이미지 OCR/ }).click();

  const visionPanel = page.getByTestId("vision-panel");
  await expect(visionPanel).toBeVisible();

  const benefitFinding = visionPanel.getByRole("button", {
    name: /혜택 강조 대비 조건 표기 확인/,
  });
  await benefitFinding.click();
  await expect(benefitFinding).toHaveAttribute("aria-expanded", "true");
  await expect(visionPanel).toContainText("실제 판단은 담당자가 합니다");
  await expect(page.locator("[data-vision-region]").first()).toBeVisible();
});
