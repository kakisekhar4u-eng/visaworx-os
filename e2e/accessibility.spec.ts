import { expect, test } from "@playwright/test";

function relativeLuminance(rgb: number[]) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a: number[], b: number[]) {
  const [l1, l2] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

function parseColor(value: string): number[] {
  const match = value.match(/\d+(\.\d+)?/g);
  return match ? match.slice(0, 3).map(Number) : [0, 0, 0];
}

test.describe("Accessibility", () => {
  test("keyboard navigation reaches header links with a visible focus style", async ({
    page,
  }) => {
    await page.goto("/visaworx");
    await page.keyboard.press("Tab");
    const homeLink = page.getByRole("link", { name: "Visaworx home" });
    await expect(homeLink).toBeFocused();

    const outline = await homeLink.evaluate((el) => {
      const style = getComputedStyle(el);
      return { style: style.outlineStyle, width: style.outlineWidth };
    });
    expect(outline.style).toBe("solid");
    expect(parseFloat(outline.width)).toBeGreaterThanOrEqual(2);

    // Keep tabbing: every focusable element must show a visible outline.
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab");
      const focusedOutline = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const style = getComputedStyle(el);
        return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) };
      });
      if (focusedOutline) {
        expect(focusedOutline.style).toBe("solid");
        expect(focusedOutline.width).toBeGreaterThanOrEqual(2);
      }
    }
  });

  test("mobile menu button exposes expanded state to assistive tech", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/visaworx");
    const toggle = page.getByRole("button", { name: "Toggle navigation" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  test("eyebrow text meets WCAG AA contrast on white", async ({ page }) => {
    await page.goto("/visaworx");
    const eyebrow = page.getByText("Visa intelligence. Human expertise.");
    const color = parseColor(
      await eyebrow.evaluate((el) => getComputedStyle(el).color),
    );
    expect(contrastRatio(color, [255, 255, 255])).toBeGreaterThanOrEqual(4.5);
  });

  test("primary CTA text meets WCAG AA contrast", async ({ page }) => {
    await page.goto("/visaworx");
    const cta = page
      .locator("main")
      .getByRole("link", { name: "Speak to an Expert" })
      .first();
    const { color, background } = await cta.evaluate((el) => {
      const style = getComputedStyle(el);
      return { color: style.color, background: style.backgroundColor };
    });
    expect(contrastRatio(parseColor(color), parseColor(background))).toBeGreaterThanOrEqual(
      4.5,
    );
  });

  test("landmarks and heading structure are present", async ({ page }) => {
    await page.goto("/visaworx");
    await expect(page.locator("header")).toBeVisible();
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
    expect(await page.locator("h1").count()).toBe(1);
  });
});
