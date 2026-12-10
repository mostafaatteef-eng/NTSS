/* Generates the educational diagram library into assets/diagrams/.
 * Each figure is a hand-authored SVG (no external assets, no embedded text in
 * images), with bilingual labels as real <text> nodes carrying data-lang, so the
 * page can switch language and a screen reader still reads the label.
 *
 * Run: node scripts/build-diagrams.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const OUT = join(process.cwd(), "assets", "diagrams");
mkdirSync(OUT, { recursive: true });

const C = {
  teal: "#116B65", tur: "#1CA29A", tur100: "#DFF3F1", gold: "#FFD700", gold600: "#D9B800",
  cream: "#FFEAAF", beige: "#CBC0A3", ink: "#172E2C", ink3: "#5B7572", line: "#DDE7E3",
  white: "#FFFFFF", pos: "#1B8A5A", crit: "#B4372F", blue: "#2F5F9E", violet: "#7A4B8E",
};

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 13}" font-weight="${o.w || 700}" fill="${o.c || C.ink}" text-anchor="${o.a || "start"}"${o.mono ? ' font-family="ui-monospace,SFMono-Regular,Menlo,monospace"' : ' font-family="Cairo,system-ui,sans-serif"'}>${esc(s)}</text>`;
const BI = (x, y, ar, en, o = {}) =>
  `<text data-lang="ar" direction="rtl" x="${x}" y="${y}" font-size="${o.s || 13}" font-weight="${o.w || 700}" fill="${o.c || C.ink}" text-anchor="${o.a || "middle"}" font-family="Cairo,system-ui,sans-serif">${esc(ar)}</text>` +
  `<text data-lang="en" direction="ltr" x="${x}" y="${y}" font-size="${o.s || 12}" font-weight="${o.w || 700}" fill="${o.c || C.ink}" text-anchor="${o.a || "middle"}" font-family="Cairo,system-ui,sans-serif">${esc(en)}</text>`;
const R = (x, y, w, h, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx ?? 12}" fill="${o.fill || C.white}" stroke="${o.stroke || C.line}" stroke-width="${o.sw || 1.5}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}${o.op ? ` opacity="${o.op}"` : ""}/>`;
const CIRC = (x, y, r, o = {}) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${o.fill || C.white}" stroke="${o.stroke || C.line}" stroke-width="${o.sw || 1.5}"/>`;
const LINE = (x1, y1, x2, y2, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.stroke || C.line}" stroke-width="${o.sw || 1.5}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}${o.cap ? ` stroke-linecap="${o.cap}"` : ""}/>`;
const ARROW = (x1, y1, x2, y2, o = {}) => {
  const col = o.stroke || C.tur;
  const bow = o.bow || 0;
  const mx = (x1 + x2) / 2 + (y2 - y1) * bow, my = (y1 + y2) / 2 - (x2 - x1) * bow;
  return `<path d="M${x1},${y1} Q${mx},${my} ${x2},${y2}" fill="none" stroke="${col}" stroke-width="${o.sw || 2}" stroke-linecap="round" marker-end="url(#a-${o.id || "t"})"/>`;
};
const defs = (ids) => `<defs>${ids.map((id) => {
  const col = id === "g" ? C.gold600 : id === "k" ? C.ink3 : id === "r" ? C.crit : C.tur;
  return `<marker id="a-${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="${col}"/></marker>`;
}).join("")}</defs>`;

const box = (x, y, w, h, ar, en, o = {}) => R(x, y, w, h, { fill: o.fill || C.white, stroke: o.stroke || C.tur, sw: o.sw || 1.8 }) + BI(x + w / 2, y + h / 2 + 5, ar, en, { s: o.s || 13, c: o.c || C.ink, w: 800 });

const figures = [];
const fig = (id, title, titleEn, domain, body, w = 640, h = 400) => figures.push({ id, title, titleEn, domain, w, h, body });

/* ---------------- 1. computer systems ---------------- */
fig("computer-systems", "مراحل تشغيل الحاسب", "How a computer runs a task", "fundamentals", defs(["t", "k"]) + `
${box(30, 150, 130, 70, "إدخال", "Input", { fill: C.cream })}
${box(235, 140, 170, 90, "معالجة", "Processing", { fill: C.tur100 })}
${box(450, 45, 160, 70, "تخزين", "Storage", { fill: C.white })}
${box(450, 235, 160, 70, "إخراج", "Output", { fill: C.cream })}
${R(250, 258, 140, 40, { fill: C.white, stroke: C.ink3, dash: "5 4", rx: 8 })}
${T(320, 283, "CPU + RAM", { a: "middle", c: C.ink3, mono: true, s: 11 })}
${LINE(320, 230, 320, 258, { stroke: C.ink3, sw: 1.4, dash: "4 4" })}
${ARROW(160, 185, 233, 185, { id: "t" })}
${ARROW(405, 160, 446, 95, { id: "t", bow: .06 })}
${ARROW(405, 210, 446, 258, { id: "t", bow: -.06 })}
${ARROW(450, 120, 412, 158, { id: "k", bow: .1 })}
${BI(430, 138, "قراءة", "read", { s: 10, c: C.ink3, a: "start" })}
${BI(430, 165, "كتابة", "write", { s: 10, c: C.ink3, a: "start" })}
${BI(430, 205, "نتيجة", "result", { s: 10, c: C.ink3, a: "start" })}
${BI(320, 352, "البيانات بتمشي في اتجاه واحد: إدخال ← معالجة ← تخزين ← إخراج", "Data moves one way: input → processing → storage → output", { c: C.ink3, s: 11.5 })}
${BI(320, 374, "الرام مساحة شغل بتفضى لما الكهربا تقطع، والتخزين بيفضل", "RAM is a workspace that clears on power off; storage keeps what must survive", { c: C.ink3, s: 11.5 })}
`);

