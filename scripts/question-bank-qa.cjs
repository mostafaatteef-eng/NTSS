#!/usr/bin/env node
/* Phase 07 — question-bank audit.
 *
 *   node scripts/question-bank-qa.cjs          summary + hard defects (exit 1 when a hard defect exists)
 *   node scripts/question-bank-qa.cjs --json   full machine-readable report
 *   node scripts/question-bank-qa.cjs --md     markdown report (numbers come from this run)
 *
 * What it can prove: every bank builds exactly as the page builds it (50 items per
 * lesson), every keyed answer exists and points at a real option, no option set
 * repeats the same value, no stem repeats inside a bank, every item carries an
 * explanation, and the answer key agrees with the explanation where the
 * explanation states its arithmetic.
 *
 * What it cannot prove: that a keyed answer is scientifically true, that a
 * distractor is plausible, that an item matches the lesson's teaching sequence,
 * or that a translation is idiomatic. Those need a subject teacher per bank; the
 * report labels them "not measured" instead of scoring them.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const win = {};
const src = fs.readFileSync(path.join(__dirname, 'all-lessons-qa.mjs'), 'utf8');
const list = (name) => [...src.match(new RegExp('const ' + name + '=\\[([\\s\\S]*?)\\];'))[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
for (const f of [...list('curriculum'), ...list('engines')]) new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(win);

const SPECS = [
  ['da', 'EBDAA_DATA_ANALYSIS_UNITS', 'EBDAA_DATA_ANALYSIS_PRACTICE'], ['math', 'EBDAA_MATH_UNITS', 'EBDAA_MATH_PRACTICE'],
  ['en', 'EBDAA_ENGLISH_UNITS', 'EBDAA_ENGLISH_PRACTICE'], ['physics', 'EBDAA_PHYSICS_UNITS', 'EBDAA_PHYSICS_PRACTICE'],
  ['ar', 'EBDAA_ARABIC_UNITS', 'EBDAA_ARABIC_PRACTICE'], ['de', 'EBDAA_GERMAN_UNITS', 'EBDAA_GERMAN_PRACTICE'],
  ['social', 'EBDAA_SOCIAL_STUDIES_UNITS', 'EBDAA_SOCIAL_STUDIES_PRACTICE'], ['civics', 'EBDAA_CIVICS_UNITS', 'EBDAA_CIVICS_PRACTICE'],
  ['economics', 'EBDAA_ECONOMICS_UNITS', 'EBDAA_ECONOMICS_PRACTICE'], ['be', 'EBDAA_BUSINESS_ENGLISH_UNITS', 'EBDAA_BUSINESS_PRACTICE'],
];
/* How each engine keys a choice item: 'index' means answer is the option
 * position; 'value' means answer is the option text itself (AI factory). */
const KEY_MODE = { da: 'index', math: 'index', en: 'index', physics: 'mixed', ar: 'index', de: 'index', social: 'index', civics: 'index', economics: 'index', be: 'index', ai: 'value' };

