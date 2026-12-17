#!/usr/bin/env node
/* Phase 09 — responsive audit across the widths the brief names.
 *
 *   NTSS_URL=http://127.0.0.1:8765/ node scripts/responsive-audit.cjs [--json]
 *
 * For each width it opens the landing page and a lesson and reports horizontal
 * overflow, elements that stick out of the viewport, text below the 11px floor
 * and touch targets under 40px. It cannot judge visual quality, contrast over
 * images, or reading order; those stay manual.
 */
'use strict';
const { chromium } = require(process.env.PLAYWRIGHT || '/tmp/ntss-probe/node_modules/playwright');
const URL_ = process.env.NTSS_URL || 'http://127.0.0.1:8765/';
const WIDTHS = [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920];

const probe = () => {
  const vw = document.documentElement.clientWidth;
  const all = [...document.querySelectorAll('body *')];
  const out = all.filter((el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    return r.right > vw + 1.5 || r.left < -1.5;
  }).slice(0, 6).map((el) => el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : '') + ' [' + Math.round(el.getBoundingClientRect().left) + '..' + Math.round(el.getBoundingClientRect().right) + ']');
  const small = all.filter((el) => {
    const t = (el.textContent || '').trim();
    if (!t || el.children.length) return false;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    return fs < 11 && el.getBoundingClientRect().height > 0;
  });
  const interactive = [...document.querySelectorAll('button,a[href],input,select,textarea,[role="button"]')].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
  /* WCAG 2.2 AA needs 24x24 CSS px; 40px is the stricter touch guideline. */
  const aa = interactive.filter((el) => { const r = el.getBoundingClientRect(); return r.width < 24 || r.height < 24; });
  const targets = interactive.filter((el) => { const r = el.getBoundingClientRect(); return r.width < 40 || r.height < 40; });
  return {
    overflow: document.documentElement.scrollWidth - vw,
    offenders: out,
    smallText: small.length,
    smallTextSample: small.slice(0, 3).map((el) => el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0] + ':' + (el.textContent || '').trim().slice(0, 18)),
    smallTargets: targets.length,
    belowAA: aa.length,
    belowAASample: aa.slice(0, 3).map((el) => (el.textContent || el.id || el.tagName).trim().slice(0, 18)),
    smallTargetSample: targets.slice(0, 3).map((el) => (el.textContent || el.id || el.tagName).trim().slice(0, 18)),
  };
};

(async () => {
  const browser = await chromium.launch();
  const rows = [];
  for (const width of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 80)));
    await page.goto(URL_, { waitUntil: 'load' });
    await page.waitForTimeout(900);
    const home = await page.evaluate(probe);
    let lesson = null;
    try {
      await page.getByRole('button', { name: /View subjects/i }).first().click();
      await page.waitForTimeout(500);
      await page.locator('#app button').filter({ hasText: /Explore subject/i }).first().click();
      await page.waitForTimeout(900);
      const start = page.locator('#app button').filter({ hasText: /Start learning/i });
      if (await start.count()) { await start.first().click(); await page.waitForTimeout(1200); lesson = await page.evaluate(probe); }
    } catch (e) { lesson = { error: String(e).slice(0, 80) }; }
    rows.push({ width, home, lesson, errs });
    await ctx.close();
  }
  await browser.close();
  if (process.argv.includes('--json')) { console.log(JSON.stringify(rows, null, 1)); process.exit(0); }
  console.log('width  | home: overflow small-text targets<40/below24 | lesson: overflow small-text targets<40/below24');
  for (const r of rows) {
    const h = r.home, l = r.lesson || {};
    console.log(String(r.width).padEnd(6) + ' | ' + String(h.overflow).padStart(8) + String(h.smallText).padStart(11) + String(h.smallTargets).padStart(13) + '/' + String(h.belowAA).padStart(2) + ' | ' + String(l.overflow ?? '-').padStart(15) + String(l.smallText ?? '-').padStart(11) + String(l.smallTargets ?? '-').padStart(13) + '/' + String(l.belowAA ?? '-').padStart(2) + (r.errs.length ? '  ERR ' + r.errs[0] : ''));
    if (h.offenders.length) console.log('        home offenders: ' + h.offenders.join(' , '));
    if (l && l.offenders && l.offenders.length) console.log('        lesson offenders: ' + l.offenders.join(' , '));
  }
})().catch((e) => { console.error(String(e).slice(0, 300)); process.exit(1); });