/* ---------------- 1b. derivative and tangent ---------------- */
{
  const px = (x) => 60 + (x + 1) * 67.5;
  const py = (y) => 330 - y * 29;
  const f = (x) => (x * x) / 4;
  const df = (x) => x / 2;
  const x0 = 3, y0 = f(x0), m = df(x0);
  let pts = [];
  for (let x = -1; x <= 6.001; x += 0.1) pts.push(`${px(x).toFixed(1)},${py(f(x)).toFixed(1)}`);
  const tx1 = 1.5, tx2 = 4.5;
  fig("derivative-tangent", "المشتقة والمماس", "The derivative as a tangent slope", "math", defs(["t", "g"]) + `
${LINE(60, 330, 600, 330, { stroke: C.line })}
${LINE(60, 330, 60, 60, { stroke: C.line })}
<path d="M${pts.join(" L")}" fill="none" stroke="${C.tur}" stroke-width="3"/>
<line x1="${px(tx1)}" y1="${py(y0 + m * (tx1 - x0))}" x2="${px(tx2)}" y2="${py(y0 + m * (tx2 - x0))}" stroke="${C.gold600}" stroke-width="3"/>
${CIRC(px(x0), py(y0), 6, { fill: C.gold600, stroke: C.white, sw: 2 })}
${LINE(px(x0), py(y0), px(x0 + 1), py(y0), { stroke: C.ink3, sw: 1.4, dash: "4 3" })}
${LINE(px(x0 + 1), py(y0), px(x0 + 1), py(y0 + m), { stroke: C.ink3, sw: 1.4, dash: "4 3" })}
${T(px(x0 + 1) + 6, py(y0) + 4, "run 1", { s: 10, c: C.ink3, mono: true })}
${T(px(x0 + 1) + 6, py(y0 + m / 2) + 4, "rise 1.5", { s: 10, c: C.ink3, mono: true })}
${T(px(x0) - 8, py(y0) - 12, "x = 3", { s: 11, c: C.ink, a: "end", mono: true })}
${T(px(x0) + 12, py(y0) + 20, "slope f'(3) = 1.5", { s: 11.5, c: C.gold600, w: 800, mono: true })}
${T(70, 78, "f(x) = x² / 4", { s: 12, c: C.teal, mono: true })}
${BI(330, 372, "المماس بيلمس المنحنى عند نقطة واحدة، وميله هو المشتقة عند النقطة دي", "The tangent touches the curve at one point, and its slope is the derivative there", { c: C.ink3, s: 11.5 })}
`);
}

/* ---------------- 2. cpu and memory ---------------- */
fig("cpu-memory", "المعالج والذاكرة", "CPU and memory", "fundamentals", defs(["t"]) + `
${R(30, 40, 210, 300, { fill: C.tur100, stroke: C.tur, sw: 2 })}
${T(135, 70, "CPU", { a: "middle", s: 16, w: 900, c: C.teal })}
${R(60, 90, 150, 46, { fill: C.white, rx: 8 })}${T(135, 118, "Control Unit", { a: "middle", s: 11 })}
${R(60, 150, 150, 46, { fill: C.white, rx: 8 })}${T(135, 178, "ALU", { a: "middle", s: 11 })}
${R(60, 210, 150, 46, { fill: C.white, rx: 8 })}${T(135, 238, "Registers", { a: "middle", s: 11 })}
${BI(135, 292, "سرعة عالية جدًا", "very fast, tiny", { c: C.ink3, s: 11 })}
${R(300, 40, 150, 140, { fill: C.cream, stroke: C.gold600, sw: 2 })}
${T(375, 70, "RAM", { a: "middle", s: 16, w: 900, c: C.ink })}
${BI(375, 96, "مساحة عمل مؤقتة", "working space", { s: 11 })}
${BI(375, 118, "بتتمسح بالكهربا", "cleared on power off", { s: 11, c: C.ink3 })}
${R(300, 210, 150, 130, { fill: C.white, stroke: C.beige, sw: 2 })}
${T(375, 240, "SSD / HDD", { a: "middle", s: 13, w: 900 })}
${BI(375, 268, "تخزين دائم", "persistent", { s: 11 })}
${BI(375, 290, "أبطأ بكثير", "much slower", { s: 11, c: C.ink3 })}
${ARROW(240, 110, 298, 110, { id: "t" })}${ARROW(240, 240, 298, 240, { id: "t" })}
${ARROW(375, 182, 375, 208, { id: "t", bow: .18 })}
${BI(320, 372, "البيانات بتتحرك من التخزين للذاكرة للمعالج", "Data moves storage → memory → CPU", { c: C.ink3, s: 11 })}
`);

/* ---------------- 3. data flow ---------------- */
fig("data-flow", "رحلة البيانات", "The data journey", "data", defs(["t"]) + `
${["جمع", "تنظيف", "تحويل", "تخزين", "تحليل"].map((s, i) => box(24 + i * 120, 150, 104, 64, s, ["Collect", "Clean", "Transform", "Store", "Analyse"][i], { fill: i === 4 ? C.cream : C.white })).join("")}
${[0, 1, 2, 3].map((i) => ARROW(128 + i * 120, 182, 146 + i * 120, 182, { id: "t" })).join("")}
${BI(320, 110, "كل خطوة بتقلل الفوضى وبتزيد القيمة", "Each step removes noise and adds value", { s: 12, c: C.ink3 })}
${R(24, 250, 592, 90, { fill: C.tur100, stroke: C.tur, dash: "6 5" })}
${BI(320, 285, "لو خطوة فشلت، الخطأ بيكمل لآخر السلسلة", "If one step fails, the error travels to the end", { s: 12, c: C.teal })}
`);

