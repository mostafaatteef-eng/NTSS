/* Checks the maths and the assets the visual lessons depend on.
 *
 *   node scripts/visual-engine-tests.cjs
 *
 * The point is academic accuracy: the numbers a student sees in a scene come from
 * these functions, so a wrong value here is a wrong lesson.
 */
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const M = require("../visual-engine/math.js");

let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (cond) { pass++; return; }
  fail++;
  console.error("FAIL  " + name + (detail ? "  → " + detail : ""));
};
const near = (a, b, tol) => Math.abs(a - b) <= (tol === undefined ? 1e-6 : tol);

/* ---------- normal distribution ---------- */
ok("erf(1) = 0.8427008", near(M.erf(1), 0.8427008, 1e-6), M.erf(1));
ok("erf(-1) is symmetric", near(M.erf(-1), -M.erf(1), 1e-12));
ok("Φ(0) = 0.5", near(M.normalCdf(0), 0.5, 1e-9));
ok("Φ(1.96) = 0.975", near(M.normalCdf(1.96), 0.975, 5e-5), M.normalCdf(1.96));
ok("two-tailed p at z=1.96 is 0.05", near(M.twoTailedP(1.96), 0.05, 1e-4), M.twoTailedP(1.96));
ok("two-tailed p at z=2.5 is 0.0124", near(M.twoTailedP(2.5), 0.0124, 1e-4), M.twoTailedP(2.5));
ok("normal pdf integrates to ~1", (() => {
  let s = 0; const h = 0.001;
  for (let x = -8; x <= 8; x += h) s += M.normalPdf(x, 0, 1) * h;
  return near(s, 1, 2e-4);
})(), "numeric integral");

/* ---------- descriptive statistics ---------- */
const data = [2, 3, 3, 5, 7];
ok("mean of 2,3,3,5,7 = 4", M.mean(data) === 4);
ok("median of 2,3,3,5,7 = 3", M.median(data) === 3);
ok("mode of 2,3,3,5,7 = 3", M.mode(data) === 3);
ok("sample SD of 2,3,3,5,7 = 2", near(M.sd(data), 2, 1e-12), M.sd(data));
ok("mode is null on a tie", M.mode([1, 1, 2, 2]) === null);
ok("median of an even set averages the middle two", M.median([1, 2, 3, 4]) === 2.5);

/* ---------- vectors ---------- */
ok("(2,1)·(−1,2) = 0", M.vDot([2, 1], [-1, 2]) === 0);
ok("perpendicular vectors give 90°", near(M.vAngle([2, 1], [-1, 2]), 90, 1e-9));
ok("parallel vectors give 0°", near(M.vAngle([2, 0], [5, 0]), 0, 1e-9));
ok("angle with a zero vector is NaN", Number.isNaN(M.vAngle([0, 0], [1, 1])));
ok("|(3,4)| = 5", near(M.vLen([3, 4]), 5));
ok("projection of (3,1) on (1,3) is (0.6,1.8)", (() => {
  const p = M.vProject([3, 1], [1, 3]);
  return near(p[0], 0.6) && near(p[1], 1.8);
})(), JSON.stringify(M.vProject([3, 1], [1, 3])));

/* ---------- gradient descent ---------- */
const gd = (lr) => M.gradientDescent({ w0: -2, target: 3, lr, steps: 24 });
ok("first step at lr=0.1 goes from -2 to -1", near(gd(0.1).rows[1].w, -1, 1e-12), gd(0.1).rows[1].w);
ok("lr=0.1 converges", gd(0.1).verdict === "converging", gd(0.1).verdict);
ok("lr=0.9 converges (with overshoot)", gd(0.9).verdict === "converging", gd(0.9).verdict);
ok("lr=1.0 never settles", gd(1.0).verdict === "oscillating", gd(1.0).verdict);
ok("lr=1.05 diverges", gd(1.05).verdict === "diverging", gd(1.05).verdict);
ok("lr=1.0 stays at |w-3| = 5 (period 2)", near(Math.abs(gd(1.0).rows[24].w - 3), 5, 1e-9), gd(1.0).rows[24].w);
ok("loss equals (w-3)^2 on every row", gd(0.1).rows.every((r) => near(r.loss, Math.pow(r.w - 3, 2), 1e-9)));

