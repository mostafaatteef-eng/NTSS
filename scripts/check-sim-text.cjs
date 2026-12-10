#!/usr/bin/env node
/* Measure the smallest rendered text inside every simulator.
 *
 * The page-level checker measures the static diagrams; the sims draw their own
 * SVG on a fixed viewBox, so their text is scaled by the host width and can fall
 * far below the 11px floor while the page checker still reports zero offenders.
 *
 * For each sim scene it opens the real lesson page at 320, 390 and 1200 CSS px,
 * in both languages, walks every <text> node inside the sim, converts its
 * font-size to real device pixels through the SVG screen CTM, and fails when the
 * smallest one is under 11px.
 *
 * Usage:
 *   BASE=http://127.0.0.1:8080 node scripts/check-sim-text.cjs
 *   BASE=... node scripts/check-sim-text.cjs --only er,factory
 */
/* resolved from an absolute path on purpose: a node_modules symlink inside the
   repo would be a broken link in every other clone */
const { chromium } = require(process.env.PLAYWRIGHT || "/tmp/ntss-probe/node_modules/playwright");

const BASE = process.env.BASE || "http://127.0.0.1:8080";
const FLOOR = 11;
const WIDTHS = [320, 390, 1200];
const LANGS = ["ar", "en"];

/* every scene that draws a live SVG, worst-first is the fix order, not this list */
const SIMS = [
  ["databases", 2, "er"],
  ["industrial-ai", 3, "factory"],
  ["statistics", 2, "stats-mean"],
  ["statistics", 3, "stats-test"],
  ["mathematics", 3, "gradient"],
  ["mathematics", 2, "vectors"],
  ["programming", 1, "memory"],
  ["programming", 2, "flow"],
  ["programming", 3, "loops"],
  ["databases", 3, "sql"],
];

const arg = process.argv.indexOf("--only");
const only = arg > -1 ? String(process.argv[arg + 1] || "").split(",").map((s) => s.trim()).filter(Boolean) : null;
const scenes = only ? SIMS.filter((s) => only.includes(s[2])) : SIMS;

(async () => {
  const browser = await chromium.launch();
  const rows = [];
  let failures = 0;
  for (const width of WIDTHS) {
    for (const lang of LANGS) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      for (const [lesson, scene, name] of scenes) {
        await page.goto(BASE + "/visual-lessons/visual-lessons.html?lesson=" + lesson + "&scene=" + scene + "&lang=" + lang, { waitUntil: "networkidle" });
        await page.waitForTimeout(250);
        const r = await page.evaluate(() => {
          const svg = document.querySelector(".vl-figure");
          if (!svg) {
            /* sims that draw an HTML table instead of an SVG: measure the
               computed font-size of every text-bearing cell, not nothing */
            /* the sim's own container only: "main" pulled the lesson caption in and
               reported page chrome as sim text */
            const host = document.querySelector(".vl-sim") || document.querySelector(".vl-table-wrap");
            if (!host) return null;
            const out = [];
            host.querySelectorAll("td, th, caption, small, b, p, label").forEach((n) => {
              if (!n.textContent.trim()) return;
              const box = n.getBoundingClientRect();
              if (!box.width || !box.height) return;
              out.push({ px: Math.round(parseFloat(getComputedStyle(n).fontSize) * 100) / 100, units: 0, text: n.textContent.trim().slice(0, 34), visible: true });
            });
            return out.length ? { host: Math.round(host.getBoundingClientRect().width), vb: 0, texts: out } : null;
          }
          const host = svg.parentElement;
          const out = [];
          svg.querySelectorAll("text").forEach((t) => {
            const ctm = t.getScreenCTM();
            if (!ctm) return;
            const fs = parseFloat(getComputedStyle(t).fontSize) || 0;
            const px = fs * ctm.a;
            const box = t.getBoundingClientRect();
            out.push({ px: Math.round(px * 100) / 100, units: Math.round(fs * 10) / 10, text: (t.textContent || "").trim().slice(0, 34), visible: box.width > 0 && box.height > 0 });
          });
          return { host: Math.round(host.getBoundingClientRect().width), vb: Math.round(svg.viewBox.baseVal.width), texts: out };
        });
        if (!r || !r.texts.length) { rows.push({ name, width, lang, px: null, note: "no text" }); continue; }
        const visible = r.texts.filter((t) => t.visible);
        const worst = (visible.length ? visible : r.texts).reduce((a, b) => (b.px < a.px ? b : a));
        const bad = worst.px < FLOOR;
        if (bad) failures++;
        rows.push({ name, width, lang, host: r.host, vb: r.vb, px: worst.px, units: worst.units, text: worst.text, bad });
      }
      if (errors.length) console.log("page errors at " + width + "/" + lang + ": " + JSON.stringify(errors.slice(0, 2)));
      await page.close();
    }
  }
  await browser.close();

  console.log("\n sim            width lang  host  viewBox  smallest  units  text");
  for (const r of rows) {
    if (r.px === null) { console.log(" " + r.name.padEnd(14) + String(r.width).padStart(5) + "  " + r.lang + "   " + r.note); continue; }
    console.log(
      " " + (r.bad ? "x" : " ") + " " + r.name.padEnd(13) + String(r.width).padStart(5) + "  " + r.lang +
      String(r.host).padStart(6) + String(r.vb).padStart(9) + String(r.px).padStart(10) + String(r.units).padStart(7) + "  " + r.text
    );
  }
  const worst = rows.filter((r) => r.px !== null).sort((a, b) => a.px - b.px)[0];
  if (worst) console.log("\n worst: " + worst.name + " at " + worst.width + "/" + worst.lang + " = " + worst.px + "px (floor " + FLOOR + ")");
  console.log(failures ? " FAIL: " + failures + " measurement(s) under " + FLOOR + "px" : " PASS: every sim text is at least " + FLOOR + "px");
  process.exit(failures ? 1 : 0);
})();
