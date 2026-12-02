import { expect, test } from "@playwright/test";

/**
 * Simulates Vercel, where the API route and the pages can run in different
 * function instances: every /api/* call from the page is sent to a second
 * server process (port 3105), so the server that renders the pages (3104)
 * never sees the POST. The pages must still show the run.
 */
test("pages work when the API runs on a different server instance", async ({ page }, info) => {
  const apiCalls: string[] = [];
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    url.port = "3105";
    apiCalls.push(url.toString());
    await route.continue({ url: url.toString() });
  });

  const email = `ines.${info.project.name}.${Date.now()}@larchfield.example`;
  await page.goto("/");
  await page.getByLabel("Your name").fill("Ines Larch");
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel(/Company/).fill("Larchfield Clinics");
  await page.getByText("$15k to $50k").click();
  await page.getByLabel("What do you need?").fill("We want patient reminders and intake forms automated across our three clinics before spring.");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  const result = page.getByTestId("run-result");
  await expect(result).toContainText("Enquiry received as LF-");
  const leadId = (await result.locator("p").first().textContent())!.match(/LF-\d+/)![0];
  const execLink = result.getByRole("link", { name: /Open execution/ });
  const execPath = await execLink.getAttribute("href");

  // Full page loads (not client navigation) so each page is rendered fresh by 3104.
  await page.goto(execPath!);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Ines Larch");
  await expect(page.locator("#step-notify summary")).toContainText("Success");

  await page.goto("/sheet");
  await expect(page.locator(`tr[data-lead-id="${leadId}"]`)).toContainText(email);
  await expect(page.locator('tr[data-lead-id="LF-0001"]')).toContainText("Priya Nandakumar"); // seeded rows still there

  await page.goto("/notifications");
  await expect(page.locator(`li[data-lead-id="${leadId}"]`)).toContainText("Ines Larch");

  await page.goto("/executions");
  await expect(page.getByRole("link", { name: execPath!.replace("/executions/", "#") }).first()).toBeVisible();

  // Dedupe across instances: the same email again stops at dedupe.
  await page.goto("/");
  await page.getByLabel("Your name").fill("Ines Larch");
  await page.getByLabel("Work email").fill(email.toUpperCase());
  await page.getByText("$15k to $50k").click();
  await page.getByLabel("What do you need?").fill("Following up on the reminders project from earlier today.");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByTestId("run-result")).toContainText(`Duplicate of ${leadId}`);

  // Send test lead, then a full reload of its execution page.
  await page.goto("/executions");
  await page.getByRole("button", { name: "Send test lead" }).click();
  await expect(page).toHaveURL(/\/executions\/\d+$/, { timeout: 15_000 });
  await page.reload();
  await expect(page.locator("#step-notify summary")).toContainText("Success");
  await page.screenshot({ path: `proof/${info.project.name}-12-separate-instances.png`, fullPage: true, animations: "disabled" });

  expect(apiCalls.length).toBe(3);
  expect(apiCalls.every((u) => u.includes(":3105/"))).toBe(true);

  // Clearing local runs leaves only the seeded data.
  await page.goto("/executions");
  await page.getByRole("button", { name: /Clear my runs/ }).click();
  await expect(page.getByRole("button", { name: /Clear my runs/ })).toHaveCount(0);
  await page.goto(execPath!);
  await expect(page.getByRole("heading", { name: "Nothing at this stop" })).toBeVisible();
});
