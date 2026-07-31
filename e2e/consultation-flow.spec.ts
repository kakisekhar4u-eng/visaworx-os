import { expect, test, type Page } from "@playwright/test";

const API = "**/api/consultation";

async function fillJourneyToReview(page: Page) {
  await page.goto("/visaworx/consultation");
  await page.getByRole("radio", { name: "Canada" }).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("radio", { name: "Student visas" }).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page
    .getByLabel("Tell us about your situation")
    .fill("I want to study a two-year masters program starting next fall.");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Full name").fill("Asha Rao");
  await page.getByLabel("Email address").fill("asha@example.com");
  await page.getByLabel("Phone number").fill("+91 98765 43210");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Review & consent" })).toBeVisible();
}

test.describe("Consultation flow", () => {
  test("completes the full journey; success only after backend confirms", async ({ page }) => {
    await page.route(API, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, reference: "ABC12345" }),
      }),
    );
    await fillJourneyToReview(page);

    // Review shows what was entered.
    await expect(page.getByText("Canada", { exact: true })).toBeVisible();
    await expect(page.getByText("Student visas", { exact: true })).toBeVisible();
    await expect(page.getByText("asha@example.com", { exact: false })).toBeVisible();

    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Send consultation request" }).click();

    await expect(
      page.getByRole("heading", { name: /consultation request has been received/i }),
    ).toBeVisible();
    await expect(page.getByText("ABC12345")).toBeVisible();
    await expect(page.getByText("not a visa application", { exact: false })).toBeVisible();
  });

  test("shows an honest failure state and allows retry", async ({ page }) => {
    let calls = 0;
    await page.route(API, (route) => {
      calls += 1;
      if (calls === 1) {
        return route.fulfill({
          status: 502,
          contentType: "application/json",
          body: JSON.stringify({ ok: false, error: "delivery_failed" }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, reference: "RETRY001" }),
      });
    });
    await fillJourneyToReview(page);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Send consultation request" }).click();

    const alert = page.getByRole("alert").filter({ hasText: "could not send" });
    await expect(alert).toContainText("could not send");
    await expect(alert).toContainText("support@klartravels.com");
    await expect(
      page.getByRole("heading", { name: /has been received/i }),
    ).toBeHidden();

    await page.getByRole("button", { name: "Send consultation request" }).click();
    await expect(
      page.getByRole("heading", { name: /consultation request has been received/i }),
    ).toBeVisible();
  });

  test("prevents duplicate submits and reuses one request id on retry", async ({ page }) => {
    const requestIds: string[] = [];
    let calls = 0;
    await page.route(API, async (route) => {
      calls += 1;
      requestIds.push(JSON.parse(route.request().postData() ?? "{}").requestId);
      if (calls === 1) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        return route.fulfill({
          status: 502,
          contentType: "application/json",
          body: JSON.stringify({ ok: false }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, reference: "DEDUPE01" }),
      });
    });
    await fillJourneyToReview(page);
    await page.getByRole("checkbox").check();
    const submit = page.getByRole("button", { name: "Send consultation request" });
    await submit.click();
    // While in flight the button is disabled — a second click cannot fire.
    await expect(page.getByRole("button", { name: "Sending…" })).toBeDisabled();
    await expect(page.getByRole("alert")).toBeVisible();
    await submit.click();
    await expect(page.getByRole("heading", { name: /has been received/i })).toBeVisible();
    expect(calls).toBe(2);
    expect(new Set(requestIds).size).toBe(1);
  });

  test("validates required fields step by step", async ({ page }) => {
    await page.goto("/visaworx/consultation");
    const continueButton = page.getByRole("button", { name: "Continue" });

    await continueButton.click();
    await expect(page.getByText("Please choose a destination")).toBeVisible();
    await page.getByRole("radio", { name: "United Kingdom" }).check();
    await continueButton.click();

    await continueButton.click();
    await expect(page.getByText("Please choose the support")).toBeVisible();
    await page.getByRole("radio", { name: "Business visas" }).check();
    await continueButton.click();

    await continueButton.click();
    await expect(page.getByText(/at least 20 characters/)).toBeVisible();
    await page.getByLabel("Tell us about your situation").fill("too short");
    await continueButton.click();
    await expect(page.getByText(/at least 20 characters/)).toBeVisible();
  });

  test("validates email and phone formats", async ({ page }) => {
    await page.goto("/visaworx/consultation");
    await page.getByRole("radio", { name: "Singapore" }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("radio", { name: "Refusal review" }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page
      .getByLabel("Tell us about your situation")
      .fill("My previous visit visa was refused and I want to understand why.");
    await page.getByRole("button", { name: "Continue" }).click();

    await page.getByLabel("Full name").fill("J");
    await page.getByLabel("Email address").fill("not-an-email");
    await page.getByLabel("Phone number").fill("abc");
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page.getByText("Please enter your name.")).toBeVisible();
    await expect(page.getByText("Please enter a valid email address.")).toBeVisible();
    await expect(page.getByText("Please enter a valid phone number.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Contact details" })).toBeVisible();
  });

  test("enforces the summary character limit in the UI", async ({ page }) => {
    await page.goto("/visaworx/consultation");
    await page.getByRole("radio", { name: "Australia" }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("radio", { name: "Documentation review" }).check();
    await page.getByRole("button", { name: "Continue" }).click();

    const summaryField = page.getByLabel("Tell us about your situation");
    await expect(summaryField).toHaveAttribute("maxlength", "600");
    await summaryField.fill("x".repeat(700));
    await expect(page.getByText("600/600 characters")).toBeVisible();
  });

  test("requires consent before submitting", async ({ page }) => {
    let called = false;
    await page.route(API, (route) => {
      called = true;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true }),
      });
    });
    await fillJourneyToReview(page);
    await page.getByRole("button", { name: "Send consultation request" }).click();
    await expect(
      page.getByText("Please confirm you understand this is a consultation request."),
    ).toBeVisible();
    expect(called).toBe(false);
  });

  test("back and edit actions preserve entered data", async ({ page }) => {
    await fillJourneyToReview(page);

    await page.getByRole("button", { name: "Edit destination" }).click();
    await expect(page.getByRole("radio", { name: "Canada" })).toBeChecked();
    await page.getByRole("radio", { name: "Australia" }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("radio", { name: "Student visas" })).toBeChecked();

    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByRole("radio", { name: "Australia" })).toBeChecked();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByLabel("Tell us about your situation")).toHaveValue(
      /masters program/,
    );
  });

  test("moves focus to the step heading when navigating steps", async ({ page }) => {
    await page.goto("/visaworx/consultation");
    await page.getByRole("radio", { name: "Canada" }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    const heading = page.getByRole("heading", { name: "Service" });
    await expect(heading).toBeFocused();
  });
});

