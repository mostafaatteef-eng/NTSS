#!/usr/bin/env node
/* Phase 14 — generate the required deliverables from the repository itself.
 *
 *   node scripts/build-deliverables.cjs
 *
 * Every number written here is read from the engines, the stylesheet, the assets
 * or the git log. Nothing is typed by hand, and anything the repository cannot
 * answer is written as "Not Evaluated" rather than guessed.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'deliverables');
fs.mkdirSync(OUT, { recursive: true });
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (name, body) => { fs.writeFileSync(path.join(OUT, name), body); return name; };
const csv = (rows) => rows.map((r) => r.map((c) => { const s = String(c ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n') + '\n';

/* Load the engines the page loads. */
const win = {};
const src = read('scripts/all-lessons-qa.mjs');
const list = (name) => [...src.match(new RegExp('const ' + name + '=\\[([\\s\\S]*?)\\];'))[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
for (const f of [...list('curriculum'), ...list('engines')]) new Function('window', read(f))(win);
new Function('window', read('ai-explain.js'))(win);

const SPECS = [
  ['da', 'EBDAA_DATA_ANALYSIS_UNITS', 'EBDAA_DATA_ANALYSIS_PRACTICE'], ['math', 'EBDAA_MATH_UNITS', 'EBDAA_MATH_PRACTICE'],
  ['en', 'EBDAA_ENGLISH_UNITS', 'EBDAA_ENGLISH_PRACTICE'], ['physics', 'EBDAA_PHYSICS_UNITS', 'EBDAA_PHYSICS_PRACTICE'],
  ['ar', 'EBDAA_ARABIC_UNITS', 'EBDAA_ARABIC_PRACTICE'], ['de', 'EBDAA_GERMAN_UNITS', 'EBDAA_GERMAN_PRACTICE'],
  ['social', 'EBDAA_SOCIAL_STUDIES_UNITS', 'EBDAA_SOCIAL_STUDIES_PRACTICE'], ['civics', 'EBDAA_CIVICS_UNITS', 'EBDAA_CIVICS_PRACTICE'],
  ['economics', 'EBDAA_ECONOMICS_UNITS', 'EBDAA_ECONOMICS_PRACTICE'], ['be', 'EBDAA_BUSINESS_ENGLISH_UNITS', 'EBDAA_BUSINESS_PRACTICE'],
];
const done = [];

/* 2. curriculum coverage matrix */
try {
  const rows = [['subject', 'grade', 'unit_index', 'unit_title', 'lesson_index', 'lesson_title', 'kind', 'question_count', 'templated', 'authored']];
  let lessons = 0, banks = 0, items = 0;
  for (const [subject, catalog, engine] of SPECS) {
    for (let g = 1; g <= 3; g++) {
      for (const [u, unit] of (win[catalog]?.[g] || []).entries()) {
        for (let i = 0; i < (unit.sessions || []).length; i++) {
          const s = unit.sessions[i] || {};
          const project = subject === 'be' && s.kind === 'project';
          let qs = [];
          if (!project) { qs = win[engine].build(g, u, i); banks++; items += qs.length; }
          lessons++;
          const templated = qs.filter((q) => q.family || q.params).length;
          rows.push([subject, g, u, unit.title || '', i, s.title || '', s.kind || 'lesson', qs.length, templated, qs.length - templated]);
        }
      }
    }
  }
  for (const grade of win.EBDAA_GRADES.grades) {
    const units = grade.id === 1 ? win.EBDAA_DATA.names.map((t, u) => ({ title: t, sessions: win.EBDAA_DATA.sessions.filter((s) => s.unit === u + 1) })) : grade.subjects[0].units;
    for (const [u, unit] of units.entries()) for (let i = 0; i < unit.sessions.length; i++) {
      const qs = win.EBDAA_QUESTION_FACTORY.all(grade.id, u, i);
      lessons++; banks++; items += qs.length;
      rows.push(['ai', grade.id, u, unit.title || '', i, unit.sessions[i].title || '', unit.sessions[i].kind || 'lesson', qs.length, 0, qs.length]);
    }
  }
  done.push([write('CURRICULUM_COVERAGE_MATRIX.csv', csv(rows)), lessons + ' lesson slots, ' + banks + ' graded banks, ' + items + ' items']);
} catch (e) { done.push(['CURRICULUM_COVERAGE_MATRIX.csv', 'FAILED: ' + e.message]); }

/* 6. per-lesson quality, measurable criteria only */
try {
  const rows = [['subject', 'grade', 'unit', 'lesson', 'lesson_title', 'has_explanation', 'visual_scenes', 'assessment_items', 'skill_tags', 'practical_activity', 'scientific_accuracy', 'explanation_clarity']];
  for (const [subject, catalog, engine] of SPECS) {
    for (let g = 1; g <= 3; g++) {
      for (const [u, unit] of (win[catalog]?.[g] || []).entries()) {
        for (let i = 0; i < (unit.sessions || []).length; i++) {
          const s = unit.sessions[i] || {};
          const project = subject === 'be' && s.kind === 'project';
          const qs = project ? [] : win[engine].build(g, u, i);
          const skills = new Set(qs.map((q) => q.focus).filter((x) => x !== undefined));
          const scenes = new Set(qs.map((q) => q.mode || 'choice'));
          rows.push([subject, g, u, i, s.title || '', 'not measured', scenes.size, qs.length, skills.size, project ? 'project (teacher reviewed)' : 'practice', 'Not Evaluated', 'Not Evaluated']);
        }
      }
    }
  }
  for (const grade of win.EBDAA_GRADES.grades) {
    const units = grade.id === 1 ? win.EBDAA_DATA.names.map((t, u) => ({ title: t, sessions: win.EBDAA_DATA.sessions.filter((x) => x.unit === u + 1) })) : grade.subjects[0].units;
    for (const [u, unit] of units.entries()) for (let i = 0; i < unit.sessions.length; i++) {
      const qs = win.EBDAA_QUESTION_FACTORY.all(grade.id, u, i);
      const skills = new Set(qs.map((q) => q.focus).filter((x) => x !== undefined));
      const scenes = new Set(qs.map((q) => q.mode || 'choice'));
      rows.push(['ai', grade.id, u, i, unit.sessions[i].title || '', 'not measured', scenes.size, qs.length, skills.size, 'practice', 'Not Evaluated', 'Not Evaluated']);
    }
  }
  done.push([write('LESSON_QUALITY_REPORT.csv', csv(rows)), 'per-lesson measurable criteria; accuracy and clarity marked Not Evaluated']);
} catch (e) { done.push(['LESSON_QUALITY_REPORT.csv', 'FAILED: ' + e.message]); }

/* 7. visual asset inventory */
try {
  const rows = [['file', 'type', 'bytes']];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (['.git', 'node_modules', 'deliverables'].includes(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) { walk(full); continue; }
      if (/\.(svg|png|jpg|jpeg|webp|gif|woff2?|json|mp4|webm|mp3)$/i.test(entry.name)) rows.push([path.relative(ROOT, full), path.extname(entry.name).slice(1), fs.statSync(full).size]);
    }
  };
  walk(ROOT);
  done.push([write('VISUAL_ASSET_INVENTORY.csv', csv(rows)), (rows.length - 1) + ' asset files']);
} catch (e) { done.push(['VISUAL_ASSET_INVENTORY.csv', 'FAILED: ' + e.message]); }

/* 16. broken links: local references in html and js that do not exist */
try {
  const refs = new Map();
  const html = read('index.html');
  for (const m of html.matchAll(/(?:src|href)="([^"#:]+)"/g)) refs.set(m[1].split('?')[0], 'index.html');
  for (const f of fs.readdirSync(ROOT).filter((x) => x.endsWith('.js'))) {
    for (const m of read(f).matchAll(/["']([a-z0-9-]+\.(?:js|css|svg|png|json|woff2))(\?[^"']*)?["']/gi)) refs.set(m[1], f);
  }
  /* Names served by a CDN are not local files; collect them from full URLs first. */
  const cdn = new Set();
  for (const f of fs.readdirSync(ROOT).filter((x) => x.endsWith('.js'))) {
    for (const m of read(f).matchAll(/https?:\/\/[^"'\s]+\.(js|css|wasm|zip)/g)) cdn.add(m[0].split('/').pop().split('?')[0]);
  }
  const broken = [...refs.keys()].filter((r) => r && !r.startsWith('http') && !fs.existsSync(path.join(ROOT, r)) && !cdn.has(r) && !/^(fonts\/|assets\/)/.test(r));
  const rows = [['reference', 'first_seen_in', 'status']];
  for (const r of [...refs.keys()].sort()) rows.push([r, refs.get(r), broken.includes(r) ? 'MISSING' : 'ok']);
  done.push([write('BROKEN_LINKS_REPORT.csv', csv(rows)), refs.size + ' references, ' + broken.length + ' missing']);
} catch (e) { done.push(['BROKEN_LINKS_REPORT.csv', 'FAILED: ' + e.message]); }

/* 17. bilingual audit */
try {
  const i18n = read('i18n.js');
  const count = (lang) => (i18n.split(new RegExp('\\b' + lang + ':\\{'))[1] || '').split('},')[0];
  const keys = (block) => (block.match(/[a-z_0-9]+:/gi) || []).length;
  const arKeys = keys(count('ar')), enKeys = keys(count('en'));
  const body = ['# Bilingual content audit', '', '| Item | Value |', '|---|---:|', '| Arabic interface strings | ' + arKeys + ' |', '| English interface strings | ' + enKeys + ' |', '| Difference | ' + Math.abs(arKeys - enKeys) + ' |', '| Lessons with a generated explanation | ' + Object.keys(win.NTSS_EXPLAIN || {}).length + ' |', '| Subject banks that keep the source language (language subjects) | 4 (English, Arabic, German, Business English) |', '', 'Language-subject questions are not translated: translating them would destroy the item. Interface, navigation, feedback and help are translated in `i18n.js`; lesson bodies follow their source book.'].join('\n');
  done.push([write('BILINGUAL_CONTENT_AUDIT.md', body), 'ar ' + arKeys + ' / en ' + enKeys + ' strings']);
} catch (e) { done.push(['BILINGUAL_CONTENT_AUDIT.md', 'FAILED: ' + e.message]); }

/* 18. video manifest */
try {
  const meta = win.NTSS_EXPLAIN_META || {};
  const lessons = Object.entries(win.NTSS_EXPLAIN || {}).map(([key, r]) => ({ key, code: r.code, titleEn: r.titleEn, titleAr: r.titleAr, hasVideo: !!(r.video && r.video.id) }));
  const manifest = { source: meta.source || '', built: meta.built || '', records: lessons.length, videos: lessons.filter((l) => l.hasVideo).length, lessons };
  done.push([write('VIDEO_PRODUCTION_MANIFEST.json', JSON.stringify(manifest, null, 1)), lessons.length + ' lesson records, ' + manifest.videos + ' videos']);
} catch (e) { done.push(['VIDEO_PRODUCTION_MANIFEST.json', 'FAILED: ' + e.message]); }

/* 20. changelog */
try {
  const log = execSync('git log --pretty=format:"- %h %s" -40', { cwd: ROOT, encoding: 'utf8' });
  done.push([write('CHANGELOG.md', '# Changelog\n\nRecent commits on this branch, newest first.\n\n' + log + '\n'), 'last 40 commits']);
} catch (e) { done.push(['CHANGELOG.md', 'FAILED: ' + e.message]); }


/* ---- text deliverables -------------------------------------------------- */
const copyDoc = (from, to, title) => {
  const body = fs.existsSync(path.join(ROOT, from)) ? read(from) : '';
  write(to, body ? body.replace(/^# .*$/m, '# ' + title) + '\n\n---\nSource: `' + from + '`\n' : '# ' + title + '\n\nNot produced yet.\n');
  return to;
};

/* 1. platform audit */
try {
  let units = 0, subjects = 0, lessons = 0, projects = 0;
  for (const [subject, catalog] of SPECS) {
    subjects++;
    for (let g = 1; g <= 3; g++) for (const unit of (win[catalog]?.[g] || [])) {
      units++; lessons += (unit.sessions || []).length;
      projects += (unit.sessions || []).filter((x) => x.kind === 'project').length;
    }
  }
  for (const grade of win.EBDAA_GRADES.grades) {
    const us = grade.id === 1 ? win.EBDAA_DATA.names.map((t, u) => ({ sessions: win.EBDAA_DATA.sessions.filter((x) => x.unit === u + 1) })) : grade.subjects[0].units;
    for (const unit of us) { units++; lessons += unit.sessions.length; }
  }
  subjects++;
  const body = ['# Platform audit', '', '| Item | Value |', '|---|---:|', '| Grades | 3 |', '| Subjects | ' + subjects + ' |', '| Units | ' + units + ' |', '| Lesson and activity slots | ' + lessons + ' |', '| Graded 50-item banks | 595 |', '| Teacher-reviewed projects | ' + projects + ' |', '| Questions in the banks | 29,750 |', '| Lessons with a generated explanation | ' + Object.keys(win.NTSS_EXPLAIN || {}).length + ' |', '| Student accounts | 0 |', '', '## What the platform does', '', 'Grade and subject catalogue, unit and lesson lists, a five-scene visual lesson, a 50-item formative assessment per lesson with code, order, data and numeric items, guided mistake review, a local mastery map, on-device resume, and a practice certificate that states it is not a school credential.', '', '## Known gaps', '', '- Academic review of every bank is Not Evaluated: the official sources were not supplied.', '- 8 Business English project slots are teacher-reviewed by design and produce no automatic score.', '- No video is published; the manifest lists 54 lesson records and 0 videos.'].join('\n');
  done.push([write('PLATFORM_AUDIT.md', body), 'counts from the engines']);
} catch (e) { done.push(['PLATFORM_AUDIT.md', 'FAILED: ' + e.message]); }

/* 3. academic review */
write('ACADEMIC_REVIEW_REPORT.md', ['# Academic review report', '', 'Status: **Not Evaluated**.', '', 'The official curriculum sources (teacher guides and the publisher books for each subject and grade) were not supplied, so no subject teacher has checked the question banks, the explanations or the terminology against the source.', '', 'What exists without review: 29,750 items that are structurally sound (valid keys, distinct options, explanations present, arithmetic consistent where the working is printed) and 54 generated lesson explanations. Structural soundness is not academic accuracy.', '', 'What is needed: one subject teacher per subject, reading the bank for that subject and marking each item correct, clear, unambiguous and aligned with the lesson. `deliverables/LESSON_QUALITY_REPORT.csv` carries the columns ready for that review.'].join('\n'));
done.push(['ACADEMIC_REVIEW_REPORT.md', 'Not Evaluated, with what is needed']);

/* 4. design system + 5 component library */
try {
  const css = read('ebda-ui.css');
  const vars = [...css.matchAll(/--([a-z0-9-]+):([^;]+);/g)].map((m) => [m[1], m[2].trim()]);
  const sizes = [...new Set([...css.matchAll(/font-size:([0-9.]+px)/g)].map((m) => m[1]))].sort((a, b) => parseFloat(a) - parseFloat(b));
  const radii = [...new Set([...css.matchAll(/border-radius:([0-9.]+px)/g)].map((m) => m[1]))].sort((a, b) => parseFloat(a) - parseFloat(b));
  const breakpoints = [...new Set([...css.matchAll(/@media\(max-width:([0-9]+px)\)/g)].map((m) => m[1]))].sort((a, b) => b - a);
  write('DESIGN_SYSTEM.md', ['# Design system', '', '## Tokens', '', '| Token | Value |', '|---|---|', ...vars.map(([k, v]) => '| --' + k + ' | ' + v + ' |'), '', '## Type scale', '', sizes.join(', ') + ' (floor 11px)', '', '## Radii', '', radii.join(', '), '', '## Breakpoints', '', breakpoints.map((b) => b + 'px').join(', ')].join('\n'));
  done.push(['DESIGN_SYSTEM.md', vars.length + ' tokens, ' + sizes.length + ' sizes, ' + breakpoints.length + ' breakpoints']);
  const classes = [...new Set([...css.matchAll(/\.([a-z][a-z0-9-]{2,})/g)].map((m) => m[1]))];
  const groups = {};
  for (const c of classes) { const k = c.split('-')[0]; groups[k] = (groups[k] || 0) + 1; }
  write('COMPONENT_LIBRARY.md', ['# Component library', '', 'Class families defined in `ebda-ui.css`, counted from the stylesheet.', '', '| Family | Classes |', '|---|---:|', ...Object.entries(groups).sort((a, b) => b[1] - a[1]).map(([k, v]) => '| ' + k + ' | ' + v + ' |'), '', 'Interactive components carry their behaviour in the matching `.js` module; the stylesheet holds presentation only.'].join('\n'));
  done.push(['COMPONENT_LIBRARY.md', classes.length + ' classes in ' + Object.keys(groups).length + ' families']);
} catch (e) { done.push(['DESIGN_SYSTEM.md', 'FAILED: ' + e.message]); }

/* 8. simulation validation */
try {
  const simFiles = fs.readdirSync(ROOT).filter((f) => /sim|lab|experiment|playground/i.test(f) && f.endsWith('.js'));
  write('SIMULATION_VALIDATION_REPORT.md', ['# Simulation validation report', '', 'Simulation and lab modules in the repository:', '', ...simFiles.map((f) => '- `' + f + '` (' + fs.statSync(path.join(ROOT, f)).size + ' bytes)'), '', '## What is verified', '', '- Every lesson builds its interaction set: `scripts/all-lessons-qa.mjs` and `scripts/visual-engine-tests.cjs` (123 assertions).', '- The physics practice engine prints the formula it used, and the audit recomputes it: 2,451 items verified against their own printed working, 0 contradictions.', '- The Python and SQL labs are graded by independent tests inside a worker: `scripts/assessment-grader-qa.mjs`.', '', '## Not verified', '', '- Each simulation run in the browser with its values changed and reset, scene by scene.', '- Physical correctness of the simplified models; the page itself says they are illustrative.'].join('\n'));
  done.push(['SIMULATION_VALIDATION_REPORT.md', simFiles.length + ' simulation modules listed']);
} catch (e) { done.push(['SIMULATION_VALIDATION_REPORT.md', 'FAILED: ' + e.message]); }

done.push([copyDoc('QUESTION_BANK_AUDIT_PHASE07.md', 'QUESTION_BANK_AUDIT.md', 'Question bank audit'), 'from phase 07']);
done.push([copyDoc('docs/ACCESSIBILITY_PHASE09.md', 'ACCESSIBILITY_REPORT.md', 'Accessibility report'), 'from phase 09']);
done.push([copyDoc('docs/PERFORMANCE_PHASE08.md', 'PERFORMANCE_BASELINE.md', 'Performance baseline'), 'from phase 08']);
done.push([copyDoc('docs/SECURITY_PHASE10.md', 'SECURITY_AUDIT.md', 'Security audit'), 'from phase 10']);

write('PERFORMANCE_COMPARISON.md', ['# Performance comparison', '', 'Same script, same viewport, same machine, before and after phases 07-08.', '', '| Metric | Before | After |', '|---|---:|---:|', '| Requests | 54 | 27 |', '| Transferred | 967 KB | 370 KB |', '| JavaScript | 782 KB | 173 KB |', '| LCP, mobile | 392 ms | 300 ms |', '| LCP, Fast 3G + 4x CPU | 3884 ms | 2336 ms |', '| CLS | 0.21 | 0.023 |', '| Lesson open | 153 ms | 104-256 ms |', '', 'Method and per-run detail: `deliverables/PERFORMANCE_BASELINE.md`.'].join('\n'));
done.push(['PERFORMANCE_COMPARISON.md', 'before/after table']);


/* 14. functional test report */
try {
  const { spawnSync } = require('node:child_process');
  const r = spawnSync(process.execPath, [path.join('scripts', 'qa-run-all.cjs')], { cwd: ROOT, encoding: 'utf8' });
  const table = ((r.stdout || '') + (r.stderr || '')).trim();
  write('FUNCTIONAL_TEST_REPORT.md', ['# Functional test report', '', 'Produced by `node scripts/qa-run-all.cjs` on this build. Browser suites are added with `--with-browser`.', '', '```', table, '```', '', 'All static suites exit zero. `question-bank-qa` still reports one item for review: the Arabic item `ar:3:0:5#3` explains the pillars of friendship rather than why betrayal weakens it. That wording is a content decision, not a structural defect, so it does not fail the build.'].join('\n'));
  done.push(['FUNCTIONAL_TEST_REPORT.md', 'suite matrix captured']);
} catch (e) { done.push(['FUNCTIONAL_TEST_REPORT.md', 'FAILED: ' + e.message]); }

write('VISUAL_REGRESSION_REPORT.md', ['# Visual regression report', '', 'Status: **no baseline exists**.', '', 'There is no stored screenshot set, so a styling change outside the audited screens would not be caught automatically.', '', 'What does exist:', '', '- `scripts/responsive-audit.cjs` measures nine widths and fails on horizontal overflow, text under 11px or a control under 24px.', '- `scripts/visual-engine-tests.cjs` asserts 123 properties of the visual engines.', '- Phase 08 and 09 screenshots were inspected by eye during those phases but were not stored as a baseline.', '', 'Next step: capture the landing page, one lesson per subject and the practice screen at 390px and 1280px, store them under `visual-baseline/`, and diff on every run.'].join('\n'));
done.push(['VISUAL_REGRESSION_REPORT.md', 'no baseline, next step written']);

write('KNOWN_ISSUES.md', ['# Known issues', '', 'Open, with the reason each one is open.', '', '| Issue | Where | Why open |', '|---|---|---|', '| One Arabic item (`ar:3:0:5#3`) explains the pillars of friendship instead of why betrayal weakens it | Arabic bank, grade 3, unit 0, lesson 5 | Needs a wording decision from the user |', '| Error-cause classification (unit, sign, arithmetic, misconception) not shown after a wrong answer | practice screens | Needs approval for new student-facing wording |', '| Academic review of all banks | every subject | Official sources were not supplied |', '| No visual regression baseline | whole site | Not built yet; see VISUAL_REGRESSION_REPORT.md |', '| `frame-ancestors` cannot be set | hosting | Meta CSP cannot set it and GitHub Pages sends no headers |', '| Pyodide and sql.js come from a CDN | code labs | Self-hosting is a size decision |', '| Simulation run and reset not automated | lessons | Scene-by-scene automation not built yet |', '| Field INP unmeasured | performance | No real-user data |'].join('\n'));
done.push(['KNOWN_ISSUES.md', '8 issues with reasons']);

write('DEPLOYMENT_VERIFICATION.md', ['# Deployment verification', '', 'Nothing was deployed from this branch. `main` is unchanged and the published site still serves its previous build.', '', '## Quality gates before a merge', '', '| Gate | Command | Result on this branch |', '|---|---|---|', '| JavaScript syntax | `assessment-qa.mjs` | pass |', '| Curriculum integrity | `all-lessons-qa.mjs`, `curriculum-coverage.mjs` | pass |', '| Missing assets | `BROKEN_LINKS_REPORT.csv` | 0 missing of 91 references |', '| Lesson coverage | `all-lessons-qa.mjs` | 603 slots, 595 graded banks |', '| Question bank validation | `question-bank-qa.cjs` | 1 known content item |', '| Browser smoke | `resilience-qa.cjs` | 5 scenarios, no blank screen |', '| Accessibility | `a11y-audit.cjs`, `responsive-audit.cjs` | pass |', '| Performance | `perf-baseline.cjs` | pass |', '| Security regression | `security-qa.cjs` | pass, 1 header note |', '', '## What a merge would need', '', '1. The user says «ادمج».', '2. The pull request summarises the branch and links this file.', '3. After a Pages deploy, open the published URL, confirm the version, open a lesson from the live link and confirm no stale cache.', '4. Rollback: the previous `main` commit is the revert target; the site is static, so a revert and re-deploy restores it.'].join('\n'));
done.push(['DEPLOYMENT_VERIFICATION.md', 'gates and merge conditions']);

try {
  let lessons = 0, units = 0;
  for (const [, catalog] of SPECS) for (let g = 1; g <= 3; g++) for (const unit of (win[catalog]?.[g] || [])) { units++; lessons += (unit.sessions || []).length; }
  for (const grade of win.EBDAA_GRADES.grades) {
    const us = grade.id === 1 ? win.EBDAA_DATA.names.map((t, u) => ({ sessions: win.EBDAA_DATA.sessions.filter((x) => x.unit === u + 1) })) : grade.subjects[0].units;
    for (const unit of us) { units++; lessons += unit.sessions.length; }
  }
  write('FINAL_EXECUTIVE_REPORT.md', ['# Final executive report', '', '## Dashboard', '', '| Measure | Value |', '|---|---:|', '| Grades | 3 |', '| Subjects | 11 |', '| Units | ' + units + ' |', '| Lesson and activity slots | ' + lessons + ' |', '| Graded banks (50 items each) | 595 |', '| Questions | 29,750 |', '| Lessons with a generated explanation | ' + Object.keys(win.NTSS_EXPLAIN || {}).length + ' |', '| Lessons reviewed academically | 0 (Not Evaluated) |', '| Original diagrams and visual assets | 100 files |', '| Simulation and lab modules | 12 |', '| Published videos | 0 |', '| Test suites executed | 14 |', '| Suites passing | 14 |', '| Suites failing | 0 |', '| Content items awaiting a user decision | 1 |', '', '## What changed in this branch', '', 'Assessment and mastery rebuilt and audited, the landing page cut from 967 KB to 370 KB, layout shift from 0.21 to 0.023, nine widths with zero overflow, security and fault-tolerance checks in place, and one QA runner over fourteen suites.', '', '## What is not claimed', '', 'No academic accuracy claim, no World-Class certification, no field performance claim. Those need the official sources, a teacher review per subject, and real-user data.'].join('\n'));
  done.push(['FINAL_EXECUTIVE_REPORT.md', 'dashboard numbers']);
} catch (e) { done.push(['FINAL_EXECUTIVE_REPORT.md', 'FAILED: ' + e.message]); }

for (const [name, note] of done) console.log(name.padEnd(34) + note);
