/* Guards the visual explanations in ai-explain.js: every lesson must keep at least
 * two concept figures and a worked example with a table and a chart, in both
 * languages, with Arabic-Indic digits in the Arabic copy and no caption that
 * restates the lesson's remember line.
 *
 *   node scripts/visual-explanations-qa.mjs
 */
import fs from "node:fs";
import vm from "node:vm";

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync("ai-explain.js", "utf8"), ctx);
const TABLE = ctx.window.NTSS_EXPLAIN || {};
const keys = Object.keys(TABLE);

const problems = [];
const fail = (key, msg) => problems.push(`${key}: ${msg}`);
const pair = (key, where, value) => {
  if (!value || typeof value !== "object") return fail(key, `${where} is not an { en, ar } pair`);
  for (const lang of ["en", "ar"]) {
    const text = value[lang];
    if (typeof text !== "string" || !text.trim()) fail(key, `${where}.${lang} is empty`);
    else if (lang === "ar" && /[0-9]/.test(text) && !/[A-Za-z]/.test(text)) fail(key, `${where}.ar uses Western digits`);
  }
};
const words = (text) => String(text).toLowerCase().replace(/[^a-z0-9\u0600-\u06FF ]/g, " ").split(/\s+/).filter((w) => w.length > 3);
const longestSharedRun = (a, b) => {
  const set = new Set(words(b));
  let run = 0, best = 0;
  for (const word of words(a)) { run = set.has(word) ? run + 1 : 0; best = Math.max(best, run); }
  return best;
};

let figures = 0, charts = 0, rows = 0;
if (keys.length !== 54) problems.push(`ai-explain.js holds ${keys.length} lessons, expected 54`);

for (const key of keys) {
  const record = TABLE[key];
  const visual = record.visual;
  if (!visual) { fail(key, "has no visual explanation"); continue; }
  const remember = record.en && record.en.full && record.en.full.remember;
  const list = Array.isArray(visual.figures) ? visual.figures : visual.concept ? [visual.concept] : [];
  if (list.length < 2) fail(key, `has ${list.length} concept figure(s), expected at least 2`);
  list.forEach((figure, i) => {
    figures++;
    if (!["flow", "compare", "layers"].includes(figure.kind)) fail(key, `figure ${i} has kind ${figure.kind}`);
    if (!Array.isArray(figure.items) || figure.items.length < 2) fail(key, `figure ${i} has too few items`);
    (figure.items || []).forEach((item, j) => {
      pair(key, `figure ${i} item ${j}`, item);
      if (item.sub) pair(key, `figure ${i} item ${j} sub`, item.sub);
    });
    if (figure.title) pair(key, `figure ${i} title`, figure.title);
    if (figure.caption) {
      pair(key, `figure ${i} caption`, figure.caption);
      if (remember && longestSharedRun(figure.caption.en, remember) >= 4) fail(key, `figure ${i} caption repeats the remember line`);
    }
  });
  const example = visual.example;
  if (!example) { fail(key, "has no worked example"); continue; }
  const table = example.table;
  if (!table || !Array.isArray(table.rows) || table.rows.length < 2) fail(key, "worked-example table needs at least 2 rows");
  if (!table || !Array.isArray(table.headers.en) || table.headers.en.length < 2) fail(key, "worked-example table needs at least 2 columns");
  (table ? table.rows : []).forEach((row, i) => {
    rows++;
    if (row.length !== table.headers.en.length) fail(key, `table row ${i} has ${row.length} cells for ${table.headers.en.length} headers`);
    row.forEach((cell, j) => pair(key, `table row ${i} cell ${j}`, cell));
  });
  const chart = example.chart;
  if (!chart) fail(key, "worked example has no chart");
  else {
    charts++;
    if (!["bar", "line"].includes(chart.kind)) fail(key, `chart kind ${chart.kind}`);
    if (!Array.isArray(chart.values) || chart.values.length < 2) fail(key, "chart needs at least 2 values");
    else if (chart.values.length !== (chart.labels || []).length) fail(key, "chart values and labels differ in length");
    else if (chart.values.some((v) => typeof v !== "number" || !isFinite(v) || v < 0)) fail(key, "chart holds a value that cannot be drawn");
    else if (chart.max !== undefined && Math.max(...chart.values) > chart.max) fail(key, "a chart value is above max");
    (chart.labels || []).forEach((label, i) => pair(key, `chart label ${i}`, label));
    if (chart.axisLabel) pair(key, "chart axisLabel", chart.axisLabel);
    if (chart.highlight) {
      if (typeof chart.highlight.value !== "number") fail(key, "highlight value is not a number");
      pair(key, "chart highlight label", chart.highlight.label);
    }
  }
  if (example.note) {
    pair(key, "worked-example note", example.note);
    if (remember && longestSharedRun(example.note.en, remember) >= 4) fail(key, "worked-example note repeats the remember line");
  }
}

console.log(`Visual explanations: ${keys.length} lessons, ${figures} concept figures, ${charts} charts, ${rows} table rows.`);
if (problems.length) {
  for (const problem of problems) console.error(" -", problem);
  console.error(`${problems.length} problem(s)`);
  process.exit(1);
}
console.log("Every lesson keeps two concept figures and a worked-example table and chart in both languages.");