/* ---------- SQL subset ---------- */
const TABLES = {
  students: {
    columns: ["id", "name", "class_id", "score"],
    rows: [
      { id: 1, name: "Mona", class_id: 10, score: 88 }, { id: 2, name: "Ali", class_id: 10, score: 72 },
      { id: 3, name: "Sara", class_id: 11, score: 94 }, { id: 4, name: "Omar", class_id: 11, score: 61 },
      { id: 5, name: "Nour", class_id: 10, score: 79 }, { id: 6, name: "Hana", class_id: 12, score: 83 },
    ],
  },
  classes: { columns: ["id", "teacher", "room"], rows: [
    { id: 10, teacher: "Ms. Heba", room: "A2" }, { id: 11, teacher: "Mr. Tarek", room: "B1" }, { id: 12, teacher: "Ms. Dalia", room: "C3" }] },
};
ok("SELECT * returns every row", M.runQuery(TABLES, { from: "students" }).rows.length === 6);
ok("WHERE score >= 80 keeps 3 rows", M.runQuery(TABLES, { from: "students", where: { field: "score", op: ">=", value: 80 } }).rows.length === 3);
const joined = M.runQuery(TABLES, { from: "students", join: { table: "classes", on: ["class_id", "id"] } });
ok("JOIN keeps 6 rows on a many-to-one", joined.rows.length === 6, joined.rows.length);
ok("JOIN carries the teacher column", joined.rows[0].teacher === "Ms. Heba", joined.rows[0].teacher);
const grouped = M.runQuery(TABLES, {
  from: "students", groupBy: "class_id",
  select: [{ fn: "count", as: "students" }, { fn: "avg", field: "score", as: "avg_score" }],
});
ok("GROUP BY makes one row per class", grouped.rows.length === 3, grouped.rows.length);
ok("GROUP BY averages are right", (() => {
  const r = grouped.rows.find((x) => x.class_id === 10);
  return r && r.students === 3 && near(r.avg_score, (88 + 72 + 79) / 3, 0.01);
})(), JSON.stringify(grouped.rows));
const sorted = M.runQuery(TABLES, {
  from: "students", groupBy: "class_id",
  select: [{ fn: "count", as: "students" }, { fn: "avg", field: "score", as: "avg_score" }],
  orderBy: { field: "avg_score", dir: "desc" },
});
ok("ORDER BY DESC puts the highest average first", sorted.rows[0].avg_score === 83, sorted.rows[0].avg_score);
ok("an unknown operator throws instead of guessing", (() => {
  try { M.runQuery(TABLES, { from: "students", where: { field: "score", op: "LIKE", value: 80 } }); return false; }
  catch (e) { return true; }
})());

/* ---------- monitoring model ---------- */
const m0 = M.monitorModel({ load: 0, leakMinutes: 0 });
ok("idle CPU is 25%", m0.cpu === 25, m0.cpu);
ok("idle latency is 80 ms", m0.latency === 80, m0.latency);
const leak = M.monitorModel({ load: 0.4, leakMinutes: 20 });
ok("a leak raises memory and latency", leak.mem > 80 && leak.latency > 260, JSON.stringify(leak));
ok("a leak with moderate CPU is blamed on memory", leak.cause === "memory", leak.cause);
ok("full load is blamed on load, not memory", M.monitorModel({ load: 1, leakMinutes: 0 }).cause === "load");

/* ---------- diagram library ---------- */
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets", "diagrams", "manifest.json"), "utf8"));
ok("manifest lists 40 diagrams", MAN.count === 40, MAN.count);
ok("every manifest figure file exists", MAN.diagrams.every((d) => fs.existsSync(path.join("assets/diagrams", d.id + ".svg"))), MAN.diagrams.length);
let badSvg = 0, noLang = 0, big = 0;
for (const d of MAN.diagrams) {
  const file = path.join(__dirname, "..", d.file);
  const svg = fs.readFileSync(file, "utf8");
  if (!svg.startsWith("<svg") || !svg.includes("viewBox")) badSvg++;
  const bilingual = (svg.includes('data-lang="ar"') && svg.includes('data-lang="en"')) || (svg.includes('data-note-ar="') && svg.includes('data-note-en="') && !/data-note-ar="" data-note-en=""/.test(svg)) || /data-notes="\[\{/.test(svg);
  if (!bilingual) noLang++;
  if (Buffer.byteLength(svg) > 40 * 1024) big++;
}
ok("every diagram file is a real svg with a viewBox", badSvg === 0, badSvg + " bad");
ok("every diagram carries both languages", noLang === 0, noLang + " without labels");
ok("no single diagram exceeds 40 KB", big === 0, big + " too big");

