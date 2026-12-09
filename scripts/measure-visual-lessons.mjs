/* Measures the lesson screen before and after the visual layer.
 *
 *   npm i --no-save puppeteer-core        (dev only; not a runtime dependency)
 *   node scripts/measure-visual-lessons.mjs http://localhost:8899
 *
 * Conditions are identical for both sides: 1440x900, 4x CPU slowdown, 1.6 Mbps
 * down / 750 Kbps up / 150 ms RTT, cache disabled, same machine, back to back.
 * "Before" is the lesson screen on the current site (index.html → Grade 1 →
 * AI & Data Engineering → Unit 1 → Lesson 1 → name gate → explanation).
 * "After" is visual-lessons.html?lesson=programming&scene=1.
 */
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";

const BASE = (process.argv[2] || "http://localhost:8899").replace(/\/$/, "");
const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome";
const THROTTLE = { downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8, latency: 150 };

const OBS = () => {
  window.__m = { lcp: 0, cls: 0, shifts: [] };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__m.cls += e.value; window.__m.shifts.push(e.value); } }).observe({ type: "layout-shift", buffered: true });
};

async function measure(page, url, act) {
  await page.setCacheEnabled(false);
  await page.emulateNetworkConditions(THROTTLE);
  const cdp = await page.target().createCDPSession();
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.evaluateOnNewDocument(OBS);
  await page.evaluate(OBS);
  const t0 = Date.now();
  const extra = act ? await act(page) : {};
  await new Promise((r) => setTimeout(r, 1200));
  const m = await page.evaluate(() => {
    const res = performance.getEntriesByType("resource");
    const bytes = res.reduce((s, r) => s + (r.transferSize || r.encodedBodySize || 0), 0);
    const js = res.filter((r) => r.initiatorType === "script" || /\.js(\?|$)/.test(r.name)).reduce((s, r) => s + (r.transferSize || r.encodedBodySize || 0), 0);
    const fcp = (performance.getEntriesByName("first-contentful-paint")[0] || {}).startTime || 0;
    const long = performance.getEntriesByType("longtask") || [];
    return {
      fcp: Math.round(fcp), lcp: Math.round(window.__m.lcp), cls: +window.__m.cls.toFixed(3),
      requests: res.length + 1, transferKB: Math.round(bytes / 1024), jsKB: Math.round(js / 1024),
      nodes: document.querySelectorAll("*").length, longTasks: long.length,
      longMs: Math.round(long.reduce((s, t) => s + t.duration, 0)),
    };
  });
  return Object.assign(m, { wallMs: Date.now() - t0 }, extra);
}

const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });

/* ---- before: the lesson screen as it ships today ---- */
const p1 = await browser.newPage();
await p1.setViewport({ width: 1440, height: 900 });
const before = await measure(p1, BASE + "/index.html", async (page) => {
  const t = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const s = performance.now();
    window.chooseGrade(1); await sleep(60);
    window.chooseSubject("ai-data-engineering"); await sleep(400);
    window.openUnit(1); await sleep(1200);
    const inp = document.querySelector("#app input");
    if (inp) { inp.value = "student"; inp.dispatchEvent(new Event("input", { bubbles: true })); const b = [...document.querySelectorAll("#app button")].find((x) => /start|ابدأ/i.test(x.innerText)); if (b) b.click(); }
    await sleep(1800);
    const app = document.querySelector("#app");
    return { lessonPaintMs: Math.round(performance.now() - s), svgInLesson: app ? app.querySelectorAll("svg").length : 0, lessonNodes: app ? app.querySelectorAll("*").length : 0 };
  });
  return t;
});
await p1.close();

/* ---- after: the new visual lesson ---- */
const p2 = await browser.newPage();
await p2.setViewport({ width: 1440, height: 900 });
const after = await measure(p2, BASE + "/visual-lessons/visual-lessons.html?lesson=programming&scene=1&lang=en", async (page) => {
  const t = await page.evaluate(() => {
    const app = document.querySelector("#app");
    return { scenePaintMs: Math.round(performance.now()), svgInLesson: app ? app.querySelectorAll("svg").length : 0, lessonNodes: app ? app.querySelectorAll("*").length : 0 };
  });
  return t;
});
await p2.close();
await browser.close();

const rows = [["before (current lesson screen)", before], ["after (visual lesson)", after]];
console.log(JSON.stringify({ conditions: { viewport: "1440x900", cpu: "4x slowdown", network: "1.6Mbps/750Kbps/150ms", cache: "disabled" }, before, after }, null, 2));
writeFileSync("docs/performance-measurements.json", JSON.stringify({ measuredAt: new Date().toISOString(), conditions: { viewport: "1440x900", cpu: "4x slowdown", network: "1.6 Mbps / 750 Kbps / 150 ms", cache: "disabled" }, before, after }, null, 2) + "\n");
for (const [name, m] of rows) console.log(name.padEnd(36), "FCP", m.fcp + "ms", "LCP", m.lcp + "ms", "CLS", m.cls, "JS", m.jsKB + "KB", "reqs", m.requests, "nodes", m.nodes, "longTasks", m.longMs + "ms");
