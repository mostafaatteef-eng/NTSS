#!/usr/bin/env node
/* Phase 10 — fault tolerance in a real browser.
 *
 *   NTSS_URL=http://127.0.0.1:8765/ node scripts/resilience-qa.cjs
 *
 * Scenarios: corrupted saved progress, storage refused, offline after first load,
 * WebAssembly unavailable, and one module failing to download. Each must leave the
 * student with a readable page, never a blank screen.
 */
'use strict';
const { chromium } = require(process.env.PLAYWRIGHT || '/tmp/ntss-probe/node_modules/playwright');
const URL_ = process.env.NTSS_URL || 'http://127.0.0.1:8765/';

const visible = () => document.body.innerText.trim().length;

(async () => {
  const browser = await chromium.launch();
  const results = [];

  /* 1. corrupted saved progress */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
    await ctx.addInitScript(() => { try { localStorage.setItem('ntss-practice-v1', '{"broken":'); localStorage.setItem('ebdaa-practice-v1', 'not json'); } catch (e) {} });
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 90)));
    await page.goto(URL_, { waitUntil: 'load' }); await page.waitForTimeout(1200);
    results.push({ scenario: 'corrupted saved progress', text: await page.evaluate(visible), errors: errs });
    await ctx.close();
  }

  /* 2. storage refused */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
    await ctx.addInitScript(() => {
      const deny = () => { throw new Error('SecurityError: storage denied'); };
      Object.defineProperty(window, 'localStorage', { get: deny });
    });
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 90)));
    await page.goto(URL_, { waitUntil: 'load' }); await page.waitForTimeout(1200);
    results.push({ scenario: 'local storage refused', text: await page.evaluate(visible), errors: errs });
    await ctx.close();
  }

  /* 3. offline after the first load */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 90)));
    await page.goto(URL_, { waitUntil: 'load' }); await page.waitForTimeout(900);
    await ctx.setOffline(true);
    const opened = await page.evaluate(() => { try { window.dispatchEvent(new Event('offline')); return true; } catch (e) { return false; } });
    await page.waitForTimeout(600);
    results.push({ scenario: 'offline after load', offline: opened, text: await page.evaluate(visible), errors: errs });
    await ctx.close();
  }

  /* 4. WebAssembly unavailable */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
    await ctx.addInitScript(() => { try { delete window.WebAssembly; Object.defineProperty(window, 'WebAssembly', { get: () => undefined }); } catch (e) {} });
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 90)));
    await page.goto(URL_, { waitUntil: 'load' }); await page.waitForTimeout(1200);
    results.push({ scenario: 'WebAssembly unavailable', wasm: await page.evaluate(() => typeof WebAssembly), text: await page.evaluate(visible), errors: errs });
    await ctx.close();
  }

  /* 5. one lesson module fails to download */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 90)));
    await page.route('**/question-factory.js*', (route) => route.abort());
    await page.goto(URL_, { waitUntil: 'load' }); await page.waitForTimeout(900);
    await page.getByRole('button', { name: /View subjects/i }).first().click(); await page.waitForTimeout(400);
    await page.locator('#app button').filter({ hasText: /Explore subject/i }).first().click(); await page.waitForTimeout(800);
    const start = page.locator('#app button').filter({ hasText: /Start learning/i });
    if (await start.count()) await start.first().click();
    await page.waitForTimeout(2500);
    results.push({ scenario: 'lesson module fails to download', text: await page.evaluate(visible), body: (await page.evaluate(() => document.getElementById('app').innerText)).slice(0, 120), errors: errs.slice(0, 2) });
    await ctx.close();
  }

  await browser.close();
  let failures = 0;
  for (const r of results) {
    const blank = r.text < 40;
    if (blank) failures++;
    console.log((blank ? 'FAIL ' : 'ok   ') + r.scenario.padEnd(32) + ' text=' + String(r.text).padStart(5) + ' errors=' + (r.errors || []).length + (r.body ? ' | ' + r.body.replace(/\s+/g, ' ') : ''));
  }
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(String(e).slice(0, 300)); process.exit(1); });
