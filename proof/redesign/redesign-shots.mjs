// Screenshots + overflow + click checks for the LeadFlow redesign.
// Usage: node redesign-shots.mjs <projectDir>
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";

const project = process.argv[2];
const require = createRequire(path.join(project, "package.json"));
const { chromium } = require("playwright");

const BASE = "http://localhost:3104";
const OUT = path.join(project, "proof", "redesign");
fs.mkdirSync(OUT, { recursive: true });
const log = [];
const note = (s) => { console.log(s); log.push(s); };

async function settle(page) {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))));
}
async function overflow(page, label, width) {
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  const ok = sw <= width;
  note(`${ok ? "PASS" : "FAIL"} overflow ${label}: scrollWidth=${sw} viewport=${width}`);
  return ok;
}
async function shot(page, name, fullPage = true) {
  await settle(page);
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, fullPage, animations: "disabled" });
  note(`shot ${file}`);
}

const browser = await chromium.launch({ channel: "msedge" });
let failures = 0;
for (const [tag, width, height, mobile] of [["375", 375, 812, true], ["1440", 1440, 900, false]]) {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  // Home
  await page.goto(BASE + "/");
  if (!(await overflow(page, `${tag} home`, width))) failures++;
  await shot(page, `${tag}-01-home`);

  // Nav: click every menu item once
  for (const label of ["Executions", "Sheet", "Notifications", "Lead form"]) {
    if (mobile) {
      await page.getByRole("button", { name: "Open menu" }).click();
      await page.locator("#mobile-nav").waitFor();
      if (label === "Executions") await shot(page, `${tag}-02-menu-open`, false);
      await page.locator("#mobile-nav").getByRole("link", { name: label }).click();
    } else {
      await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: label }).click();
    }
    const target = { Executions: "/executions", Sheet: "/sheet", Notifications: "/notifications", "Lead form": "/" }[label];
    await page.waitForURL((u) => new URL(u).pathname === target);
    await page.locator(`[aria-current="page"]`).filter({ hasText: label }).first().waitFor({ state: "attached" });
    const current = await page.locator('[aria-current="page"]').first().textContent().catch(() => null);
    note(`nav click "${label}" -> ${new URL(page.url()).pathname} (active: ${current})`);
  }
  if (mobile) {
    // Escape closes the menu
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.keyboard.press("Escape");
    note(`menu closes on Escape: ${(await page.locator("#mobile-nav").count()) === 0}`);
  }

  // Form: empty submit (errors), budget chips, then a real submit
  await page.goto(BASE + "/");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await page.getByText("Pick a budget range.").waitFor();
  await shot(page, `${tag}-03-form-errors`);
  for (const b of ["Under $5k", "$5k to $15k", "$15k to $50k", "Not sure yet", "$50k or more"]) await page.getByText(b, { exact: true }).click();
  const email = `redesign.${tag}.${Date.now()}@quillmarsh.example`;
  await page.getByLabel("Your name").fill("Nadia Ferreira");
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel(/Company/).fill("Quillmarsh Logistics");
  await page.getByLabel("What do you need?").fill(
    "Our dispatch team retypes orders from email into our TMS. We want an AI workflow that extracts them automatically. Deadline is next month.",
  );
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await page.getByTestId("run-result").getByText(/Enquiry received as LF-/).waitFor();
  if (!(await overflow(page, `${tag} form success`, width))) failures++;
  await shot(page, `${tag}-04-form-success`);

  // Send test lead -> execution detail
  await page.getByRole("button", { name: "Send test lead" }).click();
  await page.waitForURL(/\/executions\/\d+$/, { timeout: 15000 });
  await page.locator("#step-notify summary").waitFor();
  if (!(await overflow(page, `${tag} execution detail`, width))) failures++;
  await shot(page, `${tag}-05-execution-detail`);
  // flow node link + collapse a panel
  const flowLink = page.locator(`a[href="#step-score"]:visible`).first();
  await flowLink.click();
  note(`flow node click -> hash ${new URL(page.url()).hash}`);
  await page.locator("#step-validate summary").click();
  note(`validate panel collapsed: ${!(await page.locator("#step-validate").evaluate((d) => d.open))}`);
  if (!mobile) {
    const region = await page.getByRole("region", { name: "Pipeline flow" }).evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
    note(`desktop flow container scrollWidth=${region.sw} clientWidth=${region.cw}`);
  }
  // detail links
  await page.getByRole("link", { name: /in the sheet/ }).click();
  await page.waitForURL(/\/sheet$/);
  if (!(await overflow(page, `${tag} sheet`, width))) failures++;
  await shot(page, `${tag}-06-sheet`);

  await page.goto(BASE + "/notifications");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
  const first = page.locator("li[data-lead-id]").first();
  await first.getByText("Webhook payload").click();
  await first.getByLabel("POST body JSON").waitFor();
  if (!(await overflow(page, `${tag} notifications`, width))) failures++;
  await shot(page, `${tag}-07-notifications`);

  await page.goto(BASE + "/executions");
  if (!(await overflow(page, `${tag} executions list`, width))) failures++;
  await shot(page, `${tag}-08-executions`);

  // Seeded stopped runs
  await page.goto(BASE + "/executions/12");
  await page.getByText("Validation failed on").waitFor();
  if (!(await overflow(page, `${tag} seeded invalid run #12`, width))) failures++;
  await shot(page, `${tag}-09-stopped-validation`);

  // Failed-step rendering: no seeded run has an error, so a copy of this browser's
  // own test run is edited in localStorage to mark Notify as failed (fixture only).
  await page.evaluate(() => {
    const st = JSON.parse(localStorage.getItem("leadflow-demo-v1"));
    const e = structuredClone(st.executions[0]);
    e.id = 99001;
    e.status = "error";
    e.statusReason = "Notify failed: Slack webhook returned HTTP 500.";
    const n = e.steps.find((s) => s.key === "notify");
    n.status = "error"; n.output = null; n.error = "Slack webhook returned HTTP 500."; n.adapter = "slack";
    st.executions.unshift(e);
    localStorage.setItem("leadflow-demo-v1", JSON.stringify(st));
  });
  await page.goto(BASE + "/executions/99001");
  await page.locator("#step-notify summary").waitFor();
  await page.getByText("Slack webhook returned HTTP 500.", { exact: true }).waitFor();
  if (!(await overflow(page, `${tag} failed-step fixture`, width))) failures++;
  await shot(page, `${tag}-10-failed-step-fixture`);

  // Clear my runs button
  await page.goto(BASE + "/executions");
  await page.getByRole("button", { name: /Clear my runs/ }).click();
  note(`clear my runs removed button: ${(await page.getByRole("button", { name: /Clear my runs/ }).count()) === 0}`);

  // Pressed state of the primary button
  await page.goto(BASE + "/");
  const btn = page.getByRole("button", { name: "Send test lead" });
  const before = await btn.evaluate((el) => getComputedStyle(el).boxShadow);
  await btn.hover();
  await page.mouse.down();
  await page.waitForTimeout(250);
  const pressed = await btn.evaluate((el) => ({ shadow: getComputedStyle(el).boxShadow, transform: getComputedStyle(el).transform }));
  await page.mouse.move(0, 0);
  await page.mouse.up();
  note(`button shadow at rest: ${before}; pressed: ${pressed.shadow} transform ${pressed.transform}`);

  // Focus ring
  await page.goto(BASE + "/");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const focus = await page.evaluate(() => { const el = document.activeElement; const cs = getComputedStyle(el); return `${el.tagName} "${el.textContent.trim().slice(0, 20)}" outline ${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor} offset ${cs.outlineOffset}`; });
  note(`focus after 2 tabs: ${focus}`);

  note(`${tag} console/page errors: ${errors.length ? errors.join(" | ") : "none"}`);
  await ctx.close();
}

// Reduced motion: animations should be near zero length
const rctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
const rp = await rctx.newPage();
await rp.goto(BASE + "/executions/1");
const dur = await rp.locator(".animate-station").first().evaluate((el) => getComputedStyle(el).animationDuration);
note(`reduced motion animation-duration on flow nodes: ${dur}`);
await rctx.close();

await browser.close();
fs.writeFileSync(path.join(OUT, "checks.txt"), log.join("\n") + "\n");
note(`overflow failures: ${failures}`);
process.exit(failures ? 1 : 0);
