// Takes a screenshot of the Grafana dashboard (used in CI; also works locally).
//   GRAFANA_ADMIN_PASSWORD=... node scripts/screenshot.mjs out.png
import { chromium } from "playwright";

const out = process.argv[2] ?? "dashboard.png";
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1600, height: 1000 },
  httpCredentials: { username: "admin", password: process.env.GRAFANA_ADMIN_PASSWORD },
});
await page.goto("http://127.0.0.1:3000/d/starter-overview?orgId=1&from=now-15m&to=now&kiosk", { waitUntil: "networkidle" });
await page.waitForTimeout(5000);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
console.log(`saved ${out}`);
