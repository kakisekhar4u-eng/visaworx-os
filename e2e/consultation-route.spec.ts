import { expect, test } from "@playwright/test";

test.describe("Consultation entry route", () => {
  test("/visaworx/consultation resolves to the consultation section", async ({ page }) => {
    const response = await page.goto("/visaworx/consultation");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveURL(/\/visaworx#consultation$/);
    await expect(page.locator("#consultation")).toBeVisible();
  });

  test("redirect is a proper server redirect, not a 404", async ({ request }) => {
    const response = await request.get("/visaworx/consultation", {
      maxRedirects: 0,
    });
    expect([301, 302, 307, 308]).toContain(response.status());
    expect(response.headers()["location"]).toContain("/visaworx");
  });

  test("preserves recognised contextual entry params", async ({ page }) => {
    await page.goto("/visaworx/consultation?country=Canada&service=student-visa&context=readiness&guide=canada-study");
    await expect(page).toHaveURL(
      /\/visaworx\?country=Canada&service=student-visa&context=readiness&guide=canada-study#consultation$/,
    );
  });

  test("drops unrecognised and oversized query params", async ({ page }) => {
    const longValue = "x".repeat(300);
    await page.goto(
      `/visaworx/consultation?utm_source=spam&email=user%40example.com&country=${longValue}`,
    );
    const url = page.url();
    expect(url).not.toContain("utm_source");
    expect(url).not.toContain("email=");
    expect(url).not.toContain(longValue);
    await expect(page.locator("#consultation")).toBeVisible();
  });

  test("handles hostile query params without script execution", async ({ page }) => {
    let dialogFired = false;
    page.on("dialog", async (dialog) => {
      dialogFired = true;
      await dialog.dismiss();
    });
    await page.goto(
      "/visaworx/consultation?country=%3Cscript%3Ealert(1)%3C%2Fscript%3E",
    );
    await expect(page.locator("#consultation")).toBeVisible();
    expect(dialogFired).toBe(false);
    const html = await page.content();
    expect(html).not.toContain("<script>alert(1)</script>");
  });
});