/* ---------------- 4. binary ---------------- */
fig("binary-representation", "تمثيل الأرقام بالبت", "Binary representation", "fundamentals", `
${[128, 64, 32, 16, 8, 4, 2, 1].map((w, i) => R(60 + i * 66, 90, 56, 56, { fill: i < 4 ? C.gold : C.tur100, stroke: i < 4 ? C.gold600 : C.tur, sw: 1.6 }) + T(88 + i * 66, 126, String(w), { a: "middle", s: 13, mono: true, w: 800 })).join("")}
${["1", "0", "1", "1", "0", "1", "0", "0"].map((b, i) => T(88 + i * 66, 78, b, { a: "middle", s: 20, w: 900, mono: true, c: b === "1" ? C.teal : C.ink3 })).join("")}
${BI(320, 186, "1×128 + 0×64 + 1×32 + 1×16 + 0×8 + 1×4 + 0×2 + 0×1 = 180", "1×128 + 0×64 + 1×32 + 1×16 + 0×8 + 1×4 + 0×2 + 0×1 = 180", { s: 13, mono: true })}
${R(60, 220, 520, 60, { fill: C.white, stroke: C.line })}
${BI(320, 256, "٨ بت = بايت واحد، والبايت بيشيل ٢٥٦ قيمة مختلفة (٠ إلى ٢٥٥)", "8 bits = 1 byte, and a byte holds 256 different values (0–255)", { s: 12 })}
${BI(320, 320, "كل خانة وزنها ضعف اللي جنبها", "Each place is worth double the one beside it", { s: 12, c: C.ink3 })}
`);

/* ---------------- 5. variables and memory ---------------- */
fig("variables-memory", "المتغيرات والذاكرة", "Variables and memory", "programming", defs(["t"]) + `
${BI(140, 60, "أسماء", "names", { s: 12, c: C.ink3 })}
${BI(460, 60, "كائنات", "objects", { s: 12, c: C.ink3 })}
${["x", "y"].map((n, i) => R(70, 90 + i * 90, 140, 52, { fill: C.white, stroke: C.tur, sw: 2 }) + T(140, 123 + i * 90, n, { a: "middle", s: 18, mono: true, w: 800 })).join("")}
${[["5", 0, C.tur100], ["6", 1, C.gold]].map(([v, i, fill]) => R(380, 90 + i * 90, 170, 52, { fill, stroke: i ? C.gold600 : C.tur, sw: 2 }) + T(465, 123 + i * 90, v, { a: "middle", s: 22, mono: true, w: 900 })).join("")}
${ARROW(214, 116, 376, 116, { id: "t" })}${ARROW(214, 206, 376, 206, { id: "t" })}
${ARROW(214, 116, 376, 200, { id: "t", bow: .05 })}
${BI(320, 330, "x + 1 بنى كائنًا جديدًا؛ الاسم اتحرك عليه ومش بيتعدّل في مكانه", "x + 1 built a new object; the name moved to it, nothing was edited in place", { s: 11, c: C.ink3 })}
`);

/* ---------------- 6. functions ---------------- */
fig("functions", "الدالة كآلة", "A function as a machine", "programming", defs(["t"]) + `
${R(40, 140, 120, 90, { fill: C.cream, stroke: C.gold600, sw: 2 })}
${BI(100, 178, "مدخلات", "inputs", { s: 12 })}
${T(100, 202, "a = 3, b = 4", { a: "middle", s: 11, mono: true })}
${R(240, 120, 170, 130, { fill: C.tur100, stroke: C.tur, sw: 2.5 })}
${T(325, 165, "def add(a,b):", { a: "middle", s: 11, mono: true })}
${T(325, 186, "return a + b", { a: "middle", s: 11, mono: true })}
${BI(325, 215, "الدالة", "function", { s: 12, c: C.teal })}
${R(490, 140, 120, 90, { fill: C.white, stroke: C.pos, sw: 2 })}
${BI(550, 178, "مخرجات", "output", { s: 12, c: C.pos })}
${T(550, 202, "7", { a: "middle", s: 20, mono: true, w: 900 })}
${ARROW(164, 185, 236, 185, { id: "t" })}${ARROW(414, 185, 486, 185, { id: "t" })}
${BI(320, 300, "نفس المدخلات بترجع نفس المخرجات، وده اللي بيخليها قابلة للاختبار", "Same inputs return the same output, which is what makes it testable", { s: 11, c: C.ink3 })}
`);

/* ---------------- 7. conditionals ---------------- */
fig("conditionals", "الشرط", "A conditional", "programming", defs(["t", "r"]) + `
${R(20, 165, 90, 46, { fill: C.white, rx: 23 })}
${T(65, 194, "start", { a: "middle", s: 11, mono: true })}
<path d="M250,120 L360,188 L250,256 L140,188 Z" fill="${C.gold}" opacity=".35" stroke="${C.gold600}" stroke-width="2"/>
${T(250, 193, "score >= 50", { a: "middle", s: 12, mono: true, w: 800 })}
${ARROW(112, 188, 138, 188, { id: "t" })}
${R(430, 110, 180, 52, { fill: C.white, stroke: C.pos, sw: 2 })}
${T(520, 142, 'print("pass")', { a: "middle", s: 11, mono: true, c: C.pos })}
${R(430, 230, 180, 52, { fill: C.white, stroke: C.crit, sw: 2 })}
${T(520, 262, 'print("fail")', { a: "middle", s: 11, mono: true, c: C.crit })}
${ARROW(358, 170, 426, 136, { id: "t" })}${ARROW(358, 206, 426, 256, { id: "r" })}
${T(392, 140, "True", { s: 10, mono: true, c: C.pos })}
${T(392, 240, "False", { s: 10, mono: true, c: C.crit })}
${BI(320, 330, "مسار واحد بس بيتنفّذ، ومفيش تنفيذ جزئي للاتنين", "Exactly one branch runs, never a bit of both", { s: 11, c: C.ink3 })}
`);

/* ---------------- 8. loops ---------------- */
fig("loops", "الحلقة", "A loop", "programming", defs(["t"]) + `
${CIRC(200, 190, 100, { fill: "none", stroke: C.line, sw: 14 })}
${CIRC(200, 190, 100, { fill: "none", stroke: C.tur, sw: 14, })}`.replace('stroke-width="14" />', 'stroke-width="14" stroke-dasharray="471 628" stroke-linecap="round" transform="rotate(-90 200 190)"/>') + `
${T(200, 180, "for i in", { a: "middle", s: 12, mono: true })}
${T(200, 200, "range(1,5)", { a: "middle", s: 12, mono: true })}
${BI(200, 224, "٤ دورات", "4 iterations", { s: 11, c: C.ink3 })}
${R(380, 110, 220, 70, { fill: C.tur100, stroke: C.tur })}
${T(400, 140, "total", { s: 11, mono: true, c: C.teal })}
${T(400, 166, "0 → 1 → 3 → 6 → 10", { s: 12, mono: true, w: 800 })}
${R(380, 200, 220, 70, { fill: C.white, stroke: C.line })}
${BI(339, 222, "شرط الخروج", "exit condition", { s: 10, c: C.ink3 })}
${T(400, 254, "no more items → stop", { s: 11, mono: true })}
${ARROW(302, 150, 376, 145, { id: "t" })}
${ARROW(376, 236, 302, 230, { id: "t" })}
${BI(320, 340, "الحلقة بتعيد نفس الخطوات على عناصر مختلفة", "A loop repeats the same steps over different items", { s: 11, c: C.ink3 })}
`);

