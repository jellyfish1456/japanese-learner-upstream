import { test, expect } from "@playwright/test";

test.describe("Home Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("should display the header title", async ({ page }) => {
    await expect(page.locator("header h1")).toHaveText("Chris 每日日文學習");
  });

  test("should display test dataset cards", async ({ page }) => {
    // The test fixtures should appear
    await expect(page.getByRole("heading", { name: "Test 詞彙" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Test 文法" })).toBeVisible();
  });

  test("should display section heading and subtitle", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "學習集" })).toBeVisible();
    await expect(page.getByText("選擇一個學習集開始複習")).toBeVisible();
  });

  test("should navigate to setup page when clicking a dataset", async ({
    page,
  }) => {
    await page.getByRole("heading", { name: "Test 詞彙" }).click();
    await expect(page).toHaveURL(/\/study\/test-vocab$/);
    await expect(page.getByRole("heading", { name: "Test 詞彙" })).toBeVisible();
  });

  test("should filter datasets by category", async ({ page }) => {
    // Find and click the vocabulary filter button
    const vocabFilter = page.getByRole("button", { name: "vocabulary" });
    if (await vocabFilter.isVisible()) {
      await vocabFilter.click();
      await expect(page.getByRole("heading", { name: "Test 詞彙" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Test 文法" })).not.toBeVisible();
    }
  });

  test("hides the card sets when they are switched off (the default on the site)", async ({ page }) => {
    await page.evaluate(() => localStorage.setItem("jp-learner:settings", JSON.stringify({ showDatasets: false })));
    await page.reload();
    await expect(page.getByText("我的筆記")).toBeVisible();
    await expect(page.getByRole("heading", { name: "學習集" })).toHaveCount(0);
  });

  test("words marked for review are a group in 我的筆記", async ({ page }) => {
    await page.evaluate(() => localStorage.setItem("jp-learner:review-n5_vocab", JSON.stringify(["vocab-n5-0001"])));
    await page.reload();
    await page.getByRole("button", { name: /我的筆記/ }).click();
    await page.getByRole("button", { name: /再複習詞彙/ }).click();
    await expect(page.getByText("冰淇淋", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "取消星號" }).first().click();
    await expect(page.getByRole("button", { name: /再複習詞彙/ })).toHaveCount(0);
  });
});
