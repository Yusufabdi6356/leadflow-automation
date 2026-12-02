import { defineConfig } from "@playwright/test";

// Uses the installed Microsoft Edge. No browser downloads.
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  fullyParallel: false,
  reporter: [["list"]],
  timeout: 60_000,
  use: { baseURL: "http://localhost:3104", channel: "msedge" },
  projects: [
    { name: "mobile", use: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
  ],
  // Two separate server processes from the same build. The separate-instances test sends
  // API calls to 3105 while the pages come from 3104, like two serverless instances.
  webServer: [
    { command: "npm run start", url: "http://localhost:3104", reuseExistingServer: false, timeout: 120_000 },
    { command: "npx next start -p 3105", url: "http://localhost:3105", reuseExistingServer: false, timeout: 120_000 },
  ],
});