/* ---------------- 9. OOP ---------------- */
fig("oop", "الكلاس والكائن", "Class and object", "programming", defs(["t"]) + `
${R(40, 60, 200, 150, { fill: C.white, stroke: C.teal, sw: 2 })}
${T(60, 88, "class Student", { s: 12, mono: true, w: 800, c: C.teal })}
${LINE(40, 100, 240, 100, { stroke: C.line })}
${T(60, 124, "name", { s: 11, mono: true })}${T(60, 146, "grade", { s: 11, mono: true })}${T(60, 176, "promote()", { s: 11, mono: true, c: C.ink3 })}
${BI(140, 240, "قالب", "blueprint", { s: 11, c: C.ink3 })}
${R(320, 50, 170, 100, { fill: C.tur100, stroke: C.tur })}
${T(340, 78, "mona = Student()", { s: 10.5, mono: true })}
${T(340, 104, "name: Mona", { s: 11, mono: true })}
${T(340, 126, "grade: 1", { s: 11, mono: true })}
${R(320, 180, 170, 100, { fill: C.tur100, stroke: C.tur })}
${T(340, 208, "ali = Student()", { s: 10.5, mono: true })}
${T(340, 234, "name: Ali", { s: 11, mono: true })}
${T(340, 256, "grade: 2", { s: 11, mono: true })}
${ARROW(244, 120, 316, 100, { id: "t", bow: .1 })}${ARROW(244, 140, 316, 226, { id: "t", bow: .1 })}
${BI(540, 100, "كل كائن", "each object", { s: 11, c: C.ink3 })}
${BI(540, 122, "ليه قيمه", "has its own", { s: 11, c: C.ink3 })}
${BI(540, 144, "المستقلة", "values", { s: 11, c: C.ink3 })}
${BI(320, 330, "الكلاس مش كائن: هو الوصف اللي بيتعمل منه الكائنات", "A class is not an object: it is the description objects are made from", { s: 11, c: C.ink3 })}
`);

/* ---------------- 10. data structures ---------------- */
fig("data-structures", "تركيب البيانات", "Data structures", "programming", `
${T(40, 50, "Array", { s: 12, w: 900, c: C.teal })}
${[10, 20, 30, 40].map((v, i) => R(40 + i * 62, 64, 54, 44, { fill: C.tur100, stroke: C.tur }) + T(67 + i * 62, 92, String(v), { a: "middle", s: 12, mono: true, w: 800 }) + T(67 + i * 62, 122, "[" + i + "]", { a: "middle", s: 9, mono: true, c: C.ink3 })).join("")}
${T(330, 50, "Stack · LIFO", { s: 12, w: 900, c: C.teal })}
${[0, 1, 2].map((i) => R(330, 64 + i * 40, 130, 34, { fill: i === 0 ? C.gold : C.white, stroke: C.line })).join("")}
${T(395, 86, "push/pop", { a: "middle", s: 10, mono: true })}
${T(500, 50, "Queue · FIFO", { s: 12, w: 900, c: C.teal })}
${[0, 1, 2, 3].map((i) => R(500 + i * 34, 64, 30, 34, { fill: i === 0 ? C.gold : C.white, stroke: C.line })).join("")}
${T(568, 120, "in → out", { a: "middle", s: 10, mono: true, c: C.ink3 })}
${T(40, 200, "Tree", { s: 12, w: 900, c: C.teal })}
${CIRC(120, 230, 18, { fill: C.tur100, stroke: C.tur })}${T(120, 235, "8", { a: "middle", s: 11, mono: true })}
${CIRC(70, 285, 16, { fill: C.white, stroke: C.line })}${T(70, 290, "3", { a: "middle", s: 11, mono: true })}
${CIRC(170, 285, 16, { fill: C.white, stroke: C.line })}${T(170, 290, "10", { a: "middle", s: 11, mono: true })}
${LINE(110, 244, 80, 272, { stroke: C.tur })}${LINE(130, 244, 160, 272, { stroke: C.tur })}
${BI(320, 340, "كل تركيب بيحل مشكلة مختلفة: وصول سريع، أو ترتيب، أو بحث", "Each structure solves a different problem: fast access, ordering, or search", { s: 11, c: C.ink3 })}
`);

/* ---------------- 11. math operations ---------------- */
fig("math-operations", "العمليات والعلاقات", "Operations and relations", "math", `
${R(30, 40, 180, 100, { fill: C.white, stroke: C.line })}
${T(120, 78, "y = 2x + 1", { a: "middle", s: 15, mono: true, w: 800 })}
${BI(120, 108, "علاقة خطية", "a linear relation", { s: 11, c: C.ink3 })}
${R(240, 40, 180, 100, { fill: C.white, stroke: C.line })}
${T(330, 78, "x² + 1 = 0", { a: "middle", s: 15, mono: true, w: 800 })}
${BI(330, 108, "مفيش حل حقيقي", "no real solution", { s: 11, c: C.crit })}
${R(450, 40, 160, 100, { fill: C.white, stroke: C.line })}
${T(530, 78, "f'(x)", { a: "middle", s: 15, mono: true, w: 800 })}
${BI(530, 108, "معدل التغيّر", "rate of change", { s: 11, c: C.ink3 })}
<path d="M60,330 C160,330 200,190 320,190 C440,190 480,250 580,250" fill="none" stroke="${C.tur}" stroke-width="3"/>
${LINE(60, 340, 600, 340, { stroke: C.line })}${LINE(60, 340, 60, 160, { stroke: C.line })}
${CIRC(320, 190, 6, { fill: C.gold600, stroke: C.white, sw: 2 })}
${BI(320, 372, "الرسم بيوضّح العلاقة، لكن الحساب هو اللي بيحدد القيمة بالظبط", "The drawing shows the relation; the calculation fixes the exact value", { s: 11, c: C.ink3 })}
`);

