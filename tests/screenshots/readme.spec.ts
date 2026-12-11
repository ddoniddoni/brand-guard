import { mkdirSync, rmSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const SHOTS = "docs/screenshots";
const FRAMES = ".demo-frames";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!window.sessionStorage.getItem("shots-initialized")) {
      window.localStorage.clear();
      window.localStorage.setItem("brandguard.theme", "light");
      window.sessionStorage.setItem("shots-initialized", "1");
    }
  });
});

/** Runs the sample campaign through real OCR and lands on its workspace. */
async function runSampleCampaign(page: Page, onAnalyzing?: () => Promise<void>) {
  await page.goto("/reviews/new", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "샘플 캠페인으로 체험하기" }).click();
  await expect(page.getByRole("status")).toBeVisible();
  await onAnalyzing?.();
  await page.waitForURL(/\/reviews\/review-local-.+$/, { timeout: 90_000 });
  await expect(page.getByTestId("finding-list")).toBeVisible();
  await page.waitForTimeout(600);
}

function card(page: Page, term: string) {
  return page.getByTestId("finding-list").locator("[data-finding-card]").filter({ hasText: term }).first();
}

async function open(page: Page, term: string) {
  const target = card(page, term);
  const toggle = target.getByRole("button", { expanded: false });
  if (await toggle.count()) {
    await toggle.first().click();
  }
  await page.waitForTimeout(250);
  return target;
}

test("README screenshots", async ({ page }) => {
  await page.goto("/history", { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/06-history.png` });

  await page.goto("/reviews/new", { waitUntil: "networkidle" });
  await runSampleCampaign(page, async () => {
    // Wait until OCR progress is visibly under way.
    await page
      .getByRole("status")
      .filter({ hasText: /1\/1 · [3-9]\d%/ })
      .waitFor({ timeout: 20_000 })
      .catch(() => undefined);
    await page.screenshot({ path: `${SHOTS}/05-new-review.png` });
  });

  // Workspace: two decisions made, the critical candidate selected.
  await (await open(page, "업계 1위")).getByRole("group", { name: "담당자 판정" }).getByRole("button", { name: "수정 필요" }).click();
  await (await open(page, "무조건 효과")).getByRole("group", { name: "담당자 판정" }).getByRole("button", { name: "오탐" }).click();
  const selected = await open(page, "완치");
  await page.waitForTimeout(400);
  // Show the selected card with a little of the decided cards above it.
  await selected.evaluate((element) => {
    const list = element.closest("[data-testid='finding-list']");
    if (list) {
      list.scrollTop += element.getBoundingClientRect().top - list.getBoundingClientRect().top - 120;
    }
  });
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${SHOTS}/01-review-workspace.png` });

  // Image OCR overlay with a flagged region selected.
  await page.getByRole("tab", { name: /이미지 OCR/ }).click();
  await page.getByRole("button", { name: /OCR 영역: 첫 구매 무료 보장/ }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/02-ocr-overlay.png` });

  // Revision: apply suggestions, recheck, show the diff.
  await page.getByRole("tab", { name: /원문 텍스트/ }).click();
  for (const term of ["업계 1위", "무료 보장", "전원 증정"]) {
    const target = await open(page, term);
    await target.getByRole("button", { name: "수정 제안 적용" }).click();
  }
  await page.getByRole("tab", { name: /수정본/ }).click();
  await page.getByRole("button", { name: "수정본 다시 검사" }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/03-revision-diff.png` });

  // Dictionary panel with the live match preview.
  await page.goto("/dictionaries", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "무료 보장 수정" }).click();
  await page.getByPlaceholder("예시 문장을 입력하면").fill("첫 구매 무료 보장! 무료  보장 혜택은 조건 충족 시 제공됩니다.");
  await page.locator("#policy-term-form > div").nth(1).evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/04-dictionary.png` });

  // Printable report of the seeded, fully reviewed sample.
  await page.goto("/reviews/review-sample-trouble-care/report", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.screenshot({ clip: { height: 1300, width: 1440, x: 0, y: 0 }, fullPage: true, path: `${SHOTS}/07-report.png` });

  // Dark mode workspace.
  await page.goto("/reviews/review-sample-trouble-care", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "다크 모드" }).click();
  await page.getByRole("tab", { name: /이미지 OCR/ }).click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${SHOTS}/08-dark-mode.png` });
  await page.getByRole("button", { name: "라이트 모드" }).click();
});

test("README mobile screenshot", async ({ browser }) => {
  const context = await browser.newContext({ deviceScaleFactor: 2, hasTouch: true, isMobile: true, viewport: { height: 844, width: 390 } });
  const page = await context.newPage();
  await page.addInitScript(() => window.localStorage.setItem("brandguard.theme", "light"));
  await page.goto("/reviews/review-sample-trouble-care", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SHOTS}/09-mobile.png` });
  await context.close();
});

test("demo GIF frames", async ({ page }) => {
  rmSync(FRAMES, { force: true, recursive: true });
  mkdirSync(FRAMES, { recursive: true });
  await page.setViewportSize({ height: 800, width: 1280 });
  let index = 0;
  const frame = async (hold = 1) => {
    const name = `${String(index++).padStart(3, "0")}-${hold}.png`;
    await page.screenshot({ path: `${FRAMES}/${name}` });
  };

  await page.goto("/reviews/new", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await frame(4);
  await page.getByRole("button", { name: "샘플 캠페인으로 체험하기" }).hover();
  await frame(3);
  await page.getByRole("button", { name: "샘플 캠페인으로 체험하기" }).click();
  const deadline = Date.now() + 90_000;
  while (!/\/reviews\/review-local-/.test(page.url()) && Date.now() < deadline) {
    await frame(1);
    await page.waitForTimeout(250);
  }
  await expect(page.getByTestId("finding-list")).toBeVisible();
  await page.waitForTimeout(700);
  await frame(6);

  const rank = await open(page, "업계 1위");
  await frame(3);
  await rank.getByRole("group", { name: "담당자 판정" }).getByRole("button", { name: "수정 필요" }).click();
  await page.waitForTimeout(300);
  await frame(3);
  const free = await open(page, "무료 보장");
  await frame(3);
  await free.getByRole("button", { name: "수정 제안 적용" }).click();
  await page.waitForTimeout(300);
  await frame(4);

  await page.getByRole("tab", { name: /이미지 OCR/ }).click();
  await page.waitForTimeout(500);
  await frame(3);
  await page.getByRole("button", { name: /OCR 영역: 첫 구매 무료 보장/ }).click();
  await page.waitForTimeout(400);
  await frame(5);

  await page.getByRole("tab", { name: /수정본/ }).click();
  await page.waitForTimeout(400);
  await frame(3);
  await page.getByRole("button", { name: "수정본 다시 검사" }).click();
  await page.waitForTimeout(400);
  await frame(8);
});
