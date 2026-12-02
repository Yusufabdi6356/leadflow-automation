import { expect, test, type Page } from "@playwright/test";

async function shot(page: Page, name: string, fullPage = true) {
  // Let the route-line entrance animation finish so the screenshot shows the end state.
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))));
  await page.screenshot({ path: `proof/${test.info().project.name}-${name}.png`, fullPage, animations: "disabled" });
}

async function noSideScroll(page: Page) {
  // Compare with the configured viewport: mobile emulation widens the layout viewport to fit overflowing content.
  const width = page.viewportSize()!.width;
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth, "page should not scroll sideways").toBeLessThanOrEqual(width);
}

test("form submit -> execution -> sheet row -> notification", async ({ page }, info) => {
  const mobile = info.project.name === "mobile";
  const email = `nadia.${info.project.name}.${Date.now()}@quillmarsh.example`;

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Tell us what you want built" })).toBeVisible();
  await noSideScroll(page);
  await shot(page, "01-home");

  if (mobile) {
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.locator("#mobile-nav")).toBeVisible();
    await shot(page, "02-menu-open", false);
    await page.locator("#mobile-nav").getByRole("link", { name: "Executions" }).click();
    await expect(page).toHaveURL(/\/executions$/);
    await expect(page.locator("#mobile-nav")).toHaveCount(0);
    await page.goto("/");
  }

  // Empty submit shows server-side field errors.
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByText("Pick a budget range.")).toBeVisible();
  await expect(page.locator("#name")).toHaveAttribute("aria-invalid", "true");
  await shot(page, "03-form-errors");

  await page.getByLabel("Your name").fill("Nadia Ferreira");
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel(/Company/).fill("Quillmarsh Logistics");
  await page.getByText("$50k or more").click();
  await page.getByLabel("What do you need?").fill(
    "Our dispatch team retypes orders from email into our TMS. We want an AI workflow that extracts them automatically. Deadline is next month.",
  );
  await page.getByRole("button", { name: "Send enquiry" }).click();
  const result = page.getByTestId("run-result");
  await expect(result).toContainText("Enquiry received as LF-");
  const leadId = (await result.locator("p").first().textContent())!.match(/LF-\d+/)![0];
  await shot(page, "04-form-success");

  // Execution view
  await result.getByRole("link", { name: /Open execution/ }).click();
  await expect(page).toHaveURL(/\/executions\/\d+$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Nadia Ferreira");
  for (const step of ["Form webhook", "Validate", "Dedupe by email", "Enrich", "Classify", "Score and route", "Append to sheet", "Notify"]) {
    await expect(page.locator("details summary", { hasText: step })).toContainText("Success");
  }
  await expect(page.locator("#step-enrich")).toContainText("quillmarsh.example");
  await page.locator("#step-validate summary").click(); // collapse one panel
  await expect(page.locator("#step-validate")).not.toHaveAttribute("open", "");
  await noSideScroll(page);
  await shot(page, "05-execution");

  // Sheet row
  await page.getByRole("link", { name: `Row ${leadId} in the sheet` }).click();
  await expect(page).toHaveURL(/\/sheet$/);
  const row = page.locator(`tr[data-lead-id="${leadId}"]`);
  await expect(row).toContainText(email);
  await expect(row).toContainText("Automation desk");
  await noSideScroll(page);
  await shot(page, "06-sheet");

  // Notification
  await page.goto("/notifications");
  const note = page.locator(`li[data-lead-id="${leadId}"]`);
  await expect(note).toContainText("Nadia Ferreira");
  await expect(note).toContainText("#leads-automation".replace("#", ""));
  await note.getByText("Webhook payload").click();
  await expect(note.getByLabel("POST body JSON")).toBeVisible();
  await noSideScroll(page);
  await shot(page, "07-notifications");

  // Duplicate submit stops at dedupe
  await page.goto("/");
  await page.getByLabel("Your name").fill("Nadia Ferreira");
  await page.getByLabel("Work email").fill(email.toUpperCase());
  await page.getByText("$50k or more").click();
  await page.getByLabel("What do you need?").fill("Following up on my earlier message about the dispatch workflow.");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByTestId("run-result")).toContainText(`Duplicate of ${leadId}`);
  await noSideScroll(page);
  await shot(page, "08-duplicate");
});

test("executions list and the Send test lead button", async ({ page }) => {
  await page.goto("/executions");
  await expect(page.getByRole("heading", { name: "Executions" })).toBeVisible();
  await noSideScroll(page);
  await shot(page, "09-executions");
  await page.getByRole("button", { name: "Send test lead" }).click();
  await expect(page).toHaveURL(/\/executions\/\d+$/, { timeout: 15_000 });
  await expect(page.locator("#step-notify summary")).toContainText("Success");
  await noSideScroll(page);
  await shot(page, "10-test-lead-execution");
});

test("seeded duplicate and invalid runs show where they stopped", async ({ page }) => {
  await page.goto("/executions/12");
  await expect(page.getByText("Validation failed on")).toBeVisible();
  await expect(page.locator("#step-dedupe summary")).toContainText("Skipped");
  await page.goto("/executions/9");
  await expect(page.getByText("Duplicate of LF-0001").first()).toBeVisible();
  await noSideScroll(page);
  await shot(page, "11-seed-duplicate");
  await page.goto("/executions/9999");
  await expect(page.getByRole("heading", { name: "Nothing at this stop" })).toBeVisible();
});