/* ---------------- 24. anatomy of a query ---------------- */
{
  const code = (x, y, t) => `<text x="${x}" y="${y}" font-size="12" font-weight="700" fill="${C.ink}" direction="ltr" font-family="ui-monospace,SFMono-Regular,Menlo,monospace">${esc(t)}</text>`;
  /* The badge on each line is the step number in execution order, not the
     written position: SELECT is written first and runs fifth. Every label lives
     inside its own clipped box, so no language or fallback font can push a
     label out of its box and onto the code. */
  const step = (y, n) =>
    `<circle cx="42" cy="${y - 4}" r="9" fill="${C.tur100}" stroke="${C.tur}" stroke-width="1.2"/>` +
    `<text x="42" y="${y - 0.5}" font-size="9.5" font-weight="700" fill="${C.teal}" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,monospace">${n}</text>`;
  const lines = [["FROM enrolments", 1], ["WHERE term = 'T1'", 2], ["GROUP BY name", 3], ["HAVING COUNT(*) > 1", 4], ["SELECT name, COUNT(*)", 5], ["ORDER BY 2 DESC", 6], ["LIMIT 10", 7]];
  const codeLines = lines.map(([t, n], i) => step(40 + i * 22, n) + code(58, 40 + i * 22, t)).join("");
  const note = (y, ar, en) => BI(467, y, ar, en, { s: 10, c: C.ink3 });
  const head = (y, t) => T(467, y, t, { a: "middle", s: 10.5, w: 800, c: C.teal, mono: true });
  fig("sql-query", "تشريح الاستعلام", "Anatomy of a query", "databases", defs(["t"]) + `<defs>
<clipPath id="sq-code"><rect x="28" y="20" width="268" height="164" rx="8"/></clipPath>
<clipPath id="sq-b1"><rect x="322" y="20" width="290" height="46" rx="8"/></clipPath>
<clipPath id="sq-b2"><rect x="322" y="78" width="290" height="46" rx="8"/></clipPath>
<clipPath id="sq-b3"><rect x="322" y="136" width="290" height="46" rx="8"/></clipPath>
<clipPath id="sq-note"><rect x="6" y="194" width="628" height="26" rx="6"/></clipPath>
</defs>` + `
${R(24, 18, 276, 168, { fill: C.white, stroke: C.line })}
<g clip-path="url(#sq-code)">${codeLines}</g>
${R(318, 18, 298, 50, { rx: 10, fill: C.white, stroke: C.line })}
<g clip-path="url(#sq-b1)">${head(38, "WHERE")}${note(54, "بيفلتر الصفوف قبل التجميع", "filters rows before grouping")}</g>
${R(318, 76, 298, 50, { rx: 10, fill: C.white, stroke: C.line })}
<g clip-path="url(#sq-b2)">${head(96, "HAVING")}${note(112, "بيفلتر المجموعات بعده", "filters the groups after it")}</g>
${R(318, 134, 298, 50, { rx: 10, fill: C.white, stroke: C.line })}
<g clip-path="url(#sq-b3)">${head(154, "ORDER BY · LIMIT")}${note(170, "ترتيب النتيجة، وبعدها قطع", "sorts the result, then cuts it")}</g>
${BI(320, 212, "الرقم جنب كل سطر هو ترتيب التنفيذ، مش ترتيب الكتابة", "The number beside each line is its execution step, not where it is written", { c: C.ink3, s: 10.5 })}
`, 640, 232);
}

/* ---------------- 12. probability ---------------- */
fig("probability", "الاحتمال", "Probability", "statistics", `
${T(40, 46, "Sample space · two dice", { s: 12, w: 900, c: C.teal })}
${Array.from({ length: 36 }).map((_, i) => {
  const r = Math.floor(i / 6), c = i % 6, sum = r + c + 2;
  const hit = sum === 7;
  return R(40 + c * 42, 62 + r * 34, 36, 28, { rx: 6, fill: hit ? C.gold : C.white, stroke: hit ? C.gold600 : C.line, sw: hit ? 2 : 1 }) + T(58 + c * 42, 81 + r * 34, String(sum), { a: "middle", s: 10, mono: true, c: hit ? C.ink : C.ink3 });
}).join("")}
${R(320, 60, 290, 130, { fill: C.tur100, stroke: C.tur })}
${BI(465, 90, "مجموع ٧ بيحصل في ٦ حالات", "A sum of 7 happens in 6 outcomes", { s: 12 })}
${T(465, 122, "P(7) = 6/36 = 1/6 ≈ 0.167", { a: "middle", s: 14, mono: true, w: 800 })}
${BI(465, 152, "من ٣٦ حالة ممكنة كلها متساوية", "out of 36 equally likely outcomes", { s: 11, c: C.ink3 })}
${R(320, 210, 290, 100, { fill: C.white, stroke: C.line })}
${BI(465, 236, "التجربة بتقرب من ١/٦", "The experiment approaches 1/6", { s: 11 })}
${BI(465, 254, "كل ما عدد الرميات يزيد", "as the number of throws grows", { s: 10, c: C.ink3 })}
${BI(320, 370, "الاحتمال النظري ≠ نتيجة تجربة واحدة", "Theoretical probability ≠ the result of one experiment", { s: 11, c: C.ink3 })}
`);