const normExact = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toLowerCase();
const norm = (s) => normExact(s).replace(/[\u064B-\u065F\u0670]/g, '').replace(/[“”"'’]/g, '');
const skeleton = (s) => norm(s).replace(/-?\d+(?:\.\d+)?/g, '#');
const stem = (q) => String(q.question ?? q.prompt ?? q.stem ?? '');
const nums = (s) => (String(s).match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
const numOf = (s) => { const n = nums(s); return n.length ? n[0] : null; };

/* Arithmetic stated in an explanation, e.g. "k=y/x=2/2=1" or "5 × 4 = 20". */
function arithValues(text) {
  const out = [];
  const t = String(text).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/½/g, '0.5*').replace(/²/g, '^2').replace(/·/g, '*');
  const re = /(-?\d+(?:\.\d+)?)\s*([*\/+\-^])\s*(-?\d+(?:\.\d+)?)(?:\s*([*\/+\-^])\s*(-?\d+(?:\.\d+)?))?(?![a-zA-Z\u0621-\u064A²³\u2070-\u2079])/g;
  let m;
  while ((m = re.exec(t))) {
    const expr = [m[1], m[2], m[3], m[4] || '', m[5] || ''].join(' ').replace(/\^/g, '**');
    if (!/^[\d\s.+\-*/()*]+$/.test(expr)) continue;
    try { const v = Function('"use strict";return (' + expr + ')')(); if (Number.isFinite(v)) out.push(v); } catch (e) { /* not arithmetic */ }
  }
  return out;
}
/* Physics prints its model as a formula string: "A = 2 × 2", "½ × 3 × 2²". */
function formulaValue(formula) {
  let rhs = String(formula || '').split('=').slice(1).join('=').trim();
  rhs = rhs.replace(/\s*\(.*\)\s*$/, '').trim();
  if (!rhs || /[a-zA-Z\u0600-\u06FF]/.test(rhs.replace(/max/g, ''))) return null;
  let expr = rhs.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/½/g, '0.5*').replace(/²/g, '**2');
  const abs = expr.match(/^\|(.+)\|$/);
  if (abs) expr = 'Math.abs(' + abs[1] + ')';
  if (!/^[\d\s.+\-*/()]*$/.test(expr.replace(/Math\.abs/g, ''))) return null;
  try { const v = Function('"use strict";return (' + expr + ')')(); return Number.isFinite(v) ? v : null; } catch (e) { return null; }
}
const close = (a, b) => { const x = Number(a), y = Number(b); if (!Number.isFinite(x) || !Number.isFinite(y)) return false; return Math.abs(x - y) <= Math.max(1e-6, Math.abs(y) * 1e-3); };

/* Cognitive level, derived from what the item asks the learner to do. This is a
 * classification of item format, not a teacher-certified level per item. */
function level(q) {
  const m = String(q.mode || (Array.isArray(q.options) ? 'choice' : 'number'));
  const t = norm(stem(q)) + ' ' + norm(q.kind || q.type || q.heading || '');
  if (m === 'live-code' || /\bcreate\b|\bdesign\b|\bwrite (a|the) (function|program|query)\b/.test(t)) return 'Create';
  if (m === 'order' || /\bwhich is better\b|\bbest (choice|decision|explanation)\b|\bjustify\b|\bevaluate\b|\bcritique\b/.test(t)) return 'Evaluate';
  if (/\bcompare\b|\bclassify\b|\bwhy\b|\bcause\b|\bpattern\b|\bdifference between\b|\bdeduce\b|\binfer\b/.test(t)) return 'Analyze';
  if (m === 'number' || m === 'slider' || m === 'visual-data' || /\bcalculate\b|\bconvert\b|\bapply\b|\bsolve\b|\bfind the\b|\bhow many\b|\bwhat is the total\b/.test(t)) return 'Apply';
  if (/\bwhat does\b|\bwhich (term|word|statement|chart|unit|instrument)\b|\bmeaning\b|\bdefinition\b|\bمعنى\b|\bما المقصود\b|\bتعريف\b|\bاختر المصطلح\b/.test(t)) return 'Understand';
  return 'Remember';
}

function banks() {
  const out = [];
  for (const [subject, catalog, engine] of SPECS) {
    for (let grade = 1; grade <= 3; grade++) {
      for (const [u, unit] of (win[catalog]?.[grade] || []).entries()) {
        for (let i = 0; i < (unit.sessions || []).length; i++) {
          if (subject === 'be' && unit.sessions[i]?.kind === 'project') continue;
          out.push({ subject, grade, u, i, key: [subject, grade, u, i].join(':'), lesson: unit.sessions[i]?.title || '', qs: win[engine].build(grade, u, i) });
        }
      }
    }
  }
  for (const grade of win.EBDAA_GRADES.grades) {
    const units = grade.id === 1 ? win.EBDAA_DATA.names.map((t, u) => ({ sessions: win.EBDAA_DATA.sessions.filter((s) => s.unit === u + 1) })) : grade.subjects[0].units;
    for (const [u, unit] of units.entries()) for (let i = 0; i < unit.sessions.length; i++) out.push({ subject: 'ai', grade: grade.id, u, i, key: ['ai', grade.id, u, i].join(':'), lesson: unit.sessions[i]?.title || '', qs: win.EBDAA_QUESTION_FACTORY.all(grade.id, u, i) });
  }
  return out;
}

function auditBank(b) {
  const conv = KEY_MODE[b.subject];
  const r = { hard: [], review: [], unverifiable: 0, modes: {}, levels: {}, templated: 0, authored: 0, dupStem: 0, noExplain: 0, keyPos: [0, 0, 0, 0, 0, 0], arithOk: 0, arithBad: 0, blankPython: 0, explKey: 0, explOther: 0, skel: new Set(), stems: new Set() };
  b.qs.forEach((q, n) => {
    const at = b.key + '#' + (n + 1);
    const mode = String(q.mode || (Array.isArray(q.options) ? 'choice' : 'number'));
    r.modes[mode] = (r.modes[mode] || 0) + 1;
    const lv = level(q); r.levels[lv] = (r.levels[lv] || 0) + 1;
    const s = norm(stem(q));
    if (!s) r.hard.push(at + ' empty stem');
    if (r.stems.has(s)) r.dupStem++; else r.stems.add(s);
    r.skel.add(skeleton(stem(q)));
    if (q.family || q.params) r.templated++; else r.authored++;
    const expl = String(q.explanation || '').trim();
    if (!expl) { r.noExplain++; r.hard.push(at + ' no explanation'); }

    const opts = Array.isArray(q.options) && q.options.length ? q.options : null;
    const keyed = conv === 'index' || (conv === 'mixed' && mode === 'choice') ? 'index' : 'value';

    if (mode === 'order') {
      const parts = String(q.answer || '').split('|');
      const listed = (opts || []).map(norm);
      if (parts.filter((p) => String(p).trim()).length < 2) r.hard.push(at + ' order answer is not a sequence');
      else if (listed.length && parts.map(norm).sort().join('|') !== listed.slice().sort().join('|')) r.hard.push(at + ' order answer does not use the listed steps');
    } else if (mode === 'live-code') {
      const py = /python/i.test(stem(q));
      const sqlTask = /sql/i.test(stem(q));
      const head = String(q.heading || '');
      if (py && /sql/i.test(head)) r.hard.push(at + ' heading says SQL but the task is Python: ' + head);
      if (sqlTask && /python/i.test(head)) r.hard.push(at + ' heading says Python but the task is SQL: ' + head);
      if (py && !String(q.codeTask?.starter || q.code || '').trim()) r.blankPython++;
      if (!String(q.answer || '').trim()) r.hard.push(at + ' no answer key');
    } else if (opts) {
      const texts = opts.map(normExact);
      if (texts.some((t) => !t)) r.hard.push(at + ' empty option');
      if (new Set(texts).size !== texts.length) r.hard.push(at + ' duplicate option text: ' + opts.join(' | ').slice(0, 100));
      const pure = opts.map((o) => (/^-?\d+(?:\.\d+)?$/.test(String(o).trim()) ? Number(o) : null));
      if (pure.every((v) => v !== null) && new Set(pure).size !== pure.length) r.hard.push(at + ' two options carry the same value: ' + opts.join(' | ').slice(0, 100));
      if (keyed === 'index') {
        const a = q.answer;
        if (!Number.isInteger(a) || a < 0 || a >= opts.length) r.hard.push(at + ' answer index ' + JSON.stringify(a) + ' outside ' + opts.length + ' options');
        else {
          r.keyPos[Math.min(a, 5)]++;
          if (!String(opts[a] ?? '').trim()) r.hard.push(at + ' keyed option is empty');
          /* The explanation should point at the keyed option, never at a distractor. */
          const longEnough = texts.every((t) => t.length >= 5);
          const mention = texts.map((t, k) => (t.length >= 5 && normExact(expl).includes(t) ? k : -1)).filter((k) => k >= 0);
          /* Feedback wording is a content judgement, not a structural defect: report it for review. */
          if (longEnough && mention.length === 1 && mention[0] !== a) { r.review.push(at + ' explanation names option ' + (mention[0] + 1) + ' but the key is option ' + (a + 1)); r.explOther++; }
          else if (!mention.includes(a)) { r.unverifiable++; if (mention.length) r.explOther++; else r.explKey++; }
          else r.explKey++;
        }
      } else {
        const a = q.answer;
        if (!texts.some((t) => t === normExact(a))) r.hard.push(at + ' answer ' + JSON.stringify(a).slice(0, 40) + ' is not among the options');
      }
    } else if (mode === 'number' || mode === 'slider' || typeof q.answer === 'number') {
      if (!Number.isFinite(Number(q.answer))) r.hard.push(at + ' numeric answer is not finite: ' + q.answer);
    } else if (q.answer === undefined || q.answer === null || q.answer === '') r.hard.push(at + ' no answer key');

    /* Arithmetic agreement between the printed working and the key. */
    const keyNum = keyed === 'index' && opts && Number.isInteger(q.answer) ? numOf(opts[q.answer]) : (typeof q.answer === 'number' ? q.answer : numOf(q.answer));
    const fv = q.formula ? formulaValue(q.formula) : null;
    if (fv !== null) { if (q.value !== undefined && !close(fv, q.value)) r.hard.push(at + ' formula ' + q.formula + ' gives ' + fv + ' but value is ' + q.value); else if (keyNum != null && !close(fv, keyNum)) r.hard.push(at + ' formula ' + q.formula + ' gives ' + fv + ' but key is ' + q.answer); else r.arithOk++; }
    else if (keyNum != null && expl && /[0-9][a-zA-Z]/.test(expl)) r.unverifiable++;
    else if (keyNum != null && expl) {
      const vals = arithValues(expl);
      if (!vals.length) r.unverifiable++;
      else if (vals.some((v) => close(v, keyNum))) r.arithOk++;
      else if (vals.length >= 2) { r.arithBad++; r.review.push(at + ' explanation arithmetic does not reach the key ' + q.answer + ': ' + expl.slice(0, 120)); }
      else r.unverifiable++;
    }
  });
  r.distinctStems = r.stems.size;
  r.distinctSkeletons = r.skel.size;
  delete r.stems; delete r.skel;
  return r;
}

const all = banks();
const rep = {}, hard = [], review = [];
let total = 0;
for (const b of all) {
  const d = auditBank(b);
  const s = (rep[b.subject] = rep[b.subject] || { banks: 0, questions: 0, hard: 0, review: 0, dupStem: 0, noExplain: 0, templated: 0, authored: 0, modes: {}, levels: {}, keyPos: [0, 0, 0, 0, 0, 0], lowVariety: 0, arithOk: 0, arithBad: 0, unverifiable: 0, blankPython: 0, explKey: 0, explOther: 0, banksUnder50Stems: 0, variety: [] });
  s.banks++; s.questions += b.qs.length; s.hard += d.hard.length; s.review += d.review.length;
  s.dupStem += d.dupStem; s.noExplain += d.noExplain; s.templated += d.templated; s.authored += d.authored;
  s.arithOk += d.arithOk; s.arithBad += d.arithBad; s.unverifiable += d.unverifiable;
  s.blankPython += d.blankPython; s.explKey += d.explKey; s.explOther += d.explOther;
  for (const [k, v] of Object.entries(d.modes)) s.modes[k] = (s.modes[k] || 0) + v;
  for (const [k, v] of Object.entries(d.levels)) s.levels[k] = (s.levels[k] || 0) + v;
  d.keyPos.forEach((v, k) => { s.keyPos[k] += v; });
  if (d.distinctStems < b.qs.length) s.banksUnder50Stems++;
  if (d.distinctStems <= b.qs.length / 2) s.lowVariety++;
  s.variety.push(d.distinctStems / b.qs.length);
  hard.push(...d.hard); review.push(...d.review); total += b.qs.length;
}
for (const s of Object.values(rep)) { s.meanDistinctStemShare = +(s.variety.reduce((a, v) => a + v, 0) / s.variety.length).toFixed(2); delete s.variety; }

const LV = ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'];
const fmtRow = (k, s) => k.padEnd(9) + 'banks ' + String(s.banks).padStart(3) + '  q ' + String(s.questions).padStart(5) + '  templated ' + String(s.templated).padStart(5) + '  authored ' + String(s.authored).padStart(5) + '  distinctStems/bank ' + s.meanDistinctStemShare.toFixed(2) + '  dupStem ' + String(s.dupStem).padStart(4) + '  noExpl ' + String(s.noExplain).padStart(3) + '  arith ok/bad/unver ' + s.arithOk + '/' + s.arithBad + '/' + s.unverifiable + '  hard ' + s.hard + '  levels ' + LV.map((l) => l[0] + ':' + (s.levels[l] || 0)).join(' ');
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ banks: all.length, questions: total, rep, hard: hard.slice(0, 6000), review: review.slice(0, 6000) }, null, 1));
} else if (process.argv.includes('--md')) {
  const L = [];
  L.push('# Question bank audit (phase 07)', '', 'Generated by `node scripts/question-bank-qa.cjs --md` on ' + new Date().toISOString().slice(0, 10) + '. Every number below comes from that run over the real engines.', '');
  L.push('| Subject | Banks | Questions | Templated | Authored | Distinct stems per 50 | Repeated stems | Missing explanation | Arithmetic checked / contradicted / unverifiable | Hard defects |', '|---|---|---|---|---|---|---|---|---|---|');
  for (const [k, s] of Object.entries(rep)) L.push('| ' + k + ' | ' + s.banks + ' | ' + s.questions + ' | ' + s.templated + ' | ' + s.authored + ' | ' + s.meanDistinctStemShare.toFixed(2) + ' | ' + s.dupStem + ' | ' + s.noExplain + ' | ' + s.arithOk + ' / ' + s.arithBad + ' / ' + s.unverifiable + ' | ' + s.hard + ' |');
  L.push('', '## Where the keyed answer sits (choice items)', '', 'A bank whose key always lands in the same position can be answered without reading it.', '', '| Subject | Option 1 | Option 2 | Option 3 | Option 4 |', '|---|---|---|---|---|');
  for (const [k, s] of Object.entries(rep)) L.push('| ' + k + ' | ' + s.keyPos.slice(0, 4).join(' | ') + ' |');
  L.push('', '## Item formats in use', '', '| Subject | Formats |', '|---|---|');
  for (const [k, s] of Object.entries(rep)) L.push('| ' + k + ' | ' + Object.entries(s.modes).map(([m, v]) => m + ': ' + v).join(', ') + ' |');
  L.push('', '## Banks with the fewest distinct prompts', '', 'A bank built from five stems repeated with new numbers measures one concept, not fifty.', '', '| Bank | Distinct prompts of 50 |', '|---|---|');
  const worst = all.map((b) => ({ key: b.key, n: new Set(b.qs.map((q) => skeleton(stem(q)))).size })).sort((a, b) => a.n - b.n).slice(0, 12);
  for (const w of worst) L.push('| ' + w.key + ' | ' + w.n + ' |');
  L.push('', '## Feedback wording', '', 'Explanations that name the keyed option: ' + Object.values(rep).reduce((a, s) => a + s.explKey, 0) + '. Explanations that name a distractor and never the key: ' + Object.values(rep).reduce((a, s) => a + s.explOther, 0) + '.');
  L.push('', '## Cognitive level (derived from item format)', '', '| Subject | ' + LV.join(' | ') + ' |', '|---|' + LV.map(() => '---').join('|') + '|');
  for (const [k, s] of Object.entries(rep)) L.push('| ' + k + ' | ' + LV.map((l) => s.levels[l] || 0).join(' | ') + ' |');
  L.push('', '## Not measured', '', 'Correctness of a keyed answer, plausibility of a distractor, fit to the lesson teaching sequence, difficulty calibration and translation quality are not measurable by a script. Each needs a subject teacher reading the bank.', '');
  if (hard.length) L.push('## Hard defects', '', ...hard.slice(0, 60).map((h) => '- ' + h), '');
  if (review.length) L.push('## Needs review', '', ...review.slice(0, 60).map((h) => '- ' + h), '');
  console.log(L.join('\n'));
} else {
  console.log('banks ' + all.length + ', questions ' + total);
  for (const [k, s] of Object.entries(rep)) console.log(fmtRow(k, s));
  console.log('HARD defects: ' + hard.length + '   REVIEW items: ' + review.length);
  console.log('feedback: explanation names the key ' + Object.values(rep).reduce((a, s) => a + s.explKey, 0) + ', names another option only ' + Object.values(rep).reduce((a, s) => a + s.explOther, 0) + ', Python items with a blank editor ' + Object.values(rep).reduce((a, s) => a + s.blankPython, 0));
  hard.slice(0, 25).forEach((h) => console.log('  H ' + h));
  review.slice(0, 10).forEach((h) => console.log('  R ' + h));
}
process.exit(hard.length ? 1 : 0);
