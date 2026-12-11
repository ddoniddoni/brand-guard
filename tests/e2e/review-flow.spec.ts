import { expect, test } from "@playwright/test";

test.describe("BrandGuard policy review flow", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.clear();
    });
  });

  test("user reviews pasted copy with the policy dictionary and saves a report", async ({
    page,
  }) => {
    await page.goto("/dictionaries");
    await expect(
      page.getByRole("heading", { name: "정책 사전 관리" }),
    ).toBeVisible();
    await expect(page.getByText("무료 보장").first()).toBeVisible();
    await expect(page.getByText("업계 1위").first()).toBeVisible();

    await page.getByRole("button", { name: "정책 추가" }).click();
    await page.getByRole("textbox", { exact: true, name: "표현" }).fill("테스트 금지어");
    await page.getByLabel("검출 사유").fill("브랜드 정책상 테스트 문구는 검토가 필요합니다.");
    await page.getByLabel("대체 표현").fill("검토 완료 문구");
    await page.getByRole("button", { exact: true, name: "추가" }).click();
    await expect(page.getByText("테스트 금지어").first()).toBeVisible();

    await page.getByRole("button", { name: "테스트 금지어 수정" }).click();
    await page
      .getByRole("textbox", { exact: true, name: "표현" })
      .fill("테스트 주의어");
    await page.getByRole("button", { name: "수정 저장" }).click();
    await expect(page.getByText("테스트 주의어").first()).toBeVisible();

    await page.getByRole("link", { name: /콘텐츠 검수/ }).click();
    await expect(
      page.getByRole("heading", { name: "새 콘텐츠 검수" }),
    ).toBeVisible();

    await page.getByLabel("검수 제목").fill("E2E 정책 사전 검수");
    await page.getByLabel("브랜드명").fill("노스스타");
    await page
      .getByRole("textbox", { name: "대본 또는 광고 문구" })
      .fill(
        "이번 이벤트에 참여하면 누구나 무료 보장 혜택을 받을 수 있습니다.\n업계 1위 확정 이벤트 문구는 공개 전 근거를 확인합니다.\n테스트 주의어는 수정한 정책으로 확인합니다.",
      );
    await page.getByRole("button", { name: "콘텐츠 검수 시작" }).click();

    await page.waitForURL(/\/reviews\/review-local-.+$/);
    await expect(
      page.getByRole("heading", { name: "E2E 정책 사전 검수" }),
    ).toBeVisible();
    await expect(page.getByText("콘텐츠 검수 리포트").first()).toBeVisible();

    const findingList = page.getByTestId("finding-list");
    await expect(findingList.getByText("무료 보장").first()).toBeVisible();
    await expect(findingList.getByText("업계 1위").first()).toBeVisible();
    await expect(findingList.getByText("테스트 주의어").first()).toBeVisible();
    await expect(page.getByText("AI 이미지 분석").first()).toBeVisible();

    // Every policy match in the pasted copy is highlighted in the document.
    const document = page.getByRole("article", { name: "검수 원문" });
    await expect(
      document.getByRole("button", { name: /^검토 후보 무료 보장/ }),
    ).toBeVisible();
    await expect(
      document.getByRole("button", { name: /^검토 후보 업계 1위/ }),
    ).toBeVisible();

    // Filtering by severity narrows the candidate list.
    await page
      .getByRole("group", { name: "심각도 필터" })
      .getByRole("button", { name: /높음/ })
      .click();
    await expect(findingList.getByText("업계 1위")).toHaveCount(0);
    await page
      .getByRole("group", { name: "심각도 필터" })
      .getByRole("button", { name: /높음/ })
      .click();

    // Decide the first candidate and confirm the progress and queue advance.
    await document.getByRole("button", { name: /^검토 후보 무료 보장/ }).click();
    await page
      .getByRole("group", { name: "담당자 판정" })
      .getByRole("button", { name: "수정 필요" })
      .click();
    await expect(
      page.getByRole("progressbar", { name: "판정 진행 1/3" }),
    ).toBeVisible();
    await expect(
      findingList.locator("[data-finding-card]").filter({ hasText: "무료 보장" }),
    ).toContainText("수정 필요");

    // Decisions are persisted with the review (the init script clears storage
    // on reload, so read it directly instead of reloading).
    const storedDecisions = await page.evaluate(() => {
      const payload = JSON.parse(
        window.localStorage.getItem("brandguard.review-workspaces.v1") ?? "{}",
      ) as {
        reviews?: Array<{ decisions?: Record<string, { decision: string }> }>;
      };

      return Object.values(payload.reviews?.[0]?.decisions ?? {}).map(
        (item) => item.decision,
      );
    });
    expect(storedDecisions).toEqual(["needs_revision"]);

    await page
      .getByPlaceholder("담당자 확인 내용과 수정 여부를 남기세요.")
      .fill("금지어는 조건부 표현으로 수정하고, 순위 표현은 근거 확인 후 사용합니다.");
    await page.getByRole("button", { name: "검수 리포트 저장" }).click();
    await expect(page.getByText("검수 리포트가 저장되었습니다.")).toBeVisible();

    await page.getByRole("link", { name: "검수 기록으로 돌아가기" }).click();
    await expect(page.getByText("E2E 정책 사전 검수")).toBeVisible();
    await expect(page.getByText("검토 후보 3개")).toBeVisible();
  });

  test("user applies replacement suggestions and rechecks the revised copy", async ({
    page,
  }) => {
    await page.goto("/reviews/new");
    await page.getByLabel("검수 제목").fill("수정본 검수");
    await page.getByLabel("브랜드명").fill("노스스타");
    await page
      .getByRole("textbox", { name: "대본 또는 광고 문구" })
      .fill("지금 가입하면 무료 보장 혜택을 드립니다.\n업계 1위 브랜드와 함께하세요.");
    await page.getByRole("button", { name: "콘텐츠 검수 시작" }).click();
    await page.waitForURL(/\/reviews\/review-local-.+$/);

    const findingList = page.getByTestId("finding-list");
    const freeCard = findingList
      .locator("[data-finding-card]")
      .filter({ hasText: "무료 보장" });
    const rankCard = findingList
      .locator("[data-finding-card]")
      .filter({ hasText: "업계 1위" });

    // The first candidate in document order is open; apply its suggestion.
    await freeCard.getByRole("button", { name: "수정 제안 적용" }).click();
    await expect(freeCard).toContainText("수정 적용");
    await expect(freeCard).toContainText("수정 필요");
    await expect(page.getByRole("tab", { name: /수정본/ })).toContainText("1");

    await page.getByRole("tab", { name: /수정본/ }).click();
    const diff = page.getByRole("article", { name: "수정 전후 비교" });
    await expect(diff.locator("del")).toHaveText("무료 보장");
    await expect(diff.locator("ins")).toHaveText("조건 충족 시 제공");

    await page.getByRole("button", { name: "수정본 다시 검사" }).click();
    await expect(
      page.getByText("수정본에 검토 후보 1개가 남아 있습니다"),
    ).toBeVisible();

    // Keyboard: select the remaining candidate and press A to apply.
    await rankCard.getByRole("button", { expanded: false }).click();
    await page.keyboard.press("a");
    await expect(rankCard).toContainText("수정 적용");
    await expect(
      page.getByText("마지막 검사 이후 수정본이 바뀌었습니다"),
    ).toBeVisible();

    await page.getByRole("button", { name: "수정본 다시 검사" }).click();
    await expect(
      page.getByText("수정본에서 등록된 정책과 일치한 표현이 없습니다"),
    ).toBeVisible();

    await page.getByRole("button", { name: "수정본", exact: true }).click();
    await expect(page.getByRole("article", { name: "수정본" })).toContainText(
      "많은 고객이 선택한 브랜드와 함께하세요.",
    );

    // Undo one replacement.
    await rankCard.getByRole("button", { name: "적용 취소" }).click();
    await expect(page.getByRole("tab", { name: /수정본/ })).toContainText("1");
    await expect(page.getByRole("article", { name: "수정본" })).toContainText(
      "업계 1위 브랜드와 함께하세요.",
    );
  });

  test("review creation shows Korean validation errors", async ({ page }) => {
    await page.goto("/reviews/new");

    await expect(page.getByLabel("브랜드명")).toHaveValue("");
    await expect(
      page.getByRole("textbox", { name: "대본 또는 광고 문구" }),
    ).toHaveValue("");
    await page.getByLabel("검수 제목").fill("");
    await page.getByRole("textbox", { name: "대본 또는 광고 문구" }).fill("");
    await page.getByRole("button", { name: "콘텐츠 검수 시작" }).click();

    await expect(page.getByText("검수 제목을 입력하세요.")).toBeVisible();
    await expect(page.getByText("브랜드명을 입력하세요.")).toBeVisible();
    await expect(
      page.getByText("대본/문구를 입력하거나 이미지를 하나 이상 업로드하세요."),
    ).toBeVisible();

    await page.locator('input[type="file"]').setInputFiles({
      buffer: Buffer.alloc(10 * 1024 * 1024 + 1),
      mimeType: "image/png",
      name: "too-large.png",
    });
    await expect(
      page.getByText("이미지 한 개의 크기는 10MB 이하여야 합니다."),
    ).toBeVisible();
  });

  test("AI settings disclose only the disabled provider state", async ({ page }) => {
    await page.goto("/settings/ai");

    await expect(
      page.getByRole("heading", { name: "AI 이미지 분석 연결" }),
    ).toBeVisible();
    await expect(page.getByText("AI 이미지 분석 미연결")).toBeVisible();
    await expect(page.getByLabel("Provider")).toHaveValue(
      "disabledVisionProvider",
    );
    await expect(page.getByLabel("API Key")).toHaveValue(
      "클라이언트에 저장하지 않음",
    );
  });

  test("dictionary hydrates persisted policies without a mismatch", async ({
    page,
  }) => {
    const hydrationErrors: string[] = [];

    page.on("pageerror", (error) => {
      if (error.message.includes("Hydration failed")) {
        hydrationErrors.push(error.message);
      }
    });
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "brandguard.policy-terms.v1",
        JSON.stringify({
          terms: [
            {
              brandId: "brand-test",
              category: "custom_forbidden_term",
              createdAt: "2026-07-10T00:00:00.000Z",
              enabled: true,
              id: "term-persisted",
              matchType: "contains",
              reason: "저장된 정책 사유",
              severity: "medium",
              term: "저장된 테스트 정책",
              type: "forbidden",
              updatedAt: "2026-07-10T00:00:00.000Z",
            },
          ],
          version: 1,
        }),
      );
    });

    await page.goto("/dictionaries");

    await expect(page.getByText("저장된 테스트 정책")).toBeVisible();
    expect(hydrationErrors).toEqual([]);
  });

  test("theme selector clearly exposes both appearance modes", async ({
    page,
  }) => {
    await page.goto("/dictionaries");

    const lightMode = page.getByRole("button", { name: "라이트 모드" });
    const darkMode = page.getByRole("button", { name: "다크 모드" });

    await expect(lightMode).toHaveAttribute("aria-pressed", "true");
    await darkMode.click();
    await expect(darkMode).toHaveAttribute("aria-pressed", "true");
    await expect(lightMode).toHaveAttribute("aria-pressed", "false");
  });

  test("new review hydrates the persisted policy count without a mismatch", async ({
    page,
  }) => {
    const hydrationErrors: string[] = [];

    page.on("pageerror", (error) => {
      if (error.message.includes("Hydration failed")) {
        hydrationErrors.push(error.message);
      }
    });
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "brandguard.policy-terms.v1",
        JSON.stringify({
          terms: [
            {
              brandId: "brand-test",
              category: "custom_forbidden_term",
              createdAt: "2026-07-10T00:00:00.000Z",
              enabled: true,
              id: "term-persisted",
              matchType: "contains",
              reason: "저장된 정책 사유",
              severity: "medium",
              term: "저장된 테스트 정책",
              type: "forbidden",
              updatedAt: "2026-07-10T00:00:00.000Z",
            },
          ],
          version: 1,
        }),
      );
    });

    await page.goto("/reviews/new");

    await expect(page.getByText("1개 정책 적용")).toBeVisible();
    expect(hydrationErrors).toEqual([]);
  });
});
