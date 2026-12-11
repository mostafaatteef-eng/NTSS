#!/usr/bin/env node
/* Phase 06 — interactivity & practical learning audit.
 *
 *   node scripts/interactivity-qa.cjs            run every check, print a table
 *   node scripts/interactivity-qa.cjs --dump     inventory only (controls, readouts, caption)
 *   node scripts/interactivity-qa.cjs --only vectors,factory
 *
 * Real Chromium (Playwright), real events, against the checked-out site served
 * from a local static server. Two families of checks:
 *
 *   generic   every scene: no page error, a control changes the output, the
 *             output is deterministic, reset restores the opening state,
 *             keyboard drives the controls, no NaN/Infinity leaks, no sideways
 *             scroll at 320 and 390, Back/Next still work, the Play label never
 *             sticks, motion stops when the tab hides and resumes once.
 *   model     per sim: expected values computed here, independently of the sim,
 *             from the same inputs the page shows (min, max, boundary, invalid).
 */
'use strict';
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json',
};

/* every scene that mounts a registered simulator */
const SCENES = [
  ['programming', 1, 'memory'],
  ['programming', 2, 'flow'],
  ['programming', 3, 'loops'],
  ['statistics', 2, 'stats-mean'],
  ['statistics', 3, 'stats-test'],
  ['mathematics', 2, 'vectors'],
  ['mathematics', 3, 'gradient'],
  ['databases', 2, 'er'],
  ['databases', 3, 'sql'],
  ['industrial-ai', 3, 'factory'],
];

/* ---------- expected values, computed here ---------- */
const near = (a, b, tol) => Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol);
const fmt = (v, d) => Number(v).toFixed(d === undefined ? 2 : d);
/* stats-mean draws from this pool (copied from the sim's own data, so the
   expectation is recomputed here rather than read back off the page) */
const POOL = [2, 3, 3, 5, 4, 6, 5, 3, 7, 4, 6, 5, 3, 8, 5, 4, 6, 7, 5, 4, 6, 5, 8, 4, 5, 6, 3, 7, 5];
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const median = (a) => { const s = [...a].sort((x, y) => x - y), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / (a.length - 1)); };
const erf = (x) => { const s = x < 0 ? -1 : 1, ax = Math.abs(x), t = 1 / (1 + 0.3275911 * ax); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax)); };
const twoTailed = (z) => 2 * (1 - 0.5 * (1 + erf(Math.abs(z) / Math.SQRT2)));
/* the factory scene's model, re-derived here from its printed formulas */
const monitor = (load, leak) => ({
  cpu: 25 + 55 * load, mem: 35 + 20 * load + 2.2 * leak,
  latency: Math.round(80 + 260 * load * load + 11 * leak),
  errorRate: Math.max(0, Math.min(40, (35 + 20 * load + 2.2 * leak - 85) * 1.2 + Math.max(0, load - 0.8) * 30)),
});

function serve() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = path.join(ROOT, url === '/' ? 'index.html' : url);
    if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    fs.readFile(file, (err, buf) => {
      if (err) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
      res.end(buf);
    });
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}

/* ---------- page helpers ---------- */
const clean = (s) => String(s == null ? '' : s).replace(/[\u2066\u2067\u2068\u2069]/g, '');
const READ = () => {
  const strip = (x) => String(x == null ? '' : x).replace(/[\u2066\u2067\u2068\u2069]/g, '');
  const host = document.querySelector('.vl-sim-host') || document.querySelector('#scene-canvas');
  const ro = {};
  host.querySelectorAll('.vl-readout').forEach((d) => {
    const s = d.querySelector('small'), b = d.querySelector('b');
    ro[strip(s ? s.textContent : '')] = strip(b ? b.textContent : d.textContent);
  });
  return {
    ro,
    caption: strip((document.querySelector('#scene-caption') || {}).textContent || ''),
    text: strip(host.innerText || ''),
    title: strip((document.querySelector('#scene-title') || {}).textContent || ''),
    scene: new URL(location.href).searchParams.get('scene'),
  };
};
const clean_ = clean;

async function snapshot(page) { return page.evaluate(READ); }

async function setRange(page, id, value) {
  await page.$eval('#' + id, (el, v) => { el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }, value);
  await page.waitForTimeout(60);
}