/* ---------------- 13. distributions ---------------- */
fig("distributions", "التوزيعات", "Distributions", "statistics", `
${LINE(40, 200, 600, 200, { stroke: C.line })}
<path d="M60,196 C140,196 150,70 220,70 C290,70 300,196 380,196" fill="none" stroke="${C.tur}" stroke-width="3"/>
<path d="M60,196 L380,196" stroke="${C.tur}" stroke-width="3" opacity=".25"/>
<path d="M400,196 L400,120 L560,120 L560,196 Z" fill="none" stroke="${C.blue}" stroke-width="3" opacity=".75"/>
<path d="M400,196 C440,196 450,80 480,80 C510,80 560,196 560,196" fill="none" stroke="${C.violet}" stroke-width="3"/>
${T(220, 56, "Normal", { a: "middle", s: 10, mono: true, c: C.tur })}
${T(480, 66, "Uniform / Skewed", { a: "middle", s: 10, mono: true, c: C.violet })}
${BI(320, 250, "الشكل هو اللي بيحدد أي إحصاء مناسب", "The shape decides which statistic is appropriate", { s: 12 })}
${R(40, 275, 560, 70, { fill: C.white, stroke: C.line })}
${BI(320, 305, "المتوسط والانحراف المعياري بيوصفوا المركز والانتشار، مش كل شكل", "Mean and SD describe centre and spread — not every shape", { s: 11 })}
${BI(320, 326, "التوزيع الطبيعي متماثل، والملتوي ليه ذيل طويل ناحية واحدة", "A normal curve is symmetric; a skewed one has a long tail on one side", { s: 11, c: C.ink3 })}
`);

/* ---------------- 14. vectors and matrices ---------------- */
fig("vectors-matrices", "المتجهات والمصفوفات", "Vectors and matrices", "math", `
${LINE(60, 220, 320, 220, { stroke: C.line })}${LINE(190, 300, 190, 60, { stroke: C.line })}
${ARROW(190, 220, 290, 140, { id: "t" })}
${T(296, 134, "a = (2, 1)", { s: 11, mono: true, c: C.teal })}
${ARROW(190, 220, 130, 120, { id: "g" })}
${T(96, 112, "b = (−1, 2)", { s: 11, mono: true, c: C.gold600 })}
${LINE(290, 140, 130, 120, { stroke: C.line, dash: "4 4" })}
${T(210, 320, "a·b = 0 → perpendicular", { a: "middle", s: 10, mono: true, c: C.ink3 })}
${R(360, 70, 240, 220, { fill: C.tur100, stroke: C.tur })}
${T(480, 100, "A = [ 2  1 ]", { a: "middle", s: 12, mono: true, w: 800 })}
${T(480, 124, "    [ 0  3 ]", { a: "middle", s: 12, mono: true, w: 800 })}
${T(480, 160, "det(A) = 6", { a: "middle", s: 11, mono: true })}
${T(480, 186, "area ×6", { a: "middle", s: 11, mono: true, c: C.ink3 })}
${BI(480, 230, "المصفوفة بتحوّل المستوى", "a matrix transforms the plane", { s: 11 })}
${BI(480, 256, "المحدد بيقول المساحة اتكبّرت قد إيه", "the determinant scales area", { s: 11, c: C.ink3 })}
${BI(320, 360, "الضرب النقطي بيقيس التوافق في الاتجاه", "The dot product measures alignment of direction", { s: 11, c: C.ink3 })}
`);

/* ---------------- 15. database relationships ---------------- */
fig("database-relationships", "العلاقات بين الجداول", "Table relationships", "databases", defs(["t"]) + `
${R(30, 50, 200, 130, { fill: C.white, stroke: C.tur, sw: 2 })}
${R(30, 50, 200, 32, { fill: C.teal, rx: 12 })}
${T(46, 72, "STUDENTS", { s: 11, mono: true, w: 900, c: C.white })}
${T(46, 106, "student_id  PK", { s: 10.5, mono: true })}${T(46, 130, "name", { s: 10.5, mono: true })}${T(46, 154, "class_id    FK", { s: 10.5, mono: true, c: C.teal })}
${R(410, 50, 200, 100, { fill: C.white, stroke: C.tur, sw: 2 })}
${R(410, 50, 200, 32, { fill: C.teal, rx: 12 })}
${T(426, 72, "CLASSES", { s: 11, mono: true, w: 900, c: C.white })}
${T(426, 106, "class_id   PK", { s: 10.5, mono: true })}${T(426, 130, "teacher", { s: 10.5, mono: true })}
${ARROW(234, 154, 406, 106, { id: "t", bow: .1 })}
${R(240, 190, 56, 24, { rx: 12, fill: C.gold })}${T(268, 207, "1 : N", { a: "middle", s: 10, mono: true, w: 900 })}
${BI(320, 260, "المفتاح الخارجي هو اللي بيخلّي العلاقة موجودة فعلًا", "The foreign key is what makes the relationship real", { s: 12 })}
${R(30, 285, 580, 66, { fill: C.tur100, stroke: C.tur, dash: "6 5" })}
${BI(320, 313, "من غير مفتاح خارجي، السطر في STUDENTS مش عارف هو تابع لأي فصل", "Without the foreign key a student row cannot say which class it belongs to", { s: 11, c: C.teal })}
`);

/* ---------------- 16. data pipelines ---------------- */
fig("data-pipelines", "خط أنابيب البيانات", "A data pipeline", "data", defs(["t"]) + `
${["source", "validate", "transform", "warehouse", "dashboard"].map((s, i) => {
  const y = 60 + i * 60;
  return R(40, y, 200, 42, { fill: i === 4 ? C.cream : C.white, stroke: C.line }) + T(60, y + 27, s, { s: 11, mono: true, w: 800 });
}).join("")}
${[0, 1, 2, 3].map((i) => ARROW(140, 104 + i * 60, 140, 116 + i * 60, { id: "t" })).join("")}
${R(320, 60, 290, 200, { fill: C.tur100, stroke: C.tur })}
${BI(465, 90, "كل مرحلة بتسجّل:", "Every stage logs:", { s: 11 })}
${BI(465, 106, "كام صف دخل، وكام خرج، وكام اترفض", "rows in, rows out, rows rejected", { s: 10, c: C.ink3 })}
${T(465, 130, "in: 10,000", { a: "middle", s: 11, mono: true })}
${T(465, 152, "out: 9,842", { a: "middle", s: 11, mono: true })}
${T(465, 174, "rejected: 158", { a: "middle", s: 11, mono: true, c: C.crit })}
${BI(465, 210, "لو الأرقام مش متساوية", "If those numbers do not add up", { s: 10, c: C.ink3 })}
${BI(465, 226, "فيه خطوة بتضيّع بيانات", "a step is losing data", { s: 10, c: C.ink3 })}
${BI(320, 372, "الأنابيب بتشتغل على دفعات أو على تدفق مستمر", "Pipelines run in batches or as a stream", { s: 11, c: C.ink3 })}
`);

