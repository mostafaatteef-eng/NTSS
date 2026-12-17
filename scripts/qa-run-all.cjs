#!/usr/bin/env node
/* Phase 11 — run the whole suite and print one matrix.
 *
 *   node scripts/qa-run-all.cjs [--with-browser]
 *
 * Static suites run always. Browser suites need a local server; pass --with-browser
 * and the runner starts one on 127.0.0.1:8765 and stops it afterwards.
 */
'use strict';
const { spawn, spawnSync } = require('node:child_process');
const path = require('node:path');
const root = path.join(__dirname, '..');

const STATIC = [
  ['all-lessons-qa.mjs', 'every lesson builds a 50-item assessment'],
  ['assessment-qa.mjs', 'question contract, layouts, coding, resume'],
  ['assessment-grader-qa.mjs', 'independent code grading'],
  ['data-analysis-qa.mjs', 'data-analysis lessons and answers'],
  ['certificate-coverage-qa.mjs', 'completion and certificate paths'],
  ['performance-qa.mjs', 'loading architecture'],
  ['curriculum-coverage.mjs', 'curriculum coverage map'],
  ['security-qa.cjs', 'CSP, secrets, workers, storage'],
  ['visual-engine-tests.cjs', 'visual engine unit tests'],
  ['question-bank-qa.cjs', 'question bank structure'],
];
const BROWSER = [
  ['resilience-qa.cjs', 'fault injection'],
  ['a11y-audit.cjs', 'accessibility checks'],
  ['responsive-audit.cjs', 'nine widths'],
  ['perf-baseline.cjs', 'load, LCP, CLS, lesson timing'],
];
const KNOWN = { 'question-bank-qa.cjs': 'one content item awaits a decision' };

function run(file, env) {
  const started = Date.now();
  const r = spawnSync(process.execPath, [path.join('scripts', file)], { cwd: root, env: { ...process.env, ...env }, encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  const last = out.trim().split('\n').filter(Boolean).pop() || '';
  return { file, code: r.status, ms: Date.now() - started, last: last.slice(0, 96) };
}

(async () => {
  const withBrowser = process.argv.includes('--with-browser');
  const rows = [];
  for (const [file, what] of STATIC) rows.push({ ...run(file), what });
  let server = null;
  if (withBrowser) {
    server = spawn('python3', ['-m', 'http.server', '8765', '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
    await new Promise((r) => setTimeout(r, 1200));
    for (const [file, what] of BROWSER) rows.push({ ...run(file, { NTSS_URL: 'http://127.0.0.1:8765/' }), what });
    server.kill();
  }
  let hard = 0;
  console.log('suite'.padEnd(30) + 'exit   ms  what');
  for (const r of rows) {
    const known = r.code !== 0 && KNOWN[r.file];
    if (r.code !== 0 && !known) hard++;
    console.log(r.file.padEnd(30) + String(r.code).padStart(4) + String(r.ms).padStart(6) + '  ' + r.what + (known ? '  (known: ' + KNOWN[r.file] + ')' : ''));
  }
  console.log('\n' + rows.length + ' suites, ' + hard + ' failing');
  process.exit(hard ? 1 : 0);
})();
