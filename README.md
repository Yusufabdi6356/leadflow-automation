# LeadFlow

**Live demo:** https://lead-automation-two-steel.vercel.app (demo mode, made-up data)

![One lead run shown step by step with input and output JSON](proof/desktop-05-execution.png)

> **Design direction.** A transit line map for leads: each pipeline step is a station on a petrol line (#0d5c6b) over cool grey paper (#eceff0), and amber (#f2b134) is reserved for hot leads.
> **Type:** Barlow Condensed for headings, Barlow for body, JetBrains Mono only inside JSON panels. Scale runs from 13px to 56px, roughly a major third.
> **Spacing and radius:** a 4px Tailwind spacing grid, radius 3 / 6 / 10px (badge / control / panel). Red appears only on failures.

LeadFlow is a lead capture and routing automation for a made-up studio, Kestrel & Fig. A public enquiry form posts to a seven-step pipeline. Every run is logged step by step, n8n style, with its timing and the JSON that went in and out of each step.

Kestrel & Fig, its staff, and every sample lead are fictional.

## Features

- **Lead form** (`/`) with name, email, company, budget range and message. Errors come back per field from the server, and a hidden honeypot field catches bots.
- **Pipeline** (`lib/pipeline/`), run on every submit:
  1. **Validate** with a zod schema.
  2. **Dedupe by email.** Case and `+tags` are ignored, so `Priya+site@Tidewater.example` matches `priya@tidewater.example`.
  3. **Enrich.** Company domain from the email, free-mail and disposable-inbox detection, company/domain match, plus TLD and name hints for region and industry. No network calls.
  4. **Classify** into category, priority and a one-line summary. Demo mode uses keyword rules. Live mode uses Claude structured output (`claude-opus-5-5`, `output_config.format` with a zod schema). `stop_reason` is checked, including `refusal`, before any content is read. If Claude fails, the step falls back to the rules and the execution says so.
  5. **Score and route** with additive point rules (every point is listed in the step output), then a hot / warm / cold tier and a desk owner. Spam is logged but never routed.
  6. **Append to sheet.** Demo: in-memory sheet. Live: Google Sheets API `values:append`, authenticated with a service-account JWT signed locally (no Google SDK).
  7. **Notify** with a Slack Block Kit message. Demo: the notification log. Live: a Slack incoming webhook, with an optional second webhook for hot leads only.
- **Executions** (`/executions`, `/executions/[id]`): every run, its status, the per-step route line, and collapsible input/output JSON for each step. Runs that stop early (invalid input, duplicate) show exactly where they stopped.
- **Sheet** (`/sheet`): the sheet rows, newest first, linked back to their execution.
- **Notifications** (`/notifications`): a Slack-style preview of each alert plus the exact webhook payload.
- **Seed data**: 12 sample leads run through the pipeline at startup. One is a duplicate and one is an invalid webhook call, so both stop states are visible. A **Send test lead** button runs a random made-up lead.

## Run it

```bash
npm install
npm run dev          # http://localhost:3104
npm test             # Vitest unit tests
npm run build
npm run test:e2e     # Playwright in installed Microsoft Edge; needs `npm run build` first
```

The e2e config starts `npm run start` on port 3104 and uses `channel: 'msedge'`. It does not download browsers.

## Demo mode and live mode

Demo mode is the default and needs no keys. Every step runs on its local adapter.

Live mode turns on when `LEADFLOW_MODE=live`. Each integration then goes live on its own once its variables are set; any integration missing a variable stays on its demo adapter. The footer of every page shows which adapter each step is using. Seed data always runs on the demo adapters, so starting the app never calls an outside service.

| Variable | Used by |
|---|---|
| `LEADFLOW_MODE` | `demo` (default) or `live` |
| `ANTHROPIC_API_KEY` | Classify step (Claude) |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_SHEET_ID`, `GOOGLE_SHEET_TAB` | Sheet step. Share the sheet with the service account as an editor. |
| `SLACK_WEBHOOK_URL`, `SLACK_WEBHOOK_URL_HOT` (optional) | Notify step |

Copy `.env.example` to `.env.local` and fill in what you need. The example file holds placeholders only.

**Where demo state lives.** The server keeps no submissions. Every server instance builds the same 12 seeded runs from `lib/seed.ts`, and every API call is self-contained:

1. The browser sends the lead plus a small ledger: the dedupe index (normalized email to lead ID) of the runs it made, and the highest lead and execution numbers it holds.
2. The API runs the pipeline against seed + ledger and returns the full execution, the sheet row and the alert.
3. The browser stores them in `localStorage` (`lib/demoState.ts`), and the Executions, Sheet and Notifications pages merge them with the seeded data.

So it works on Vercel, where the API route and the pages can run in different function instances, with no database and no extra service. The trade-offs:

- Demo runs belong to the browser that made them. They do not show up on another device, and clearing site data (or **Clear my runs** on the Executions page) removes them. Seeded runs always show.
- The ledger comes from the browser, so the server treats it as untrusted: it keeps at most 500 well-formed entries, and seeded entries always win. A visitor can only affect their own demo.
- In live mode the integrations work as before (Claude, Google Sheets append, Slack). The Google Sheet is the durable shared record. Dedupe still uses the seed data plus this browser's ledger, so it will not catch a repeat email sent from a different browser. A shared dedupe would need to read the sheet's email column first; that is not built.

Webhook callers can still POST a plain lead object to `/api/leads`. The form sends `{ "lead": {...}, "ledger": {...} }`.

## Tests and proof

- `tests/steps.test.ts`: one block per pipeline step, including the Claude adapter against a stubbed client (refusal and `max_tokens` paths), JWT signing verified with a generated RSA key, and the Google Sheets and Slack adapters against a stubbed `fetch`.
- `tests/pipeline.test.ts`: the full run, duplicate stop, validation stop, spam path, Claude-refusal fallback, sheet failure, the 12 seed leads, and demo/live switching.
- `tests/store.test.ts`: the server keeps no state between requests. After resetting the server store between requests (standing in for a new instance), dedupe and ID numbering still carry on from the browser ledger. The ledger parser drops malformed entries, and a forged ledger cannot rename a seeded lead.
- `e2e/instances.spec.ts`: Playwright starts two `next start` processes from the same build (3104 and 3105) and sends every `/api/*` call from the page to 3105, while all pages load from 3104. Form submit, execution page (full reload), sheet row, notification, duplicate stop and Send test lead all work, and the test asserts that all API calls went to 3105.
- `e2e/flow.spec.ts`: at 375x812 and 1440x900, submit the form (empty first, to see field errors), open the execution, find the sheet row and the notification, resubmit to hit the duplicate stop, use the mobile menu and the Send test lead button, and check that no page scrolls sideways.

Output is saved in `proof/`: `build-output.txt`, `vitest-output.txt`, `playwright-output.txt`, and the screenshots below.

### Screenshots (`proof/`, each at `mobile-` 375x812 and `desktop-` 1440x900, full page)

| File suffix | Shows |
|---|---|
| `01-home` | Lead form and the step overview |
| `02-menu-open` | Mobile menu open (mobile only) |
| `03-form-errors` | Empty submit with server field errors |
| `04-form-success` | Result card after a hot lead is accepted |
| `05-execution` | That execution: route line and step JSON |
| `06-sheet` | Sheet with the new row |
| `07-notifications` | Alert preview with the webhook payload open |
| `08-duplicate` | Same email again, stopped at dedupe |
| `09-executions` | Execution list |
| `10-test-lead-execution` | Execution opened by Send test lead |
| `11-seed-duplicate` | Seeded duplicate run, stopped at dedupe |
| `12-separate-instances` | Test-lead execution after a full reload, with the API served by a second server instance |

## Not verified

- **Live integrations were not called.** The Claude, Google Sheets and Slack adapters are covered by unit tests with stubbed clients only. No real API key, spreadsheet or webhook was used.
- **No n8n export.** The optional `n8n/leadflow.json` was left out because I could not import it into a running n8n to confirm it is valid.
- Screen reader testing was not done. Keyboard focus styles, labels, `aria-invalid` and live regions are in place but were only checked in code and through Playwright's role-based selectors.

## Stack

Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS 4, zod, lucide-react, the Anthropic TypeScript SDK, Vitest, Playwright.