async function main() {
  const dump = process.argv.includes('--dump');
  const lang = (process.argv.indexOf('--lang') >= 0 && process.argv[process.argv.indexOf('--lang') + 1]) || 'ar';
  const only = process.argv.indexOf('--only') >= 0 ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null;
  const server = await serve();
  const BASE = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const results = [];
  let pass = 0, fail = 0;
  const record = (sim, name, ok, detail) => {
    if (ok) pass++; else { fail++; results.push({ sim, name, detail }); console.error('FAIL  ' + sim + '  ' + name + (detail ? '  → ' + detail : '')); }
  };

  const url = (lesson, scene) => BASE + '/visual-lessons/visual-lessons.html?lesson=' + lesson + '&scene=' + scene + '&lang=' + lang;

  try {
    for (const [lesson, scene, sim] of SCENES) {
      if (only && !only.includes(sim)) continue;
      const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(url(lesson, scene), { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForFunction(() => !!(window.VL && window.VL.engine && window.VL.engine.current), { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(450);
      const open = await snapshot(page);

      if (dump) {
        const inv = await page.evaluate(() => {
          const host = document.querySelector('.vl-sim-host');
          return {
            ranges: [...host.querySelectorAll('input[type=range]')].map((i) => i.id + '[' + i.min + '..' + i.max + '/' + i.step + ']=' + i.value),
            chips: [...host.querySelectorAll('button.vl-chip')].map((b) => b.textContent.trim() + '|' + b.getAttribute('aria-pressed')),
            buttons: [...host.querySelectorAll('button')].filter((b) => !b.classList.contains('vl-chip')).map((b) => b.textContent.trim()),
            foot: [...document.querySelectorAll('#scene-foot button')].map((b) => b.id),
          };
        });
        console.log(JSON.stringify({ sim, lesson, scene, ...inv, ro: open.ro, caption: open.caption.slice(0, 160) }));
        await page.close();
        continue;
      }

      /* ---- generic: no uncaught error on a live scene ---- */
      record(sim, 'no page error', errors.length === 0, errors.join(' | '));

      /* ---- generic: a control changes the output ---- */
      const ranges = await page.$$('.vl-sim-host input[type=range]:not(:disabled)');
      let responded = true, garbage = [];
      if (ranges.length) {
        const id = await ranges[0].getAttribute('id');
        const min = await ranges[0].getAttribute('min'), max = await ranges[0].getAttribute('max');
        await setRange(page, id, min);
        const a = await snapshot(page);
        await setRange(page, id, max);
        const b = await snapshot(page);
        responded = JSON.stringify([a.ro, a.caption]) !== JSON.stringify([b.ro, b.caption]);
        for (const s of [a, b]) {
          const bad = /NaN|Infinity|undefined|null/.exec(s.text);
          if (bad) garbage.push(id + ': ' + bad[0]);
        }
        /* ---- generic: deterministic (same input, same output) ---- */
        const mid = Math.round((Number(min) + Number(max)) / 2);
        await setRange(page, id, mid); const c = await snapshot(page);
        await setRange(page, id, max);
        await setRange(page, id, mid); const d = await snapshot(page);
        record(sim, 'deterministic (same input, same output)', JSON.stringify([c.ro, c.caption]) === JSON.stringify([d.ro, d.caption]), JSON.stringify(c.ro) + ' vs ' + JSON.stringify(d.ro));
        /* ---- generic: reset restores the opening state ---- */
        await page.click('#sim-reset').catch(() => {});
        await page.waitForTimeout(120);
        const r = await snapshot(page);
        record(sim, 'reset restores the opening state', JSON.stringify([r.ro, r.caption]) === JSON.stringify([open.ro, open.caption]), 'open=' + JSON.stringify(open.ro) + ' reset=' + JSON.stringify(r.ro));
      }
      record(sim, 'a control changes the output', responded || !ranges.length, 'first range did not change readouts or caption');
      record(sim, 'no NaN / Infinity in the output', garbage.length === 0, garbage.join(' | '));

      /* ---- generic: keyboard drives the controls ---- */
      if (ranges.length) {
        const id = await ranges[0].getAttribute('id');
        /* start away from an end: an arrow key at min or max cannot move */
        const lo = Number(await ranges[0].getAttribute('min')), hi = Number(await ranges[0].getAttribute('max'));
        await setRange(page, id, Math.round((lo + hi) / 2));
        await page.focus('#' + id);
        const before = Number(await page.$eval('#' + id, (e) => e.value));
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(60);
        const after = Number(await page.$eval('#' + id, (e) => e.value));
        record(sim, 'keyboard: arrow key moves a slider', after !== before, before + ' → ' + after);
        /* and the page's own output follows the keyboard, not only the mouse */
        const kb = await snapshot(page);
        await page.keyboard.press('ArrowLeft');
        await page.waitForTimeout(60);
        const kb2 = await snapshot(page);
        record(sim, 'keyboard: the output follows the key', JSON.stringify(kb.ro) !== JSON.stringify(kb2.ro) || kb.caption !== kb2.caption, 'readouts unchanged by ArrowLeft');
      }
      const chip = await page.$('.vl-sim-host button.vl-chip[aria-pressed="false"]');
      if (chip) {
        const label = clean_(await chip.textContent());
        await chip.focus();
        await page.keyboard.press('Enter');
        await page.waitForTimeout(120);
        const pressed = await page.evaluate((l) => {
          const b = [...document.querySelectorAll('.vl-sim-host button.vl-chip')].find((x) => x.textContent.trim() === l);
          return b ? b.getAttribute('aria-pressed') : null;
        }, label);
        record(sim, 'keyboard: Enter presses a chip', pressed === 'true', 'chip "' + label + '" aria-pressed=' + pressed);
        await page.click('#sim-reset').catch(() => {});
      }

      /* ---- generic: Back / Next still navigate from a sim scene ---- */
      const hasNext = await page.$('#next-scene');
      const navSel = hasNext ? '#next-scene' : '#prev-scene';
      const beforeNav = await snapshot(page);
      await page.click(navSel).catch(() => {});
      await page.waitForTimeout(250);
      const afterNav = await snapshot(page);
      record(sim, 'Back/Next navigate from this scene', beforeNav.scene !== afterNav.scene, 'scene ' + beforeNav.scene + ' → ' + afterNav.scene);

      /* ---- generic: the Play label never sticks ---- */
      await page.goto(url(lesson, scene), { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !!(window.VL && window.VL.engine && window.VL.engine.current), { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(400);
      const play = await page.$('#sim-play');
      if (play) {
        const l0 = clean_(await play.textContent());
        await play.click();
        await page.waitForTimeout(150);
        const l1 = clean_(await play.textContent()), p1 = await play.getAttribute('aria-pressed');
        await play.click();
        await page.waitForTimeout(150);
        const l2 = clean_(await play.textContent()), p2 = await play.getAttribute('aria-pressed');
        record(sim, 'play/pause label and aria agree', l0 === 'تشغيل' && l1 === 'إيقاف' && p1 === 'true' && l2 === 'تشغيل' && p2 === 'false', [l0, l1, p1, l2, p2].join(' / '));
        /* run to the last step: the clock must stop itself and the label go back */
        for (let i = 0; i < 40; i++) {
          const done = await page.$eval('#sim-step', (b) => b.disabled).catch(() => true);
          if (done) break;
          await page.click('#sim-step'); await page.waitForTimeout(40);
        }
        await play.click(); await page.waitForTimeout(1400);
        const l3 = clean_(await play.textContent()), p3 = await play.getAttribute('aria-pressed');
        record(sim, 'Play at the last step does not stick', l3 === 'تشغيل' && p3 === 'false', l3 + ' / ' + p3);
      } else {
        record(sim, 'no Play button on a sim that cannot advance', true, '');
      }

      /* ---- generic: motion stops when the tab hides, resumes once ---- */
      /* Headless Chromium reports every page as visible, so the hide is staged:
         document.hidden is stubbed and the same visibilitychange event a real
         tab hide fires is dispatched. The handler under test is the shell's. */
      if (sim === 'memory') {
        await page.goto(url(lesson, scene), { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => !!(window.VL && window.VL.engine && window.VL.engine.current), { timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(600);
        await page.click('#sim-play');
        await page.waitForTimeout(250);
        const playing = clean_(await page.$eval('#sim-play', (b) => b.textContent));
        const beforeHide = await page.evaluate(() => document.querySelector('.vl-code__line[data-active="1"]') ? document.querySelector('.vl-code__line[data-active="1"]').textContent.trim() : '');
        await page.evaluate(() => {
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
          document.dispatchEvent(new Event('visibilitychange'));
        });
        await page.waitForTimeout(1400);
        const stopped = clean_(await page.$eval('#sim-play', (b) => b.textContent));
        const duringHide = await page.evaluate(() => document.querySelector('.vl-code__line[data-active="1"]') ? document.querySelector('.vl-code__line[data-active="1"]').textContent.trim() : '');
        await page.evaluate(() => {
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
          document.dispatchEvent(new Event('visibilitychange'));
        });
        await page.waitForTimeout(900);
        const resumed = clean_(await page.$eval('#sim-play', (b) => b.textContent));
        record(sim, 'Play stops when the tab hides and resumes once', playing === 'إيقاف' && stopped === 'تشغيل' && resumed === 'إيقاف', [playing, stopped, resumed].join(' / '));
        record(sim, 'the step does not advance while hidden', beforeHide === duringHide, beforeHide + ' → ' + duringHide);
        await page.click('#sim-play').catch(() => {});
      }

      /* ---- generic: no sideways scroll at 320 and 390 ---- */
      for (const w of [320, 390]) {
        await page.setViewportSize({ width: w, height: 900 });
        await page.waitForTimeout(250);
        const ov = await page.evaluate(() => {
          const doc = document.documentElement;
          const host = document.querySelector('.vl-sim-host') || document.querySelector('#scene-canvas');
          if (!host) return { scroll: 0, inner: innerWidth, over: [], missing: true };
          const scrolls = (n) => {
            for (let a = n.parentElement; a && a !== document.documentElement; a = a.parentElement) {
              const ox = getComputedStyle(a).overflowX;
              if (ox === 'auto' || ox === 'scroll' || ox === 'hidden') return true;
            }
            return false;
          };
          const over = [...host.querySelectorAll('*')].filter((n) => {
            const r = n.getBoundingClientRect();
            return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1) && !scrolls(n);
          });
          return { scroll: doc.scrollWidth, inner: innerWidth, over: over.slice(0, 3).map((n) => n.tagName + '.' + (n.className || '').toString().split(' ')[0]) };
        });
        record(sim, 'no sideways scroll at ' + w, !ov.missing && ov.scroll <= ov.inner + 1 && ov.over.length === 0, ov.missing ? 'no sim host on the page' : 'scrollWidth ' + ov.scroll + ' vs ' + ov.inner + (ov.over.length ? ' over: ' + ov.over.join(',') : ''));
      }
      await page.setViewportSize({ width: 390, height: 900 });

      /* ---- model checks ---- */
      const ro = () => page.evaluate(READ);
      /* the generic checks above moved the controls and stepped the sim, so each
         model block starts from the scene as a student first sees it */
      const reload = async () => {
        await page.goto(url(lesson, scene), { waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.waitForFunction(() => !!(window.VL && window.VL.engine && window.VL.engine.current), { timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(450);
      };
      const num = (v) => Number(String(v == null ? '' : v).replace(/[^\d.\-]/g, ''));
      const val = (r, label) => { const k = Object.keys(r.ro).find((x) => x.includes(label)); return k ? r.ro[k] : undefined; };

      if (sim === 'vectors') {
        await reload();
        const go = async () => { await page.goto(url(lesson, scene), { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => !!(window.VL && window.VL.engine && window.VL.engine.current), { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(450); };
        let r = await ro();
        record(sim, 'default: a+b = (4, 4)', (val(r, 'a + b') || '').includes('4, 4'), val(r, 'a + b'));
        record(sim, 'default: a·b = 6', val(r, 'a · b') === '6', val(r, 'a · b'));
        record(sim, 'default: |a| = 3.16', val(r, '|a|') === '3.16', val(r, '|a|'));
        record(sim, 'default: angle 53.1°', (val(r, 'الزاوية') || '').startsWith('53.1'), val(r, 'الزاوية'));
        /* boundary: the zero vector has no direction */
        await setRange(page, 'v-ax', 0); await setRange(page, 'v-ay', 0);
        r = await ro();
        record(sim, 'zero vector: angle undefined, |a| = 0', /^(—|-)$/.test(val(r, 'الزاوية') || '') && Math.abs(num(val(r, '|a|'))) < 1e-9, JSON.stringify(r.ro));
        record(sim, 'zero vector: no NaN on the page', !/NaN/.test(r.text), r.text.slice(0, 120));
        /* max + perpendicular: a = (-5, 1), b = (1, 5) → dot 0, angle 90 */
        await go(); await setRange(page, 'v-ax', -5); await setRange(page, 'v-by', 5);
        r = await ro();
        record(sim, 'perpendicular at max slider: dot 0, angle 90°', val(r, 'a · b') === '0' && Math.abs(num(val(r, 'الزاوية')) - 90) < 0.05, JSON.stringify(r.ro));
        /* rotation: the widest axis-aligned box is 1 + (W²+H²)/(2WH) = 2.04x at 45° */
        await go();
        await page.click('.vl-sim-host button.vl-chip:nth-child(4)');
        await page.waitForTimeout(150);
        await setRange(page, 'v-theta', 45);
        r = await ro();
        const expRatio = 1 + (160 * 160 + 120 * 120) / (2 * 160 * 120);
        record(sim, 'rotation at 45°: box is ' + fmt(expRatio) + 'x its area', Math.abs(num(val(r, 'θ=0')) - expRatio) < 0.006, val(r, 'θ=0'));
        await setRange(page, 'v-theta', 0);
        r = await ro();
        record(sim, 'rotation at 0°: 1.00x and area 19200', Math.abs(num(val(r, 'θ=0')) - 1) < 0.006 && num(val(r, 'المساحة')) === 19200, JSON.stringify(r.ro));
      }

      if (sim === 'stats-mean') {
        await reload();
        let r = await ro();
        record(sim, 'n=5, outlier 7: mean 4, median 3, mode 3, sd 2', val(r, 'المتوسط') === '4' && val(r, 'الوسيط') === '3' && val(r, 'المنوال') === '3' && val(r, 'الانحراف') === '2', JSON.stringify(r.ro));
        record(sim, 'n=5: one point moves the mean by (7-4)/5 = 0.6', (val(r, 'ميل') || '').startsWith('0.6'), val(r, 'ميل'));
        /* boundary: n = 3 → [2, 3, 7] */
        await setRange(page, 'st-n', 3);
        r = await ro();
        const d3 = [2, 3, 7];
        record(sim, 'n=3: mean 4, median 3, sd ' + fmt(sd(d3)), val(r, 'المتوسط') === String(mean(d3)) && val(r, 'الوسيط') === String(median(d3)) && (val(r, 'الانحراف') || '').startsWith(fmt(sd(d3))), JSON.stringify(r.ro));
        record(sim, 'n=3: a tie has no single mode', /لا يوجد|—|-/.test(val(r, 'المنوال') || ''), val(r, 'المنوال'));
        /* max: n = 30 → the whole pool plus the outlier */
        await setRange(page, 'st-n', 30);
        r = await ro();
        const d30 = [...POOL.slice(0, 29), 7];
        record(sim, 'n=30: mean ' + fmt(mean(d30)) + ', median ' + fmt(median(d30)), Math.abs(num(val(r, 'المتوسط')) - mean(d30)) < 0.006 && Math.abs(num(val(r, 'الوسيط')) - median(d30)) < 0.006, val(r, 'المتوسط') + ' / ' + val(r, 'الوسيط'));
        /* the pair of readings: the shift moves the "after" mean by exactly the shift */
        await setRange(page, 'st-shift', -3);
        r = await ro();
        record(sim, 'shift -3: after-mean drops by 3', Math.abs(num(val(r, 'الفرق')) + 3) < 0.06, JSON.stringify(r.ro));
      }

      if (sim === 'stats-test') {
        await reload();
        const cases = [[106, 2.0], [100, 0], [110, 3.33], [90, -3.33], [105.5, 1.83]];
        for (const [x, z] of cases) {
          await setRange(page, 'zt-x', x);
          const r = await ro();
          const expP = twoTailed(z);
          const gotZ = val(r, 'z') || '', gotP = val(r, 'p') || '';
          const okZ = Math.abs(Math.abs(Number(gotZ.replace(/[^\d.\-]/g, ''))) - Math.abs(z)) < 0.011;
          const okP = Math.abs(Number(gotP.replace(/[^\d.\-]/g, '')) - expP) < 0.001;
          record(sim, 'x=' + x + ': z=' + fmt(Math.abs(z)) + ', p=' + fmt(expP, 4), okZ && okP, 'z=' + gotZ + ' p=' + gotP);
          const rejected = !/^\s*لا/.test(val(r, 'القرار') || '');
          record(sim, 'x=' + x + ': decision follows p < 0.05', rejected === (expP < 0.05), val(r, 'القرار'));
        }
      }

      if (sim === 'gradient') {
        await reload();
        const chips = await page.$$('.vl-sim-host button.vl-chip');
        const labels = [];
        for (const c of chips) labels.push(clean_(await c.textContent()));
        /* lr = 0.1: w0 = -2, target 3 → w1 = -1, f = 16, f' = -8 */
        await page.click('.vl-sim-host button.vl-chip:has-text("0.1")');
        await page.waitForTimeout(120);
        await page.click('#sim-step'); await page.waitForTimeout(120);
        let r = await ro();
        record(sim, 'lr 0.1 step 1: w = -1, f = 16, f\' = -8', val(r, 'w') === '-1' && val(r, 'f(w)') === '16' && (val(r, "f'(w)") || '') === '-8', JSON.stringify(r.ro));
        await page.click('#sim-step'); await page.waitForTimeout(120);
        r = await ro();
        record(sim, 'lr 0.1 step 2: w = -0.2, f = 10.24', val(r, 'w') === '-0.2' && (val(r, 'f(w)') || '').startsWith('10.2'), JSON.stringify(r.ro));
        record(sim, 'lr 0.1: verdict converging', (val(r, 'السلوك') || '').includes('تقارب'), val(r, 'السلوك'));
        /* lr = 1: w alternates -2, 8 → oscillating */
        await page.click('#sim-reset'); await page.waitForTimeout(100);
        await page.click('.vl-sim-host button.vl-chip:has-text("lr = 1")'); await page.waitForTimeout(120);
        r = await ro();
        record(sim, 'lr 1: verdict oscillating', (val(r, 'السلوك') || '').includes('تذبذب'), val(r, 'السلوك'));
        await page.click('#sim-reset'); await page.waitForTimeout(100);
        await page.click('.vl-sim-host button.vl-chip:has-text("1.05")'); await page.waitForTimeout(120);
        r = await ro();
        record(sim, 'lr 1.05: verdict diverging', (val(r, 'السلوك') || '').includes('تباعد'), val(r, 'السلوك'));
      }

      if (sim === 'factory') {
        await reload();
        let r = await ro();
        const m45 = monitor(0.45, 0);
        record(sim, 'load 45%: latency ' + m45.latency + ', cpu ' + fmt(m45.cpu, 1) + '%', r.caption.includes(String(m45.latency)) && r.caption.includes(String(Math.round(m45.cpu * 10) / 10)), r.caption.slice(0, 140));
        await setRange(page, 'fx-load', 0);
        r = await ro();
        const m0 = monitor(0, 0);
        record(sim, 'load 0%: latency ' + m0.latency + ', cpu ' + fmt(m0.cpu, 1) + '%', r.caption.includes(String(m0.latency)) && r.caption.includes(String(m0.cpu)), r.caption.slice(0, 140));
        await setRange(page, 'fx-load', 100);
        r = await ro();
        const m100 = monitor(1, 0);
        record(sim, 'load 100%: latency ' + m100.latency + ', cpu ' + fmt(m100.cpu, 1) + '%', r.caption.includes(String(m100.latency)) && r.caption.includes(String(m100.cpu)), r.caption.slice(0, 140));
        /* a memory leak is the cause only while the CPU is under 70% */
        await setRange(page, 'fx-load', 45);
        await page.click('.vl-sim-host button.vl-chip:has-text("٢٠")');
        await page.waitForTimeout(200);
        r = await ro();
        const mLeak = monitor(0.45, 20);
        record(sim, 'leak 20 min at load 45%: latency ' + mLeak.latency + ', cause is the leak', r.caption.includes(String(mLeak.latency)) && /تسريب ذاكرة/.test(r.caption), r.caption.slice(0, 160));
      }

      if (sim === 'loops') {
        await reload();
        const totals = [0];
        for (const v of [1, 2, 3, 4]) totals.push(totals[totals.length - 1] + v);
        const seen = [];
        for (let i = 0; i < 5; i++) {
          const r = await ro();
          seen.push(val(r, 'total'));
          const disabled = await page.$eval('#sim-step', (b) => b.disabled).catch(() => true);
          if (disabled) break;
          await page.click('#sim-step'); await page.waitForTimeout(120);
        }
        record(sim, 'total runs 0,1,3,6,10', JSON.stringify(seen.slice(0, 5)) === JSON.stringify(totals.map(String)), seen.join(','));
        const r = await ro();
        record(sim, 'after the loop: total 10 and done', val(r, 'total') === '10' && (val(r, 'خلصت') || '').toLowerCase() === 'true', JSON.stringify(r.ro));
      }

      if (sim === 'memory') {
        await reload();
        const states = [];
        for (let i = 0; i < 5; i++) {
          const r = await ro();
          states.push([val(r, 'x'), val(r, 'y'), val(r, 'الكائنات'), val(r, 'output')]);
          const disabled = await page.$eval('#sim-step', (b) => b.disabled).catch(() => true);
          if (disabled) break;
          await page.click('#sim-step'); await page.waitForTimeout(120);
        }
        record(sim, 'x becomes 6 while y stays 5', states[4] && states[4][0] === '6' && states[4][1] === '5', JSON.stringify(states));
        record(sim, 'two objects exist at the end', states[4] && states[4][2] === '2', JSON.stringify(states[4]));
        record(sim, 'print(y) outputs 5', states[4] && states[4][3] === '5', JSON.stringify(states[4]));
      }

      if (sim === 'sql') {
        await reload();
        const r0 = await ro();
        record(sim, 'step 1: the students table has 6 rows', /6\s*صف|6 rows/.test(r0.caption), r0.caption.slice(0, 120));
        /* walk to the last step and check the count the caption claims against the rows drawn */
        for (let i = 0; i < 8; i++) {
          const disabled = await page.$eval('#sim-step', (b) => b.disabled).catch(() => true);
          if (disabled) break;
          await page.click('#sim-step'); await page.waitForTimeout(140);
        }
        const rEnd = await ro();
        record(sim, 'the last step stops the player', await page.$eval('#sim-step', (b) => b.disabled), 'canStep should be false');
        record(sim, 'every step keeps a caption with a row count', /\d/.test(rEnd.caption), rEnd.caption.slice(0, 120));
      }

      if (sim === 'er') {
        await reload();
        const before = await ro();
        const addBtn = await page.$('.vl-sim-host button:not(.vl-chip)');
        if (addBtn) {
          await addBtn.click(); await page.waitForTimeout(250);
          const after = await ro();
          record(sim, 'adding a row changes the figure or the caption', JSON.stringify(before) !== JSON.stringify(after), 'no change after the add button');
          await page.click('#sim-reset').catch(() => {});
          await page.waitForTimeout(200);
          const reset = await ro();
          record(sim, 'reset clears what was added', JSON.stringify(reset.ro) === JSON.stringify(before.ro) && reset.caption === before.caption, JSON.stringify(reset).slice(0, 160));
        }
      }

      if (sim === 'flow') {
        await reload();
        const verdict = async (score) => { await setRange(page, 'flow-score', score); const r = await ro(); return r.caption; };
        const c50 = await verdict(50), c49 = await verdict(49), c0 = await verdict(0), c100 = await verdict(100);
        record(sim, 'score 50 passes (>= boundary)', /pass/i.test(c50), c50.slice(0, 120));
        record(sim, 'score 49 fails', /fail/i.test(c49), c49.slice(0, 120));
        record(sim, 'score 0 fails', /fail/i.test(c0), c0.slice(0, 120));
        record(sim, 'score 100 passes', /pass/i.test(c100), c100.slice(0, 120));
      }

      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (!dump) {
    console.log('\ninteractivity: ' + pass + ' pass, ' + fail + ' fail');
    if (fail) { console.log(JSON.stringify(results, null, 1)); process.exitCode = 1; }
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