/* every note is its own paragraph and ends in terminal punctuation */
let noteTotal = 0, noteUnterminated = [], noteEmpty = [], noteArrays = 0;
const decode = (v) => v.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
for (const d of MAN.diagrams) {
  const svg = fs.readFileSync(path.join(__dirname, "..", d.file), "utf8");
  const m = svg.match(/data-notes="([^"]*)"/);
  if (!m) continue;
  noteArrays++;
  let list = [];
  try { list = JSON.parse(decode(m[1])); } catch (e) { noteEmpty.push(d.id + " (bad json)"); continue; }
  for (const n of list) {
    for (const lang of ["ar", "en"]) {
      const t = String(n[lang] || "").trim();
      noteTotal++;
      if (!t) { noteEmpty.push(d.id + "/" + lang); continue; }
      if (!/[.؟!:]$/.test(t)) noteUnterminated.push(d.id + "/" + lang + ": " + t.slice(-40));
    }
  }
}
ok("every figure ships its notes as a json array", noteArrays === MAN.count, noteArrays + "/" + MAN.count);
/* The manifest used to stay silent about mobile variants, so anyone reading it
 * concluded eight figures had none. It now names the file, and the file has to
 * be there under the same id. */
const badMobile = MAN.diagrams.filter((d) => d.mobileFile !== "assets/diagrams/" + d.id + ".mobile.svg" || !fs.existsSync(path.join(__dirname, "..", d.mobileFile)));
ok("every manifest entry names its mobile file, and the file exists", badMobile.length === 0, badMobile.map((d) => d.id).join(", "));
/* A phone has to reserve the drawing's real box before the file arrives. The
 * desktop ratio is wrong for a 300-unit column, so each entry carries the box it
 * will actually get, and the value has to match the file on disk. */
const wrongBox = MAN.diagrams.filter((d) => {
  if (!d.mobileViewBox) return true;
  try {
    const file = fs.readFileSync(path.join(__dirname, "..", d.mobileFile), "utf8");
    const vb = (file.match(/viewBox="([^"]+)"/) || [])[1];
    return vb !== d.mobileViewBox;
  } catch (e) { return true; }
});
ok("every manifest entry carries the mobile viewBox its file declares", wrongBox.length === 0, wrongBox.map((d) => d.id).join(", "));

/* ---------- the box table the page reserves space with ---------- */
/* app.js used to keep its own copy of the figure sizes. Two copies of one fact
 * drift in silence, so the build writes the table and this compares it back. */
{
  let BOX = null;
  try {
    const sandbox = {};
    new Function("window", fs.readFileSync(path.join(__dirname, "..", "visual-lessons", "box.js"), "utf8"))(sandbox);
    BOX = sandbox.NTSS_BOX;
  } catch (e) { BOX = null; }
  ok("visual-lessons/box.js defines NTSS_BOX", !!BOX && typeof BOX === "object", BOX ? "" : "missing");
  if (BOX) {
    const bad = MAN.diagrams.filter((d) => {
      const dv = d.viewBox.split(" ").map(Number);
      const mv = (d.mobileViewBox || "").split(" ").map(Number);
      const want = dv[2] + "/" + dv[3] + "|" + mv[2] + "/" + mv[3] + "|" + (d.notes || []).length;
      return BOX[d.id] !== want;
    });
    ok("every box entry matches the manifest", bad.length === 0, bad.map((d) => d.id).join(", "));
    ok("the box table has one entry per figure", Object.keys(BOX).length === MAN.count, Object.keys(BOX).length + "/" + MAN.count);
  }
}
ok("no empty note", noteEmpty.length === 0, noteEmpty.join(", "));
ok("every note ends with terminal punctuation", noteUnterminated.length === 0, noteUnterminated.length + " of " + noteTotal + " -> " + noteUnterminated.slice(0, 3).join(" | "));

/* ---------- lesson data ---------- */
const ctx = { window: {} };
require("node:vm").createContext(ctx);
require("node:vm").runInContext(fs.readFileSync(path.join(__dirname, "..", "visual-lessons", "lesson-data.js"), "utf8"), ctx);
const L = ctx.window.VL_LESSONS;
ok("five reference lessons", L.lessons.length === 5, L.lessons.length);
let sceneCount = 0, missing = [];
for (const lesson of L.lessons) {
  ok(lesson.id + " has at least 3 scenes", lesson.scenes.length >= 3, lesson.scenes.length);
  for (const scene of lesson.scenes) {
    sceneCount++;
    const hasVisual = !!(scene.sim || scene.diagram || scene.custom);
    if (!hasVisual) missing.push(lesson.id + "/" + scene.id);
    for (const field of ["title", "caption", "body", "keyline"]) {
      const v = scene[field];
      const okPair = field === "body" ? v.every((p) => p.ar && p.en) : (v && v.ar && v.en);
      if (!okPair) missing.push(lesson.id + "/" + scene.id + "." + field);
    }
    if (!scene.source) missing.push(lesson.id + "/" + scene.id + ".source");
  }
}
ok("every scene has a visual, both languages and a source", missing.length === 0, missing.join(", "));
ok("twenty scenes across five lessons", sceneCount === 20, sceneCount);
const sims = new Set(L.lessons.flatMap((l) => l.scenes.filter((s) => s.sim).map((s) => s.sim)));
ok("ten interactive engines are used", sims.size === 10, [...sims].join(","));

