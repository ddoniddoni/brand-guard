import { expect, test } from "@playwright/test";

test.describe("dictionary panel and printable report", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!window.sessionStorage.getItem("e2e-initialized")) {
        window.localStorage.clear();
        window.sessionStorage.setItem("e2e-initialized", "1");
      }
    });
  });

  test("policy panel validates fields, previews matches, toggles and deletes terms", async ({
    page,
  }) => {
    await page.goto("/dictionaries");

    // Field-level validation from the zod schema.
    await page.getByRole("button", { name: "정책 추가" }).click();
    const panel = page.getByRole("form", { name: "새 정책 추가" });
    await panel.getByRole("button", { exact: true, name: "추가" }).click();
    await expect(panel.getByText("표현을 입력하세요.")).toBeVisible();
    await expect(panel.getByText("검출 사유를 입력하세요.")).toBeVisible();
    await panel.getByRole("button", { name: "패널 닫기" }).click();
    await expect(panel).toHaveCount(0);

    // Live preview runs the real matcher: "contains" keeps the space.
    await page.getByRole("button", { name: "업계 1위 수정" }).click();
    const editPanel = page.getByRole("form", { name: "정책 수정" });
    await editPanel
      .getByPlaceholder("예시 문장을 입력하면")
      .fill("업계 1위 브랜드와 업계1위 표기를 비교합니다.");
    await expect(editPanel.getByText("일치 1건")).toBeVisible();
    await expect(editPanel.locator("mark")).toHaveText("업계 1위");

    // Severity is a radio group; saving updates the table row.
    await editPanel
      .getByRole("radiogroup", { name: "심각도" })
      .getByRole("radio", { name: /높음/ })
      .click();
    await editPanel.getByRole("button", { name: "수정 저장" }).click();
    const rankRow = page.getByRole("row").filter({ hasText: "업계 1위" });
    await expect(rankRow).toContainText("높음");

    // Disabling a term moves it to the "사용 안 함" filter.
    await page.getByRole("switch", { name: "업계 1위 사용" }).click();
    await expect(page.getByRole("switch", { name: "업계 1위 사용" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
    await page
      .getByRole("radiogroup", { name: "사용 상태 필터" })
      .getByRole("radio", { name: "사용 안 함" })
      .click();
    await expect(page.getByRole("row").filter({ hasText: "업계 1위" })).toHaveCount(1);
    await expect(page.getByRole("row").filter({ hasText: "무료 보장" })).toHaveCount(0);

    // Delete needs a second confirmation click.
    await page.getByRole("button", { name: "업계 1위 수정" }).click();
    await page.getByRole("button", { name: "삭제" }).click();
    await page.getByRole("button", { name: "삭제 확인" }).click();
    await expect(page.getByText("조건에 맞는 정책이 없습니다")).toBeVisible();

    await page.reload();
    await expect(page.getByRole("button", { name: "업계 1위 수정" })).toHaveCount(0);
  });

  test("saved sample review opens as a printable report", async ({ page }) => {
    await page.goto("/history");
    await page.getByRole("link", { name: "인쇄용 리포트 보기" }).click();

    await expect(page).toHaveURL(/\/reviews\/review-sample-trouble-care\/report$/);
    const report = page.getByRole("article", { name: "검수 리포트" });
    await expect(
      report.getByRole("heading", { name: "트러블 케어 챌린지 인스타그램 피드" }),
    ).toBeVisible();
    await expect(report.getByRole("heading", { name: "검토 후보 4개" })).toBeVisible();
    await expect(report.getByText("4/4")).toBeVisible();
    await expect(report.locator("del").first()).toHaveText("완치");
    await expect(report.getByText("자동 확정 판정이 아닙니다", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "인쇄 / PDF 저장" })).toBeVisible();

    await page.getByRole("link", { name: "검수 화면으로" }).click();
    await expect(
      page.getByRole("heading", { name: "트러블 케어 챌린지 인스타그램 피드" }),
    ).toBeVisible();
  });
});
