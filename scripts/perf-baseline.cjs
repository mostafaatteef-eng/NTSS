#!/usr/bin/env node
/* Phase 08 — lab performance baseline measured in a real Chromium page.
 *
 *   NTSS_URL=http://127.0.0.1:8765/ node scripts/perf-baseline.cjs [--json]
 *
 * Reports what a lab run can prove: request count, transferred bytes by type,
 * the heaviest files, DOM size, LCP, CLS, long tasks, navigation timings and the
 * JS heap after repeated visits. Field INP and real-device memory cannot be
 * measured here and are not claimed.
 */
'use strict';
const { chromium } = require(process.env.PLAYWRIGHT || '/tmp/ntss-probe/node_modules/playwright');
const URL_ = process.env.NTSS_URL || 'http://127.0.0.1:8765/';

const OBSERVE = () => {
  window.__perf = { lcp: 0, cls: 0, longtasks: [] };
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__perf.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__perf.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__perf.longtasks.push({ d: Math.round(e.duration), s: Math.round(e.startTime) }); }).observe({ type: 'longtask', buffered: true });
  } catch (e) { /* older engine: leave zeros */ }
};

(async () => {
  const profile = (process.argv.find((a) => a.startsWith('--profile=')) || '').split('=')[1] || 'mobile';
  const viewport = profile === 'desktop' ? { width: 1366, height: 768 } : { width: 412, height: 915 };
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: profile === 'desktop' ? 1 : 2 });
  const page = await ctx.newPage();
  if (profile === 'slow') {
    /* Fast 3G and a 4x slower CPU: the closest a lab run gets to a school laptop on shared wifi. */
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  }
  await page.addInitScript(OBSERVE);
  const resources = [];
  page.on('response', async (r) => {
    const type = r.request().resourceType();
    let size = 0;
    try { size = (await r.body()).length; } catch (e) { size = 0; }
    resources.push({ url: r.url(), name: r.url().split('/').pop().slice(0, 70), type, size, status: r.status() });
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.goto(URL_, { waitUntil: 'load' });
  await page.waitForTimeout(3500);
  const first = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    return {
      perf: window.__perf,
      ttfb: nav ? Math.round(nav.responseStart) : null,
      dcl: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
      load: nav ? Math.round(nav.loadEventEnd) : null,
      dom: document.querySelectorAll('*').length,
      heap: performance.memory ? performance.memory.usedJSHeapSize : null,
    };
  });
  const firstLoad = resources.slice();
  const byType = {};
  for (const r of firstLoad) byType[r.type] = (byType[r.type] || 0) + r.size;
  const heavy = firstLoad.slice().sort((a, b) => b.size - a.size).slice(0, 12);

  /* Lesson rendering: the click-through a student actually performs. */
  const lesson = await page.evaluate(() => true).then(async () => {
    const t0 = Date.now();
    try {
      await page.getByRole('button', { name: /View subjects/i }).first().click();
      await page.waitForTimeout(700);
      await page.getByRole('button', { name: /Explore subject/i }).first().click();
      await page.waitForTimeout(1200);
      const tClick = Date.now();
      await page.locator('#app button').nth(3).click();
      let seen = false;
      for (let i = 0; i < 80; i++) {
        seen = await page.evaluate(() => !!document.querySelector('.explain-card, .ntss-visual-studio, .explain-video'));
        if (seen) break;
        await page.waitForTimeout(100);
      }
      const after = await page.evaluate(() => ({ nodes: document.querySelectorAll('*').length, longtasks: (window.__perf.longtasks || []).map((t) => t.d).slice(-6), explain: !!window.NTSS_EXPLAIN }));
      return { lessonAppeared: seen, msToLesson: Date.now() - tClick, domNodes: after.nodes, longTasks: after.longtasks, explanationLoaded: after.explain };
    } catch (e) {
      return { error: String(e).slice(0, 200) };
    }
  });

  /* Repeated visits: heap growth is a symptom, not a verdict. */
  const heaps = [first.heap];
  for (let n = 0; n < 3; n++) {
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(2000);
    heaps.push(await page.evaluate(() => (performance.memory ? performance.memory.usedJSHeapSize : null)));
  }
  await browser.close();

  const out = {
    url: URL_,
    profile,
    requests: firstLoad.length,
    transferredBytes: firstLoad.reduce((a, r) => a + r.size, 0),
    byType,
    heavy,
    domNodes: first.dom,
    lcp: Math.round(first.perf.lcp),
    cls: +first.perf.cls.toFixed(3),
    longTasks: first.perf.longtasks.length,
    longestTask: first.perf.longtasks.reduce((a, t) => Math.max(a, t.d), 0),
    blockingMs: first.perf.longtasks.reduce((a, t) => a + t.d, 0),
    ttfb: first.ttfb, domContentLoaded: first.dcl, load: first.load,
    jsHeapMB: heaps[0] ? +(heaps[0] / 1048576).toFixed(1) : null,
    heapAfterRevisitsMB: heaps.slice(1).map((h) => (h ? +(h / 1048576).toFixed(1) : null)),
    pageErrors: errors,
    lesson,
  };
  if (process.argv.includes('--json')) console.log(JSON.stringify(out, null, 1));
  else {
    console.log('requests ' + out.requests + '  transferred ' + (out.transferredBytes / 1024).toFixed(0) + ' KB  DOM ' + out.domNodes);
    console.log('LCP ' + out.lcp + ' ms  CLS ' + out.cls + '  long tasks ' + out.longTasks + ' (blocking ' + out.blockingMs + ' ms, longest ' + out.longestTask + ' ms)');
    console.log('TTFB ' + out.ttfb + '  DCL ' + out.domContentLoaded + '  load ' + out.load + '  heap ' + out.jsHeapMB + ' MB -> ' + out.heapAfterRevisitsMB.join(' / '));
    console.log('by type: ' + Object.entries(out.byType).map(([k, v]) => k + ' ' + (v / 1024).toFixed(0) + 'KB').join(', '));
    out.heavy.forEach((r) => console.log('  ' + String((r.size / 1024).toFixed(0)).padStart(5) + ' KB  ' + r.type + '  ' + r.name));
    if (out.pageErrors.length) console.log('page errors: ' + out.pageErrors.join(' | '));
    console.log('lesson: ' + JSON.stringify(out.lesson));
  }
})().catch((e) => { console.error(String(e).slice(0, 400)); process.exit(1); });