/* ---------- every batch file, against the diagram library ---------- */
const vm = require("node:vm");
const ctxAll = { window: {} };
vm.createContext(ctxAll);
for (const f of ["lesson-data.js", "lesson-data-batch1.js", "lesson-data-batch2.js", "lesson-data-batch3.js", "lesson-data-batch4.js", "lesson-data-batch5.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "visual-lessons", f), "utf8"), ctxAll);
}
const ALL = ctxAll.window.VL_LESSONS;
const diagramIds = new Set(MAN.diagrams.map((d) => d.id));
const simDir = path.join(__dirname, "..", "visual-engine", "sims");
const simIds = new Set(fs.readdirSync(simDir).flatMap((f) => [...fs.readFileSync(path.join(simDir, f), "utf8").matchAll(/E\.register\("([^"]+)"/g)].map((m) => m[1])));
const problems = [];
const seenKeys = new Set();
for (const l of ALL.lessons) {
  if (!l.id || !l.title || !l.title.ar || !l.title.en) problems.push("lesson " + (l.id || "?") + " title");
  if (l.key) {
    if (seenKeys.has(l.key)) problems.push("duplicate key " + l.key);
    seenKeys.add(l.key);
  }
  for (const s of l.scenes) {
    const where = l.id + "/" + s.id;
    if (s.diagram && !diagramIds.has(s.diagram)) problems.push(where + " diagram " + s.diagram);
    if (s.sim && !simIds.has(s.sim)) problems.push(where + " sim " + s.sim);
    if (!s.diagram && !s.sim && !s.custom) problems.push(where + " no visual");
    for (const f of ["title", "caption", "keyline"]) if (!s[f] || !s[f].ar || !s[f].en) problems.push(where + "." + f);
    if (!Array.isArray(s.body) || s.body.length < 2 || s.body.some((p) => !p.ar || !p.en)) problems.push(where + ".body");
    if (!s.source) problems.push(where + ".source");
  }
}
ok("every lesson scene resolves to a real diagram or sim", problems.length === 0, problems.slice(0, 6).join(", "));
ok("56 lessons in total", ALL.lessons.length === 56, ALL.lessons.length);
ok("51 curriculum keys, none repeated", seenKeys.size === 51, seenKeys.size);

/* ---------- all 54 curriculum keys are accounted for ---------- */
/* A key is either built as a visual lesson or one of the three reference
 * lessons that predate the visual track. A key that is neither is a lesson a
 * student can reach with nothing behind it. */
{
  const src = fs.readFileSync(path.join(__dirname, "..", "ai-explain.js"), "utf8");
  const explainKeys = [...src.matchAll(/^window\.NTSS_EXPLAIN|"([0-9]+:[0-9]+:[0-9]+)":\{/g)].filter((m) => m[1]).map((m) => m[1]);
  const REFERENCE = new Set(["1:0:1", "2:1:2", "2:1:5"]);
  const orphans = [...new Set(explainKeys)].filter((k) => !seenKeys.has(k) && !REFERENCE.has(k));
  ok("54 curriculum keys in ai-explain.js", new Set(explainKeys).size === 54, new Set(explainKeys).size);
  ok("every curriculum key is a built lesson or one of the three reference lessons", orphans.length === 0, orphans.join(", "));
}

/* ---------- the generator is the only source of a diagram ---------- */
/* A hand-edited SVG drifts the moment anyone runs the build again, and the next
 * person has no way to tell which of the two is the real figure. So the build
 * runs here and the tree has to come back clean. */
{
  const root = path.join(__dirname, "..");
  let detail = "";
  try {
    execFileSync(process.execPath, [path.join(__dirname, "build-diagrams.mjs")], { cwd: root, stdio: "pipe" });
    const dirty = execFileSync("git", ["status", "--porcelain", "--", "assets/diagrams"], { cwd: root, encoding: "utf8" }).trim();
    detail = dirty.split("\n").slice(0, 4).join(", ");
    ok("build-diagrams.mjs reproduces every diagram byte for byte", dirty === "", detail);
  } catch (e) {
    ok("build-diagrams.mjs reproduces every diagram byte for byte", false, String(e.message || e).slice(0, 140));
  }
}

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
