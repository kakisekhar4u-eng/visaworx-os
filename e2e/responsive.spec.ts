import { expect, test } from "@playwright/test";

const breakpoints = [
  { width: 390, height: 844, mobileNav: true },
  { width: 430, height: 932, mobileNav: true },
  { width: 768, height: 1024, mobileNav: true },
  { width: 1024, height: 768, mobileNav: false },
  { width: 1440, height: 900, mobileNav: false },
];

for (const { width, height, mobileNav } of breakpoints) {
  test.describe(`Viewport ${width}x${height}`, () => {
    test.use({ viewport: { width, height } });

    test("renders without horizontal overflow", async ({ page }) => {
      await page.goto("/visaworx");
      await expect(
        page.getByRole("heading", { name: /Make the right visa decision/i }),
      ).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
    });

    test("shows the right navigation pattern", async ({ page }) => {
      await page.goto("/visaworx");
      const toggle = page.getByRole("button", { name: "Toggle navigation" });
      const desktopNav = page.getByRole("navigation", { name: "Primary navigation" });
      if (mobileNav) {
        await expect(toggle).toBeVisible();
        await expect(desktopNav).toBeHidden();
      } else {
        await expect(toggle).toBeHidden();
        await expect(desktopNav).toBeVisible();
      }
    });

    if (mobileNav) {
      test("mobile menu opens and offers 48px touch targets", async ({ page }) => {
        await page.goto("/visaworx");
        const toggle = page.getByRole("button", { name: "Toggle navigation" });
        await expect(toggle).toHaveAttribute("aria-expanded", "false");

        const toggleBox = await toggle.boundingBox();
        expect(toggleBox!.width).toBeGreaterThanOrEqual(44);
        expect(toggleBox!.height).toBeGreaterThanOrEqual(44);

        await toggle.click();
        await expect(toggle).toHaveAttribute("aria-expanded", "true");

        const menu = page.getByRole("navigation", { name: "Mobile navigation" });
        await expect(menu).toBeVisible();
        for (const link of await menu.getByRole("link").all()) {
          const box = await link.boundingBox();
          expect(box!.height).toBeGreaterThanOrEqual(47);
        }
      });
    }

    test("primary CTA meets the 48px touch-target minimum", async ({ page }) => {
      await page.goto("/visaworx");
      const cta = page
        .locator("main")
        .getByRole("link", { name: "Speak to an Expert" })
        .first();
      const box = await cta.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(47);
    });
  });
}
