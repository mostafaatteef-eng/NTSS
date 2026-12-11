#!/usr/bin/env node
/* Phase 09 — accessibility checks a script can actually settle.
 *
 *   NTSS_URL=http://127.0.0.1:8765/ node scripts/a11y-audit.cjs
 *
 * Covers: image alt text, accessible names on controls, labelled inputs,
 * document lang/dir, duplicate ids, heading order, focus visibility on Tab and
 * WCAG contrast for text on a solid background. It does not replace a screen
 * reader pass, a manual keyboard walk-through, or captions review.
 */
'use strict';
const { chromium } = require(process.env.PLAYWRIGHT || '/tmp/ntss-probe/node_modules/playwright');
const URL_ = process.env.NTSS_URL || 'http://127.0.0.1:8765/';

const audit = () => {
  const out = { imagesNoAlt: [], controlsNoName: [], inputsNoLabel: [], duplicateIds: [], headings: [], lowContrast: [] };
  for (const img of document.querySelectorAll('img')) if (!img.hasAttribute('alt')) out.imagesNoAlt.push((img.getAttribute('src') || '').slice(-30));
  const name = (el) => (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').trim();
  for (const el of document.querySelectorAll('button,a[href],[role="button"]')) if (!name(el)) out.controlsNoName.push(el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0]);
  for (const el of document.querySelectorAll('input:not([type=hidden]),select,textarea')) {
    const id = el.id;
    const labelled = (id && document.querySelector('label[for="' + id + '"]')) || el.getAttribute('aria-label') || el.closest('label');
    if (!labelled) out.inputsNoLabel.push(el.tagName.toLowerCase() + '#' + id);
  }
  const seen = new Set();
  for (const el of document.querySelectorAll('[id]')) { if (seen.has(el.id)) out.duplicateIds.push(el.id); seen.add(el.id); }
  out.headings = [...document.querySelectorAll('h1,h2,h3,h4')].slice(0, 12).map((h) => h.tagName);
  const lum = (c) => {
    const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const parse = (s) => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(Number); return p.length >= 3 ? p.slice(0, 3) : null; };
  for (const el of document.querySelectorAll('body *')) {
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
    if (!text) continue;
    const cs = getComputedStyle(el);
    /* Gradient text and panels with a background image cannot be judged from
       computed colours, so they are skipped instead of guessed at. */
    if (String(cs.webkitTextFillColor || '').includes('rgba(0, 0, 0, 0)')) continue;
    let paint = el, painted = false;
    while (paint && paint !== document.body.parentElement) {
      const st = getComputedStyle(paint);
      if (st.backgroundImage && st.backgroundImage !== 'none') { painted = true; break; }
      paint = paint.parentElement;
    }
    if (painted) continue;
    const fg = parse(cs.color);
    let bg = parse(cs.backgroundColor);
    let node = el;
    while (!bg && node.parentElement) { node = node.parentElement; bg = parse(getComputedStyle(node).backgroundColor); }
    if (!fg || !bg) continue;
    const L1 = lum(fg), L2 = lum(bg);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = parseFloat(cs.fontSize), bold = Number(cs.fontWeight) >= 700;
    const large = size >= 24 || (size >= 18.66 && bold);
    const need = large ? 3 : 4.5;
    if (ratio < need) out.lowContrast.push({ text: text.slice(0, 24), ratio: +ratio.toFixed(2), need, size });
  }
  return out;
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
  await page.goto(URL_, { waitUntil: 'load' });
  await page.waitForTimeout(900);
  const home = await page.evaluate(audit);
  const focus = [];
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    focus.push(await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      return { tag: el.tagName.toLowerCase(), outline: cs.outlineStyle + ' ' + cs.outlineWidth, shadow: cs.boxShadow !== 'none' };
    }));
  }
  const meta = await page.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir || getComputedStyle(document.documentElement).direction, title: document.title }));
  console.log(JSON.stringify({ meta, imagesNoAlt: home.imagesNoAlt, controlsNoName: home.controlsNoName, inputsNoLabel: home.inputsNoLabel, duplicateIds: home.duplicateIds, headings: home.headings.join(' '), lowContrastCount: home.lowContrast.length, lowContrast: home.lowContrast.slice(0, 8), focus }, null, 1));
  await browser.close();
})();
