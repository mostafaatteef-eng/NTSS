#!/usr/bin/env node
/* Phase 10 — static security and privacy checks for a static learning site.
 *
 *   node scripts/security-qa.cjs
 *
 * Checks the CSP, inline handlers, embedded secrets, external runtime hosts,
 * what the app stores locally, worker timeouts and the data-clearing path.
 * It is not a penetration test.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const jsFiles = fs.readdirSync(root).filter((f) => f.endsWith('.js'));
const html = read('index.html');
const findings = [];
const ok = (m) => findings.push({ level: 'ok', m });
const warn = (m) => findings.push({ level: 'warn', m });

/* CSP */
const csp = (html.match(/Content-Security-Policy[^>]*content="([^"]+)"/i) || [])[1] || '';
if (!csp) warn('No Content-Security-Policy meta tag found');
else {
  const directives = csp.split(';').map((d) => d.trim()).filter(Boolean);
  ok('CSP present: ' + directives.length + ' directives');
  if (/script-src[^;]*'unsafe-inline'/.test(csp)) warn("CSP allows 'unsafe-inline' scripts");
  else ok("CSP blocks inline scripts (no 'unsafe-inline' in script-src)");
  if (/script-src[^;]*'unsafe-eval'/.test(csp)) warn("CSP allows 'unsafe-eval'");
  if (!/object-src/.test(csp)) warn('CSP has no object-src directive');
  if (!/frame-ancestors/.test(csp)) warn('CSP has no frame-ancestors directive (meta CSP cannot set it either)');
}

/* Inline event handlers in generated markup would be blocked by the CSP anyway. */
const inlineHandlers = jsFiles.filter((f) => /<[a-z][^>]*\son(click|change|input|submit|load|error)\s*=/.test(read(f)));
if (inlineHandlers.length) warn('Inline event handlers in: ' + inlineHandlers.join(', '));
else ok('No inline event handlers in generated markup');

/* Secrets */
const secretLike = [];
for (const f of jsFiles) {
  const s = read(f);
  for (const m of s.matchAll(/(api[_-]?key|secret|passwd|password|bearer)\s*[:=]\s*["'][^"']{8,}["']/gi)) secretLike.push(f + ': ' + m[0].slice(0, 40));
}
if (secretLike.length) warn('Possible embedded secrets: ' + secretLike.slice(0, 5).join(' | '));
else ok('No embedded API keys or passwords found in ' + jsFiles.length + ' scripts');

/* External runtime hosts */
const external = new Set();
for (const f of jsFiles) for (const m of read(f).matchAll(/https?:\/\/[a-z0-9.-]+/gi)) external.add(m[0]);
for (const m of html.matchAll(/(?:src|href)="(https?:\/\/[^"]+)"/gi)) external.add(m[1]);
ok('External hosts referenced: ' + (external.size ? [...external].slice(0, 8).join(', ') : 'none'));

/* Local storage keys */
const keys = new Set();
for (const f of jsFiles) for (const m of read(f).matchAll(/localStorage\.(?:setItem|getItem)\(\s*["']([^"']+)["']/g)) keys.add(m[1]);
ok('Local storage keys: ' + ([...keys].join(', ') || 'none'));

/* Worker timeouts */
const workerTimeouts = jsFiles.filter((f) => /Worker\(/.test(read(f))).map((f) => f + (/(setTimeout|timeout)/.test(read(f)) ? ' (has a timeout)' : ' (no timeout found)'));
ok('Workers: ' + (workerTimeouts.join('; ') || 'none'));

/* Clearing path */
const clearable = /Clear saved checkpoint|مسح التدريب المحفوظ|cleared/i.test(read('unified-practice.js') + read('i18n.js'));
ok('A local-data clearing control exists: ' + (clearable ? 'yes' : 'no'));

const bad = findings.filter((f) => f.level === 'warn');
for (const f of findings) console.log((f.level === 'warn' ? 'WARN  ' : 'ok    ') + f.m);
console.log(bad.length ? '\n' + bad.length + ' warning(s)' : '\nNo warnings');
process.exit(0);
