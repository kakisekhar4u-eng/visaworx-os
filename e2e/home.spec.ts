import { expect, test } from "@playwright/test";

test.describe("Homepage", () => {
  test("root redirects to /visaworx", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/visaworx$/);
    await expect(
      page.getByRole("heading", { name: /Make the right visa decision/i }),
    ).toBeVisible();
  });

  test("consultation CTA points at the configured destination", async ({ page }) => {
    await page.goto("/visaworx");
    const cta = page.getByRole("link", { name: "Speak to an Expert" }).first();
    await expect(cta).toHaveAttribute("href", /^mailto:support@klartravels\.com/);
  });

  test("states no approval guarantees and consultation-not-application", async ({ page }) => {
    await page.goto("/visaworx");
    await expect(page.getByText("No approval guarantees.", { exact: false })).toBeVisible();
    await expect(
      page.getByText("It is not a visa application", { exact: false }),
    ).toBeVisible();
    await expect(
      page.getByText("Visaworx does not guarantee approval", { exact: false }),
    ).toBeVisible();
  });

  test("never promises guaranteed approval or 100% success", async ({ page }) => {
    await page.goto("/visaworx");
    const text = await page.locator("body").innerText();
    expect(text).not.toMatch(/guaranteed approval/i);
    expect(text).not.toMatch(/100%\s*(success|approval)/i);
    expect(text).not.toMatch(/we guarantee/i);
  });

  test("FAQ disclosures work with the keyboard", async ({ page }) => {
    await page.goto("/visaworx");
    const firstFaq = page.locator("#faq details").first();
    const summary = firstFaq.locator("summary");
    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(firstFaq).toHaveAttribute("open", "");
  });
});