test.describe("Contextual entry", () => {
  test("country preselection", async ({ page }) => {
    await page.goto("/visaworx/consultation?country=canada");
    await expect(page.getByRole("radio", { name: "Canada" })).toBeChecked();
  });

  test("service preselection", async ({ page }) => {
    await page.goto("/visaworx/consultation?service=student-visas");
    await expect(page.getByRole("radio", { name: "Canada" })).not.toBeChecked();
    await page.getByRole("radio", { name: "Schengen Area" }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("radio", { name: "Student visas" })).toBeChecked();
  });

  test("readiness context preselects the readiness service and shows a chip", async ({
    page,
  }) => {
    await page.goto("/visaworx/consultation?context=readiness");
    await expect(page.getByText("Visa readiness review").first()).toBeVisible();
    await page.getByRole("radio", { name: "United States" }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("radio", { name: "Visa readiness review" })).toBeChecked();
  });

  test("guide context shows where the visitor came from", async ({ page }) => {
    await page.goto("/visaworx/consultation?guide=refusal-insights");
    await expect(page.getByText("Coming from: Refusal insights")).toBeVisible();
  });

  test("invalid query parameters are ignored gracefully", async ({ page }) => {
    await page.goto(
      "/visaworx/consultation?country=mars&service=%3Cscript%3E&context=bogus&guide=" +
        "x".repeat(300),
    );
    await expect(page.getByRole("heading", { name: "Destination" })).toBeVisible();
    for (const radio of await page.getByRole("radio").all()) {
      await expect(radio).not.toBeChecked();
    }
  });

  test("homepage cards deep-link into the flow", async ({ page }) => {
    await page.goto("/visaworx");
    await page.getByRole("link", { name: "Start a consultation about Canada" }).click();
    await expect(page).toHaveURL(/\/visaworx\/consultation\?country=canada$/);
    await expect(page.getByRole("radio", { name: "Canada" })).toBeChecked();
  });
});

test.describe("Privacy", () => {
  test("no personal data in the URL, browser storage, or cookies after submit", async ({
    page,
  }) => {
    await page.route(API, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, reference: "PRIV0001" }),
      }),
    );
    await fillJourneyToReview(page);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Send consultation request" }).click();
    await expect(page.getByRole("heading", { name: /has been received/i })).toBeVisible();

    expect(page.url()).not.toMatch(/asha|example\.com|98765/i);
    const storage = await page.evaluate(() => ({
      local: localStorage.length,
      session: sessionStorage.length,
      cookies: document.cookie,
    }));
    expect(storage.local).toBe(0);
    expect(storage.session).toBe(0);
    expect(storage.cookies).toBe("");
  });
});

test.describe("Consultation API", () => {
  test("rejects invalid payloads", async ({ request }) => {
    const response = await request.post("/api/consultation", {
      data: { name: "x" },
    });
    expect(response.status()).toBe(400);
    expect((await response.json()).ok).toBe(false);
  });

  test("fails honestly when no delivery destination is configured", async ({ request }) => {
    const response = await request.post("/api/consultation", {
      data: {
        requestId: "6f9619ff-8b86-4d01-b42d-00cf4fc964ff",
        country: "canada",
        service: "student-visas",
        summary: "A valid summary that is well over twenty characters long.",
        name: "Asha Rao",
        email: "asha@example.com",
        phone: "+91 98765 43210",
        consent: true,
      },
    });
    // The test server has no CONSULTATION_WEBHOOK_URL: the API must refuse to
    // fake success.
    expect(response.status()).toBe(503);
    expect((await response.json()).ok).toBe(false);
  });
});

test.describe("Consultation flow on mobile (390px)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("journey works with 48px touch targets and no overflow", async ({ page }) => {
    await page.route(API, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, reference: "MOBILE01" }),
      }),
    );
    await page.goto("/visaworx/consultation");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    for (const option of await page.locator("label").all()) {
      const box = await option.boundingBox();
      if (box) expect(box.height).toBeGreaterThanOrEqual(47);
    }

    await fillJourneyToReview(page);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Send consultation request" }).click();
    await expect(page.getByRole("heading", { name: /has been received/i })).toBeVisible();
  });
});
