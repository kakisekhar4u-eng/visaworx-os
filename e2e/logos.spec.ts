import { expect, test, type Locator } from "@playwright/test";

const VISAWORX_RATIO = 1881 / 836;
const KLAR_RATIO = 1320 / 624;

async function expectHealthyLogo(img: Locator, expectedRatio: number) {
  await img.scrollIntoViewIfNeeded();
  await expect(img).toBeVisible();
  // Lazy-loaded images may still be fetching when first evaluated.
  await expect
    .poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(0);

  const info = await img.evaluate((el: HTMLImageElement) => ({
    naturalWidth: el.naturalWidth,
    naturalHeight: el.naturalHeight,
    renderedWidth: el.getBoundingClientRect().width,
    renderedHeight: el.getBoundingClientRect().height,
    filter: getComputedStyle(el).filter,
  }));

  // The file actually loaded (a broken image has naturalWidth 0).
  expect(info.naturalWidth).toBeGreaterThan(0);
  // Rendered without distortion: on-screen aspect matches the supplied file.
  const renderedRatio = info.renderedWidth / info.renderedHeight;
  expect(Math.abs(renderedRatio - expectedRatio)).toBeLessThan(0.1);
  // ADR-005: the supplied artwork must not be restyled with CSS filters.
  expect(info.filter).toBe("none");
}

async function expectNotSolidRectangle(img: Locator) {
  const uniqueColors = await img.evaluate((el: HTMLImageElement) => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (!ctx) return -1;
    ctx.drawImage(el, 0, 0, 64, 64);
    const data = ctx.getImageData(0, 0, 64, 64).data;
    const colors = new Set<string>();
    for (let i = 0; i < data.length; i += 4) {
      colors.add(`${data[i]},${data[i + 1]},${data[i + 2]},${data[i + 3]}`);
    }
    return colors.size;
  });
  expect(uniqueColors).toBeGreaterThan(8);
}

test.describe("Brand logos", () => {
  test("header Visaworx logo loads, undistorted and unfiltered", async ({ page }) => {
    await page.goto("/visaworx");
    const logo = page.locator("header").getByAltText("Visaworx");
    await expectHealthyLogo(logo, VISAWORX_RATIO);
    await expectNotSolidRectangle(logo);
  });

  test("footer Visaworx logo is not a blank rectangle", async ({ page }) => {
    await page.goto("/visaworx");
    const logo = page.locator("footer").getByAltText("Visaworx");
    await expectHealthyLogo(logo, VISAWORX_RATIO);
    await expectNotSolidRectangle(logo);
  });

  test("original Klar Travels logo is present and healthy", async ({ page }) => {
    await page.goto("/visaworx");
    const logo = page.locator("footer").getByAltText("Klar Travels");
    await expectHealthyLogo(logo, KLAR_RATIO);
    await expectNotSolidRectangle(logo);
  });
});