/* ---------------- 17. AI models ---------------- */
fig("ai-models", "الموديل", "A model", "ai", defs(["t"]) + `
${[0, 1, 2, 3].map((i) => CIRC(60, 90 + i * 60, 14, { fill: C.tur100, stroke: C.tur })).join("")}
${BI(60, 320, "خصائص", "features", { s: 11, c: C.ink3 })}
${[0, 1, 2].map((i) => CIRC(260, 110 + i * 60, 14, { fill: C.gold, stroke: C.gold600 })).join("")}
${[0, 1, 2, 3].map((i) => [0, 1, 2].map((j) => LINE(74, 90 + i * 60, 246, 110 + j * 60, { stroke: C.line, sw: 1 })).join("")).join("")}
${R(360, 90, 150, 140, { fill: C.white, stroke: C.teal, sw: 2 })}
${BI(435, 130, "الموديل", "model", { s: 12, c: C.teal })}
${T(435, 160, "y = f(x)", { a: "middle", s: 13, mono: true, w: 800 })}
${T(435, 190, "weights", { a: "middle", s: 10, mono: true, c: C.ink3 })}
${ARROW(278, 170, 356, 160, { id: "t" })}
${R(540, 130, 80, 60, { fill: C.tur100, stroke: C.tur })}
${BI(580, 158, "تنبؤ", "output", { s: 11 })}
${T(580, 178, "0.91", { a: "middle", s: 13, mono: true, w: 900 })}
${ARROW(514, 160, 536, 160, { id: "t" })}
${BI(320, 280, "الموديل بيتعلم من أمثلة، والدقة بتتقاس على بيانات ما شافهاش", "A model learns from examples, and accuracy is measured on data it never saw", { s: 11 })}
${BI(320, 306, "الوزن الغلط في التدريب بيبان كخطأ في التنبؤ", "A wrong weight in training shows up as a wrong prediction", { s: 11, c: C.ink3 })}
`);

/* ---------------- 18. data annotation ---------------- */
fig("data-annotation", "وسم البيانات", "Data annotation", "ai", `
${R(40, 60, 220, 160, { fill: C.tur100, stroke: C.line })}
${R(90, 110, 100, 70, { fill: C.white, stroke: C.ink3 })}
${R(84, 104, 112, 82, { fill: "none", stroke: C.pos, sw: 2.5 })}
${T(140, 90, "tight · correct", { a: "middle", s: 10, mono: true, c: C.pos })}
${R(320, 60, 220, 160, { fill: C.tur100, stroke: C.line })}
${R(370, 110, 100, 70, { fill: C.white, stroke: C.ink3 })}
${R(340, 80, 190, 130, { fill: "none", stroke: C.crit, sw: 2.5, dash: "6 4" })}
${T(435, 72, "loose · wrong", { a: "middle", s: 10, mono: true, c: C.crit })}
${BI(160, 260, "الإطار الضيق بيعلّم الموديل الشكل", "A tight box teaches the shape", { s: 11, c: C.pos })}
${BI(430, 260, "الإطار الواسع بيعلّمه الخلفية", "A loose box teaches the background", { s: 11, c: C.crit })}
${R(40, 290, 500, 60, { fill: C.white, stroke: C.line })}
${BI(290, 318, "جودة الوسم بتحدد سقف دقة الموديل", "Annotation quality sets the ceiling on model accuracy", { s: 11 })}
${BI(290, 338, "المراجعة باتفاق المراجعين هي اللي بتكشف الوسم الغلط", "Inter-annotator agreement is what exposes bad labels", { s: 10.5, c: C.ink3 })}
`);

/* ---------------- 19. industrial sensors ---------------- */
fig("industrial-sensors", "الحساسات في المصنع", "Sensors on the line", "ai", defs(["t"]) + `
${R(30, 190, 580, 24, { rx: 10, fill: C.beige })}
${[0, 1, 2, 3].map((i) => R(70 + i * 140, 150, 70, 40, { fill: C.white, stroke: C.line })).join("")}
${CIRC(190, 132, 9, { fill: C.gold, stroke: C.gold600 })}
${T(190, 112, "temp 68.4°C", { a: "middle", s: 9.5, mono: true, c: C.ink3 })}
${CIRC(330, 132, 9, { fill: C.tur, stroke: C.teal })}
${T(330, 112, "vibration 2.1 mm/s", { a: "middle", s: 9.5, mono: true, c: C.ink3 })}
${CIRC(470, 132, 9, { fill: C.blue, stroke: C.blue })}
${T(470, 112, "pressure 4.2 bar", { a: "middle", s: 9.5, mono: true, c: C.ink3 })}
${R(356, 34, 258, 66, { fill: C.tur100, stroke: C.tur })}
${BI(485, 58, "قراءة ← فلترة ← عتبة", "reading → filter → threshold", { s: 10.5 })}
${BI(485, 78, "التنبيه محتاج عتبة مش قراءة واحدة", "An alert needs a threshold, not one reading", { s: 9.5, c: C.ink3 })}
${BI(320, 260, "الحساس بيقيس؛ والقرار محتاج سياق", "A sensor measures; a decision needs context", { s: 12 })}
${BI(320, 288, "قراءة واحدة شاذة مش دليل على عطل", "One odd reading is not proof of a fault", { s: 11, c: C.ink3 })}
${BI(320, 330, "الصيانة التنبؤية بتستخدم اتجاه القراءات مع الوقت", "Predictive maintenance uses the trend over time", { s: 11, c: C.ink3 })}
`);

/* ---------------- 20. AI monitoring ---------------- */
fig("ai-monitoring", "مراقبة نظام الذكاء الاصطناعي", "Monitoring an AI system", "ai", `
${R(30, 50, 270, 260, { fill: C.white, stroke: C.line })}
${T(50, 78, "metrics", { s: 11, mono: true, w: 900, c: C.teal })}
${[["CPU", 62, C.tur], ["memory", 84, C.tur], ["latency", 41, C.crit], ["errors", 8, C.tur]].map(([n, v, col], i) => {
  const y = 100 + i * 48;
  return T(50, y + 12, n, { s: 10, mono: true }) + R(120, y, 140, 12, { rx: 6, fill: C.line }) + R(120, y, 140 * v / 100, 12, { rx: 6, fill: col }) + T(270, y + 11, v + "%", { s: 10, mono: true, c: C.ink3 });
}).join("")}
${R(330, 50, 280, 120, { fill: C.crit, op: .08, stroke: C.crit })}
${BI(470, 82, "العَرَض", "symptom", { s: 11, c: C.crit })}
${T(470, 110, "latency up 3×", { a: "middle", s: 12, mono: true, w: 800 })}
${BI(470, 140, "مش بالضرورة السبب", "not necessarily the cause", { s: 10.5, c: C.ink3 })}
${R(330, 190, 280, 120, { fill: C.tur100, stroke: C.tur })}
${BI(470, 222, "السبب الجذري", "root cause", { s: 11, c: C.teal })}
${T(470, 250, "memory leak", { a: "middle", s: 12, mono: true, w: 800 })}
${BI(470, 280, "الأرقام هي اللي بتفرّق بينهم", "the numbers tell them apart", { s: 10.5, c: C.ink3 })}
${BI(320, 350, "المراقبة بتحتاج عتبة وتنبيه ومراجعة بشرية", "Monitoring needs a threshold, an alert and a human review", { s: 11, c: C.ink3 })}
`);

/* ---------------- 21. server infrastructure ---------------- */
fig("server-infrastructure", "بنية الخدمة", "Service architecture", "ai", defs(["t"]) + `
${R(20, 150, 90, 70, { fill: C.cream, stroke: C.gold600 })}
${BI(65, 190, "مستخدمين", "users", { s: 11 })}
${R(150, 150, 100, 70, { fill: C.white, stroke: C.tur })}
${BI(200, 190, "موزّع", "balancer", { s: 11 })}
${[0, 1, 2].map((i) => R(300, 80 + i * 90, 110, 60, { fill: C.tur100, stroke: C.tur }) + T(355, 116 + i * 90, "server " + (i + 1), { a: "middle", s: 10, mono: true })).join("")}
${R(460, 150, 110, 70, { fill: C.white, stroke: C.line })}
${BI(515, 190, "قاعدة بيانات", "database", { s: 11 })}
${ARROW(114, 185, 146, 185, { id: "t" })}
${[0, 1, 2].map((i) => ARROW(254, 185, 296, 110 + i * 90, { id: "t", bow: .05 })).join("")}
${[0, 1, 2].map((i) => ARROW(414, 110 + i * 90, 456, 180, { id: "t", bow: .05 })).join("")}
${R(20, 280, 200, 60, { fill: C.white, stroke: C.crit, dash: "6 4" })}
${BI(120, 306, "نسخة احتياطية", "backup", { s: 11, c: C.crit })}
${BI(120, 326, "برّه الخدمة", "off the service", { s: 10, c: C.ink3 })}
${BI(320, 350, "كل طبقة ليها نقطة فشل واحدة على الأقل", "Every layer has at least one single point of failure", { s: 11, c: C.ink3 })}
`);

/* ---------------- 22. backup and recovery ---------------- */
fig("backup-recovery", "النسخ الاحتياطي والاسترجاع", "Backup and recovery", "data", `
${LINE(40, 200, 600, 200, { stroke: C.line, sw: 2 })}
${["النسخة الكاملة", "تغييرات يومية", "نقطة الاسترجاع", "الحادثة", "الاسترجاع"].map((s, i) => {
  const x = 70 + i * 120;
  const en = ["full backup", "daily changes", "restore point", "incident", "recovery"][i];
  const col = i === 3 ? C.crit : i === 4 ? C.pos : C.tur;
  return CIRC(x, 200, 11, { fill: C.white, stroke: col, sw: 3 }) + BI(x, 240, s, en, { s: 10, c: col });
}).join("")}
${R(40, 60, 250, 90, { fill: C.tur100, stroke: C.tur })}
${BI(165, 92, "RPO", "RPO", { s: 12, c: C.teal })}
${BI(165, 116, "كام بيانات ممكن نخسرها", "how much data may be lost", { s: 10.5 })}
${R(330, 60, 270, 90, { fill: C.cream, stroke: C.gold600 })}
${BI(465, 92, "RTO", "RTO", { s: 12 })}
${BI(465, 116, "كام وقت نستحمل نوقف", "how long we can stay down", { s: 10.5 })}
${BI(320, 300, "النسخة اللي متجرّبتش استرجاع مش نسخة", "A backup that was never restored is not a backup", { s: 11, c: C.ink3 })}
`);

/* ---------------- write files + manifest ---------------- */
const manifest = [];
for (const f of figures) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f.w} ${f.h}" role="img" aria-label="${esc(f.titleEn)}" class="diagram diagram--${f.id}" data-concept="${f.id}">
<title>${esc(f.title)} · ${esc(f.titleEn)}</title>
${f.body.trim()}
</svg>
`;
  writeFileSync(join(OUT, f.id + ".svg"), svg, "utf8");
  manifest.push({ id: f.id, file: "assets/diagrams/" + f.id + ".svg", titleAr: f.title, titleEn: f.titleEn, domain: f.domain, viewBox: `0 0 ${f.w} ${f.h}` });
}
writeFileSync(join(OUT, "manifest.json"), JSON.stringify({ version: 1, count: manifest.length, diagrams: manifest }, null, 2) + "\n", "utf8");
console.log("wrote", manifest.length, "diagrams");
