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
const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}"${/[\u0600-\u06FF]/.test(String(s)) ? "" : ' direction="ltr"'} font-size="${o.s || 13}" font-weight="${o.w || 700}" fill="${o.c || C.ink}" text-anchor="${o.a || "start"}"${o.mono ? ' font-family="ui-monospace,SFMono-Regular,Menlo,monospace"' : ' font-family="Cairo,system-ui,sans-serif"'}>${esc(s)}</text>`;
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
/* A figure carries only axis numbers, axis names and short labels. Any full
 * sentence belongs in the page, not inside a drawing that has to shrink to a
 * 260px phone column: NOTE() hands it to the page and leaves nothing behind. */
let pendingNote = null;
const NOTE = (ar, en) => { (pendingNote = pendingNote || []).push({ ar, en }); return ""; };
const fig = (id, title, titleEn, domain, body, w = 640, h = 400) => { figures.push({ id, title, titleEn, domain, w, h, body, notes: pendingNote || [] }); pendingNote = null; };

/* ---------------- 1. computer systems ---------------- */
fig("computer-systems", "مراحل تشغيل الحاسب", "How a computer runs a task", "fundamentals", defs(["t", "k"]) + `
${box(30, 150, 130, 70, "إدخال", "Input", { fill: C.cream })}
${box(235, 140, 170, 90, "معالجة", "Processing", { fill: C.tur100 })}
${box(450, 40, 160, 80, "تخزين", "Storage", { fill: C.white })}
${BI(530, 106, "قراءة / كتابة", "read / write", { s: 10, c: C.ink3 })}
${box(450, 230, 160, 80, "إخراج", "Output", { fill: C.cream })}
${BI(530, 296, "نتيجة", "result", { s: 10, c: C.ink3 })}
${R(250, 258, 140, 40, { fill: C.white, stroke: C.ink3, dash: "5 4", rx: 8 })}
${T(320, 283, "CPU + RAM", { a: "middle", c: C.ink3, mono: true, s: 11 })}
${LINE(320, 230, 320, 258, { stroke: C.ink3, sw: 1.4, dash: "4 4" })}
${ARROW(160, 185, 233, 185, { id: "t" })}
${ARROW(405, 160, 446, 95, { id: "t", bow: .06 })}
${ARROW(405, 210, 446, 258, { id: "t", bow: -.06 })}
${ARROW(450, 120, 412, 158, { id: "k", bow: .1 })}

${NOTE("البيانات بتمشي في اتجاه واحد: إدخال ← معالجة ← تخزين ← إخراج.", "Data moves one way: input → processing → storage → output.")}
${NOTE("الرام مساحة شغل بتفضى لما الكهربا تقطع، والتخزين بيفضل.", "RAM is a workspace that clears on power off; storage keeps what must survive.")}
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
${T(px(x0 + 0.35), py(y0) + 21, "المسافة 1", { a: "middle", s: 10.5, c: C.ink3 })}
${T(px(x0 + 1) - 45, py(y0 + m) - 8, "الارتفاع 1.5", { a: "middle", s: 10.5, c: C.ink3 })}
${T(px(x0) - 8, py(y0) - 12, "x = 3", { s: 11, c: C.ink, a: "end", mono: true })}
${T(320, 366, "الميل f'(3) = 1.5", { a: "middle", s: 11.5, c: C.gold600, w: 800 })}
${T(70, 78, "f(x) = x² / 4", { s: 12, c: C.teal, mono: true })}
${NOTE("المماس بيلمس المنحنى عند نقطة واحدة، وميله هو المشتقة عند النقطة دي.", "The tangent touches the curve at one point, and its slope is the derivative there.")}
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
${NOTE("البيانات بتتحرك من التخزين للذاكرة للمعالج.", "Data moves storage → memory → CPU.")}
`);

/* ---------------- 3. data flow ---------------- */
fig("data-flow", "رحلة البيانات", "The data journey", "data", defs(["t"]) + `
${["جمع", "تنظيف", "تحويل", "تخزين", "تحليل"].map((s, i) => box(24 + i * 120, 150, 104, 64, s, ["Collect", "Clean", "Transform", "Store", "Analyse"][i], { fill: i === 4 ? C.cream : C.white })).join("")}
${[0, 1, 2, 3].map((i) => ARROW(128 + i * 120, 182, 146 + i * 120, 182, { id: "t" })).join("")}
${BI(320, 110, "كل خطوة بتقلل الفوضى وبتزيد القيمة", "Each step removes noise and adds value", { s: 12, c: C.ink3 })}
${NOTE("لو خطوة فشلت، الخطأ بيكمل لآخر السلسلة.", "If one step fails, the error travels to the end.")}
`);

/* ---------------- 4. binary ---------------- */
fig("binary-representation", "تمثيل الأرقام بالبت", "Binary representation", "fundamentals", `
${[128, 64, 32, 16, 8, 4, 2, 1].map((w, i) => R(60 + i * 66, 90, 56, 56, { fill: i < 4 ? C.gold : C.tur100, stroke: i < 4 ? C.gold600 : C.tur, sw: 1.6 }) + T(88 + i * 66, 126, String(w), { a: "middle", s: 13, mono: true, w: 800 })).join("")}
${["1", "0", "1", "1", "0", "1", "0", "0"].map((b, i) => T(88 + i * 66, 78, b, { a: "middle", s: 20, w: 900, mono: true, c: b === "1" ? C.teal : C.ink3 })).join("")}
${NOTE("الخانات اللي عليها 1 بس هي اللي بتتحسب.", "Only the places holding 1 count.")}
${NOTE("128 + 32 + 16 + 4 = 180.", "128 + 32 + 16 + 4 = 180.")}
${NOTE("8 بت = بايت واحد، والبايت بيشيل 256 قيمة مختلفة (0 إلى 255).", "8 bits = 1 byte, and a byte holds 256 different values (0–255).")}
${BI(320, 320, "كل خانة وزنها ضعف اللي جنبها", "Each place is worth double the one beside it", { s: 12, c: C.ink3 })}
`);

/* ---------------- 5. variables and memory ---------------- */
fig("variables-memory", "المتغيرات والذاكرة", "Variables and memory", "programming", defs(["t"]) + `
${BI(140, 60, "أسماء", "names", { s: 12, c: C.ink3 })}
${BI(460, 60, "كائنات", "objects", { s: 12, c: C.ink3 })}
${["x", "y"].map((n, i) => R(70, 90 + i * 90, 140, 52, { fill: C.white, stroke: C.tur, sw: 2 }) + T(140, 123 + i * 90, n, { a: "middle", s: 18, mono: true, w: 800 })).join("")}
${[["6", 0, C.gold], ["5", 1, C.tur100]].map(([v, i, fill]) => R(380, 90 + i * 90, 170, 52, { fill, stroke: fill === C.gold ? C.gold600 : C.tur, sw: 2 }) + T(465, 123 + i * 90, v, { a: "middle", s: 22, mono: true, w: 900 })).join("")}
${ARROW(214, 116, 376, 116, { id: "t" })}${ARROW(214, 206, 376, 206, { id: "t" })}
${NOTE("بعد \u2066x = x + 1\u2069 الاسم اتحرك لكائن جديد، ومش بيتعدّل في مكانه.", "After x = x + 1 the name moved to a new object; nothing was edited in place.")}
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
${NOTE("نفس المدخلات بترجع نفس المخرجات، وده اللي بيخليها قابلة للاختبار.", "Same inputs return the same output, which is what makes it testable.")}
`);

/* ---------------- 7. conditionals ---------------- */
fig("conditionals", "الشرط", "A conditional", "programming", defs(["t", "r"]) + `
${R(20, 165, 90, 46, { fill: C.white, rx: 23 })}
${BI(65, 194, "بداية", "start", { s: 11 })}
<path d="M250,120 L360,188 L250,256 L140,188 Z" fill="${C.gold}" opacity=".35" stroke="${C.gold600}" stroke-width="2"/>
${T(250, 193, "score >= 50", { a: "middle", s: 12, mono: true, w: 800 })}
${ARROW(112, 188, 138, 188, { id: "t" })}
${R(430, 110, 180, 52, { fill: C.white, stroke: C.pos, sw: 2 })}
${T(520, 142, 'print("pass")', { a: "middle", s: 11, mono: true, c: C.pos })}
${R(430, 230, 180, 52, { fill: C.white, stroke: C.crit, sw: 2 })}
${T(520, 262, 'print("fail")', { a: "middle", s: 11, mono: true, c: C.crit })}
${ARROW(358, 170, 426, 136, { id: "t" })}${ARROW(358, 206, 426, 256, { id: "r" })}
${BI(392, 140, "صح (True)", "True", { s: 10, c: C.pos, a: "start" })}
${BI(392, 240, "غلط (False)", "False", { s: 10, c: C.crit, a: "start" })}
${NOTE("مسار واحد بس بيتنفّذ، ومفيش تنفيذ جزئي للاتنين.", "Exactly one branch runs, never a bit of both.")}
`);

/* ---------------- 8. loops ---------------- */
fig("loops", "الحلقة", "A loop", "programming", defs(["t"]) + `
${CIRC(200, 190, 100, { fill: "none", stroke: C.line, sw: 14 })}
${CIRC(200, 190, 100, { fill: "none", stroke: C.tur, sw: 14, })}`.replace('stroke-width="14" />', 'stroke-width="14" stroke-dasharray="471 628" stroke-linecap="round" transform="rotate(-90 200 190)"/>') + `
${T(200, 180, "for i in", { a: "middle", s: 12, mono: true })}
${T(200, 200, "range(1,5)", { a: "middle", s: 12, mono: true })}
${BI(200, 224, "4 دورات", "4 iterations", { s: 11, c: C.ink3 })}
${R(380, 110, 220, 70, { fill: C.tur100, stroke: C.tur })}
${T(400, 140, "total", { s: 11, mono: true, c: C.teal })}
${T(400, 166, "0 → 1 → 3 → 6 → 10", { s: 12, mono: true, w: 800 })}
${R(380, 200, 220, 70, { fill: C.white, stroke: C.line })}
${BI(339, 222, "شرط الخروج", "exit condition", { s: 10, c: C.ink3 })}
${BI(400, 254, "مفيش عناصر تانية → وقوف", "no more items → stop", { s: 11 })}
${ARROW(302, 150, 376, 145, { id: "t" })}
${ARROW(376, 236, 302, 230, { id: "t" })}
${NOTE("الحلقة بتعيد نفس الخطوات على عناصر مختلفة.", "A loop repeats the same steps over different items.")}
`);

/* ---------------- 9. OOP ---------------- */
fig("oop", "الكلاس والكائن", "Class and object", "programming", defs(["t"]) + `
${R(40, 60, 200, 150, { fill: C.white, stroke: C.teal, sw: 2 })}
${T(60, 88, "class Student", { s: 12, mono: true, w: 800, c: C.teal })}
${LINE(40, 100, 240, 100, { stroke: C.line })}
${T(60, 124, "name", { s: 11, mono: true })}${T(60, 146, "grade", { s: 11, mono: true })}${T(60, 176, "promote()", { s: 11, mono: true, c: C.ink3 })}
${R(166, 66, 66, 20, { rx: 10, fill: C.gold, stroke: C.gold600, sw: 1 })}
${BI(199, 81, "قالب", "blueprint", { s: 10, c: C.ink }) }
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
${NOTE("الكلاس مش كائن: هو الوصف اللي بيتعمل منه الكائنات.", "A class is not an object: it is the description objects are made from.")}
`);

/* ---------------- 10. data structures ---------------- */
fig("data-structures", "تركيب البيانات", "Data structures", "programming", `
${BI(100, 50, "مصفوفة (Array)", "Array", { s: 12, c: C.teal })}
${[10, 20, 30, 40].map((v, i) => R(40 + i * 62, 64, 54, 44, { fill: C.tur100, stroke: C.tur }) + T(67 + i * 62, 92, String(v), { a: "middle", s: 12, mono: true, w: 800 }) + T(67 + i * 62, 122, "[" + i + "]", { a: "middle", s: 9, mono: true, c: C.ink3 })).join("")}
${BI(395, 50, "مكدس (Stack · LIFO)", "Stack · LIFO", { s: 12, c: C.teal })}
${[0, 1, 2].map((i) => R(330, 64 + i * 40, 130, 34, { fill: i === 0 ? C.gold : C.white, stroke: C.line })).join("")}
${T(395, 86, "push/pop", { a: "middle", s: 10, mono: true })}
${BI(565, 50, "طابور (Queue · FIFO)", "Queue · FIFO", { s: 12, c: C.teal })}
${[0, 1, 2, 3].map((i) => R(500 + i * 34, 64, 30, 34, { fill: i === 0 ? C.gold : C.white, stroke: C.line })).join("")}
${T(568, 120, "in → out", { a: "middle", s: 10, mono: true, c: C.ink3 })}
${BI(120, 200, "شجرة (Tree)", "Tree", { s: 12, c: C.teal })}
${CIRC(120, 230, 18, { fill: C.tur100, stroke: C.tur })}${T(120, 235, "8", { a: "middle", s: 11, mono: true })}
${CIRC(70, 285, 16, { fill: C.white, stroke: C.line })}${T(70, 290, "3", { a: "middle", s: 11, mono: true })}
${CIRC(170, 285, 16, { fill: C.white, stroke: C.line })}${T(170, 290, "10", { a: "middle", s: 11, mono: true })}
${LINE(110, 244, 80, 272, { stroke: C.tur })}${LINE(130, 244, 160, 272, { stroke: C.tur })}
${NOTE("كل تركيب بيحل مشكلة مختلفة: وصول سريع، أو ترتيب، أو بحث.", "Each structure solves a different problem: fast access, ordering, or search.")}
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
${BI(530, 108, "معدل التغير", "rate of change", { s: 11, c: C.ink3 })}
<path d="M60,330 C160,330 200,190 320,190 C440,190 480,250 580,250" fill="none" stroke="${C.tur}" stroke-width="3"/>
${LINE(60, 340, 600, 340, { stroke: C.line })}${LINE(60, 340, 60, 160, { stroke: C.line })}
${CIRC(320, 190, 6, { fill: C.gold600, stroke: C.white, sw: 2 })}
${T(320, 172, "القمة: الميل = 0", { a: "middle", s: 11, c: C.gold600, w: 800 })}
${NOTE("الرسم بيوضّح العلاقة، لكن الحساب هو اللي بيحدد القيمة بالظبط.", "The drawing shows the relation; the calculation fixes the exact value.")}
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
${NOTE("الرقم جنب كل سطر هو ترتيب التنفيذ، مش ترتيب الكتابة.", "The number beside each line is its execution step, not where it is written.")}
`, 640, 232);
}

/* ---------------- 12. probability ---------------- */
fig("probability", "الاحتمال", "Probability", "statistics", `
${BI(150, 46, "مساحة العينة · زهرين", "Sample space · two dice", { s: 12, c: C.teal })}
${Array.from({ length: 36 }).map((_, i) => {
  const r = Math.floor(i / 6), c = i % 6, sum = r + c + 2;
  const hit = sum === 7;
  return R(40 + c * 42, 62 + r * 34, 36, 28, { rx: 6, fill: hit ? C.gold : C.white, stroke: hit ? C.gold600 : C.line, sw: hit ? 2 : 1 }) + T(58 + c * 42, 81 + r * 34, String(sum), { a: "middle", s: 10, mono: true, c: hit ? C.ink : C.ink3 });
}).join("")}
${R(320, 60, 290, 130, { fill: C.tur100, stroke: C.tur })}
${BI(465, 90, "مجموع 7 بيحصل في 6 حالات", "A sum of 7 happens in 6 outcomes", { s: 12 })}
${T(465, 122, "P(7) = 6/36 = 1/6 ≈ 0.167", { a: "middle", s: 14, mono: true, w: 800 })}
${BI(465, 152, "من 36 حالة ممكنة كلها متساوية", "out of 36 equally likely outcomes", { s: 11, c: C.ink3 })}
${R(320, 210, 290, 74, { fill: C.white, stroke: C.line })}
${BI(465, 236, "التجربة بتقرب من 1/6", "The experiment approaches 1/6", { s: 11 })}
${BI(465, 254, "كل ما عدد الرميات يزيد", "as the number of throws grows", { s: 10, c: C.ink3 })}
${NOTE("الاحتمال النظري ≠ نتيجة تجربة واحدة.", "Theoretical probability ≠ the result of one experiment.")}
`);

/* ---------------- 13. distributions ---------------- */
fig("distributions", "التوزيعات", "Distributions", "statistics", `
${LINE(40, 200, 600, 200, { stroke: C.line })}
<path d="M60,196 C140,196 150,70 220,70 C290,70 300,196 380,196" fill="none" stroke="${C.tur}" stroke-width="3"/>
<path d="M60,196 L380,196" stroke="${C.tur}" stroke-width="3" opacity=".25"/>
<path d="M400,196 L400,120 L560,120 L560,196 Z" fill="none" stroke="${C.blue}" stroke-width="3" opacity=".75"/>
<path d="M400,196 C440,196 450,80 480,80 C510,80 560,196 560,196" fill="none" stroke="${C.violet}" stroke-width="3"/>
${BI(220, 56, "طبيعي (Normal)", "Normal", { s: 10, c: C.tur })}
${BI(480, 66, "منتظم / ملتوي (Uniform / Skewed)", "Uniform / Skewed", { s: 10, c: C.violet })}
${BI(320, 250, "الشكل هو اللي بيحدد أي إحصاء مناسب", "The shape decides which statistic is appropriate", { s: 12 })}
${NOTE("المتوسط والانحراف المعياري بيوصفوا المركز والانتشار، مش شكل التوزيع نفسه.", "Mean and SD describe the centre and the spread, not the shape itself.")}
${NOTE("التوزيع الطبيعي متماثل، والملتوي ليه ذيل طويل ناحية واحدة.", "A normal curve is symmetric, while a skewed one has a long tail on one side.")}
`);

/* ---------------- 14. vectors and matrices ---------------- */
fig("vectors-matrices", "المتجهات والمصفوفات", "Vectors and matrices", "math", `
${LINE(60, 220, 320, 220, { stroke: C.line })}${LINE(190, 300, 190, 60, { stroke: C.line })}
${ARROW(190, 220, 290, 140, { id: "t" })}
${T(296, 134, "a = (2, 1)", { s: 11, mono: true, c: C.teal })}
${ARROW(190, 220, 130, 120, { id: "g" })}
${T(96, 112, "b = (−1, 2)", { s: 11, mono: true, c: C.gold600 })}
${LINE(290, 140, 130, 120, { stroke: C.line, dash: "4 4" })}
${BI(210, 320, "a·b = 0 يعني المتجهين عموديين", "a·b = 0 means the vectors are perpendicular", { s: 10, c: C.ink3 })}
${R(360, 70, 240, 220, { fill: C.tur100, stroke: C.tur })}
${T(480, 100, "A = [ 2  1 ]", { a: "middle", s: 12, mono: true, w: 800 })}
${T(480, 124, "    [ 0  3 ]", { a: "middle", s: 12, mono: true, w: 800 })}
${T(480, 160, "det(A) = 6", { a: "middle", s: 11, mono: true })}
${BI(480, 186, "المساحة ×6", "area ×6", { s: 11, c: C.ink3 })}
${BI(480, 230, "المصفوفة بتحوّل المستوى", "a matrix transforms the plane", { s: 11 })}
${NOTE("المحدد بيقول المساحة اتكبّرت قد إيه.", "The determinant scales area.")}
${NOTE("الضرب النقطي بيقيس التوافق في الاتجاه.", "The dot product measures alignment of direction.")}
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
${R(240, 236, 220, 72, { rx: 10, fill: C.white, stroke: C.crit, dash: "6 4" })}
${BI(350, 260, "سطر يتيم", "orphan row", { s: 10.5, w: 800, c: C.crit })}
${T(350, 281, "student_id 7 · class_id 99", { a: "middle", s: 10.5, mono: true })}
${BI(350, 300, "مفيش فصل رقم 99", "no class 99", { s: 10.5, c: C.crit })}
${NOTE("المفتاح الخارجي هو اللي بيخلّي العلاقة موجودة فعلًا.", "The foreign key is what makes the relationship real.")}
${NOTE("من غير مفتاح خارجي، السطر في STUDENTS مش عارف هو تابع لأي فصل.", "Without the foreign key a student row cannot say which class it belongs to.")}
`);

/* ---------------- 16. data pipelines ---------------- */
fig("data-pipelines", "خط أنابيب البيانات", "A data pipeline", "data", defs(["t"]) + `
${[["المصدر", "source"], ["تحقق", "validate"], ["تحويل", "transform"], ["مخزن", "warehouse"], ["لوحة", "dashboard"]].map(([ar, en], i) => {
  const y = 60 + i * 60;
  return R(40, y, 200, 42, { fill: i === 4 ? C.cream : C.white, stroke: C.line }) + BI(140, y + 27, ar + " (" + en + ")", en, { s: 11 });
}).join("")}
${[0, 1, 2, 3].map((i) => ARROW(140, 104 + i * 60, 140, 116 + i * 60, { id: "t" })).join("")}
${R(320, 60, 290, 200, { fill: C.tur100, stroke: C.tur })}
${BI(465, 90, "كل مرحلة بتسجّل:", "Every stage logs:", { s: 11 })}
${BI(465, 106, "كام صف دخل، وكام خرج، وكام اترفض", "rows in, rows out, rows rejected", { s: 10, c: C.ink3 })}
${BI(465, 130, "دخل: 10,000", "in: 10,000", { s: 11 })}
${BI(465, 152, "خرج: 9,842", "out: 9,842", { s: 11 })}
${BI(465, 174, "اترفض: 158", "rejected: 158", { s: 11, c: C.crit })}
${BI(465, 210, "لو الأرقام مش متساوية", "If those numbers do not add up", { s: 10, c: C.ink3 })}
${BI(465, 226, "فيه خطوة بتضيّع بيانات", "a step is losing data", { s: 10, c: C.ink3 })}
${NOTE("الأنابيب بتشتغل على دفعات أو على تدفق مستمر.", "Pipelines run in batches or as a stream.")}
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
${NOTE("الموديل بيتعلم من أمثلة، والدقة بتتقاس على بيانات ما شافهاش.", "A model learns from examples, and accuracy is measured on data it never saw.")}
${NOTE("الوزن الغلط في التدريب بيبان كخطأ في التنبؤ.", "A wrong weight in training shows up as a wrong prediction.")}
`);

/* ---------------- 18. data annotation ---------------- */
fig("data-annotation", "وسم البيانات", "Data annotation", "ai", `
${R(40, 60, 220, 160, { fill: C.tur100, stroke: C.line })}
${R(90, 110, 100, 70, { fill: C.white, stroke: C.ink3 })}
${R(84, 104, 112, 82, { fill: "none", stroke: C.pos, sw: 2.5 })}
${BI(140, 90, "ضيق · صح", "tight · correct", { s: 10, c: C.pos })}
${R(320, 60, 220, 160, { fill: C.tur100, stroke: C.line })}
${R(370, 110, 100, 70, { fill: C.white, stroke: C.ink3 })}
${R(340, 80, 190, 130, { fill: "none", stroke: C.crit, sw: 2.5, dash: "6 4" })}
${BI(435, 72, "واسع · غلط", "loose · wrong", { s: 10, c: C.crit })}
${BI(160, 260, "الإطار الضيق بيعلّم الموديل الشكل", "A tight box teaches the shape", { s: 11, c: C.pos })}
${BI(430, 260, "الإطار الواسع بيعلّمه الخلفية", "A loose box teaches the background", { s: 11, c: C.crit })}
${R(40, 290, 500, 60, { fill: C.white, stroke: C.line })}
${BI(290, 318, "جودة الوسم بتحدد سقف دقة الموديل", "Annotation quality sets the ceiling on model accuracy", { s: 11 })}
${NOTE("المراجعة باتفاق المراجعين هي اللي بتكشف الوسم الغلط.", "Inter-annotator agreement is what exposes bad labels.")}
`);

/* ---------------- 19. industrial sensors ---------------- */
fig("industrial-sensors", "الحساسات في المصنع", "Sensors on the line", "ai", defs(["t"]) + `
${R(30, 190, 580, 24, { rx: 10, fill: C.beige })}
${[190, 330, 470].map((x, i) => R(x - 42, 150, 84, 40, { fill: C.white, stroke: C.line }) + BI(x, 176, "محطة " + (i + 1), "station " + (i + 1), { s: 9, c: C.ink3 })).join("")}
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
${NOTE("الصيانة التنبؤية بتستخدم اتجاه القراءات مع الوقت.", "Predictive maintenance uses the trend over time.")}
`);

/* ---------------- 20. AI monitoring ---------------- */
fig("ai-monitoring", "مراقبة نظام الذكاء الاصطناعي", "Monitoring an AI system", "ai", `
${R(30, 50, 270, 260, { fill: C.white, stroke: C.line })}
${BI(100, 78, "مقاييس (metrics)", "metrics", { s: 11, c: C.teal })}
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
${NOTE("المراقبة بتحتاج عتبة وتنبيه ومراجعة بشرية.", "Monitoring needs a threshold, an alert and a human review.")}
`);

/* ---------------- 21. server infrastructure ---------------- */
fig("server-infrastructure", "بنية الخدمة", "Service architecture", "ai", defs(["t", "r"]) + `
${R(20, 150, 90, 70, { fill: C.cream, stroke: C.gold600 })}
${BI(65, 190, "مستخدمين", "users", { s: 11 })}
${R(150, 150, 100, 70, { fill: C.white, stroke: C.tur })}
${BI(200, 190, "موزّع", "balancer", { s: 11 })}
${[0, 1, 2].map((i) => R(300, 80 + i * 90, 110, 60, { fill: C.tur100, stroke: C.tur }) + BI(355, 116 + i * 90, "سيرفر " + (i + 1), "server " + (i + 1), { s: 10 })).join("")}
${R(460, 150, 110, 70, { fill: C.white, stroke: C.line })}
${BI(515, 190, "قاعدة بيانات", "database", { s: 11 })}
${ARROW(114, 185, 146, 185, { id: "t" })}
${[0, 1, 2].map((i) => ARROW(254, 185, 296, 110 + i * 90, { id: "t", bow: .05 })).join("")}
${[0, 1, 2].map((i) => ARROW(414, 110 + i * 90, 456, 180, { id: "t", bow: .05 })).join("")}
<path d="M515,224 V266 H120 V276" fill="none" stroke="${C.crit}" stroke-width="1.6" stroke-dasharray="5 4" marker-end="url(#a-r)"/>
${R(20, 280, 200, 60, { fill: C.white, stroke: C.crit, dash: "6 4" })}
${BI(120, 306, "نسخة احتياطية", "backup", { s: 11, c: C.crit })}
${BI(120, 326, "برّه الخدمة", "off the service", { s: 10, c: C.ink3 })}
${NOTE("كل طبقة ليها نقطة فشل واحدة على الأقل.", "Every layer has at least one single point of failure.")}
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
${NOTE("النسخة اللي متجرّبتش استرجاع مش نسخة.", "A backup that was never restored is not a backup.")}
`);

/* ---------------- 25. who may touch which table ---------------- */
{
  const tables = ["students", "grades", "audit"];
  const roles = [["teacher", ["SELECT", "UPDATE", "—"]], ["student", ["SELECT", "—", "—"]], ["auditor", ["SELECT", "SELECT", "SELECT"]]];
  const cell = (x, y, w, h, tok) => {
    const fill = tok === "SELECT" ? C.tur100 : tok === "UPDATE" ? C.cream : C.white;
    const col = tok === "SELECT" ? C.teal : tok === "UPDATE" ? C.gold600 : C.ink3;
    return R(x, y, w, h, { fill, stroke: C.line, rx: 8 }) + T(x + w / 2, y + h / 2 + 4, tok, { a: "middle", s: 10.5, mono: true, w: 800, c: col });
  };
  fig("db-grants", "مين يقدر يلمس أنهي جدول", "Who may touch which table", "databases", `
${T(30, 52, "role", { s: 10.5, mono: true, c: C.ink3, w: 800 })}
${tables.map((t, i) => T(250 + i * 150, 52, t, { a: "middle", s: 10.5, mono: true, c: C.ink3, w: 800 })).join("")}
${roles.map(([name, toks], r) => {
  const y = 66 + r * 56;
  return BI(96, y + 28, ({ teacher: "المدرّس", student: "الطالب", auditor: "المراجع" })[name] + " (" + name + ")", name, { s: 11.5 }) + toks.map((tok, i) => cell(180 + i * 150, y, 140, 44, tok)).join("");
}).join("")}
${NOTE("أقل صلاحية: كل دور ياخد اللي محتاجه بس.", "Least privilege: each role gets only what it needs.")}
`, 640, 290);
}

/* ---------------- 26. one reading is not an incident ---------------- */
{
  const vals = [120, 118, 125, 122, 130, 128, 135, 540, 150, 132, 126, 124];
  const X = (i) => 70 + i * 46;
  const Y = (v) => 236 - (v / 600) * 170;
  const pts = vals.map((v, i) => X(i).toFixed(1) + "," + Y(v).toFixed(1)).join(" ");
  fig("db-health", "قراءة واحدة مش حادثة", "One reading is not an incident", "databases", `
${[0, 150, 300, 450, 600].map((v) => LINE(70, Y(v), 590, Y(v), { stroke: C.line, sw: 1 }) + T(62, Y(v) + 4, String(v), { a: "end", s: 9, mono: true, c: C.ink3 })).join("")}
${LINE(70, Y(300), 590, Y(300), { stroke: C.crit, sw: 1.6, dash: "6 5" })}
${BI(566, Y(300) + 15, "العتبة 300", "threshold 300", { a: "middle", s: 9.5, c: C.crit })}
<polyline points="${pts}" fill="none" stroke="${C.tur}" stroke-width="2.5" stroke-linejoin="round"/>
${CIRC(X(7), Y(540), 5, { fill: C.crit, stroke: C.white, sw: 2 })}
${T(X(7) - 9, Y(540) - 8, "540", { a: "end", s: 9.5, mono: true, c: C.crit })}
${BI(220, 266, "زمن الاستجابة (ms) · سلسلة كمثال", "latency (ms) · an example series", { a: "middle", s: 9, c: C.ink3 })}
${NOTE("تنبيه على العتبة مع الوقت، مش قراءة واحدة فوق الخط.", "Alert on the threshold held over time, not one sample above the line.")}
`, 640, 308);
}

/* ---------------- 27. the p-value on the curve ---------------- */
{
  const erf = (x) => { const s = x < 0 ? -1 : 1; const a = Math.abs(x); const t = 1 / (1 + 0.3275911 * a); const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a); return s * y; };
  const Phi = (x) => 0.5 * (1 + erf(x / Math.SQRT2));
  const zObs = 2.00, zCrit = 1.96, alpha = 0.05;
  const p = 2 * (1 - Phi(zObs));
  const pdf = (z) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
  const X = (z) => 320 + z * 70, Y = (v) => 212 - v * 380;
  const curve = [];
  for (let z = -4; z <= 4.001; z += 0.05) curve.push(`${X(z).toFixed(1)},${Y(pdf(z)).toFixed(1)}`);
  const tail = (from, to) => {
    const seg = [];
    for (let z = from; z <= to + 1e-9; z += 0.05) seg.push(`${X(z).toFixed(1)},${Y(pdf(z)).toFixed(1)}`);
    return seg;
  };
  const aL = tail(-4, -zCrit), aR = tail(zCrit, 4), pL = tail(-4, -zObs), pR = tail(zObs, 4);
  fig("hypothesis-test", "قيمة p على المنحنى", "The p-value on the curve", "statistics", `
${LINE(40, 212, 600, 212, { stroke: C.line, sw: 1.4 })}
<path d="M${aL.join(" L")} L${X(-zCrit).toFixed(1)},212 Z" fill="${C.crit}" opacity=".14"/>
<path d="M${aR.join(" L")} L${X(4).toFixed(1)},212 Z" fill="${C.crit}" opacity=".14"/>
<path d="M${pL.join(" L")} L${X(-zObs).toFixed(1)},212 Z" fill="${C.gold600}" opacity=".5"/>
<path d="M${pR.join(" L")} L${X(4).toFixed(1)},212 Z" fill="${C.gold600}" opacity=".5"/>
<polyline points="${curve.join(" ")}" fill="none" stroke="${C.tur}" stroke-width="2.5"/>
${LINE(X(-zCrit), 212, X(-zCrit), Y(pdf(zCrit)), { stroke: C.crit, sw: 1.2, dash: "4 4" })}
${LINE(X(zCrit), 212, X(zCrit), Y(pdf(zCrit)), { stroke: C.crit, sw: 1.2, dash: "4 4" })}
${T(X(-zCrit) - 4, 252, "−1.96", { a: "end", s: 12, mono: true, c: C.crit })}
${T(X(zCrit) + 4, 252, "+1.96", { s: 12, mono: true, c: C.crit })}
${LINE(X(zObs), 212, X(zObs), Y(pdf(zObs)), { stroke: C.ink, sw: 1.6 })}
${CIRC(X(zObs), Y(pdf(zObs)), 5, { fill: C.ink, stroke: C.white, sw: 2 })}
${T(X(zObs) + 10, Y(pdf(zObs)) - 24, "z = " + zObs.toFixed(2), { s: 12, mono: true, w: 800 })}
${BI(X(-2.2), 196, "α", "alpha", { s: 11, c: C.crit })}
${BI(X(3.1), 196, "p", "p", { s: 12, c: C.gold600 })}
${T(320, 276, "α = " + alpha.toFixed(2) + "  ·  p = " + p.toFixed(4), { a: "middle", s: 14, mono: true, w: 800, c: C.teal })}
${NOTE("p أصغر من α يعني النتيجة بعيدة عن الفرض الصفري.", "A p below alpha means the result sits far from the null.")}
`, 640, 300);
}

/* ---------------- 28. a line through the points ---------------- */
{
  const xs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const ys = [2, 3, 3, 5, 6, 6, 8, 8, 9, 11];
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  const sxy = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0);
  const sxx = xs.reduce((s, x) => s + (x - mx) * (x - mx), 0);
  const syy = ys.reduce((s, y) => s + (y - my) * (y - my), 0);
  const b1 = sxy / sxx, b0 = my - b1 * mx, r2 = (sxy * sxy) / (sxx * syy);
  const X = (x) => 80 + (x - 1) * (480 / 9), Y = (y) => 250 - y * 16;
  fig("scatter-fit", "الخط اللي بيوصف النقط", "The line through the points", "statistics", `
${LINE(80, 250, 580, 250, { stroke: C.line, sw: 1.4 })}${LINE(80, 250, 80, 60, { stroke: C.line, sw: 1.4 })}
${xs.map((x, i) => CIRC(X(x), Y(ys[i]), 5, { fill: C.tur100, stroke: C.tur, sw: 2 })).join("")}
${LINE(X(1), Y(b0 + b1 * 1), X(10), Y(b0 + b1 * 10), { stroke: C.gold600, sw: 2.5 })}
${T(96, 88, "y = " + b1.toFixed(2) + "x + " + b0.toFixed(2), { s: 12, mono: true, w: 800, c: C.gold600 })}
${T(96, 110, "r² = " + r2.toFixed(2), { s: 12, mono: true, w: 800 })}
${NOTE("الخط بيوصف الاتجاه، ومش دليل إن x هو السبب.", "The line describes the trend; it does not show that x causes y.")}
`, 640, 300);
}

/* ---------------- 29. who the sample missed ---------------- */
{
  const dots = [];
  for (let i = 0; i < 40; i++) {
    const col = i % 8, row = Math.floor(i / 8);
    const framed = col < 6;
    const v = framed ? 4 + (i % 2) : 1 + (i % 2);
    dots.push({ x: 70 + col * 32, y: 74 + row * 32, framed, v });
  }
  const framedDots = dots.filter((d) => d.framed);
  const mFrame = framedDots.reduce((s, d) => s + d.v, 0) / framedDots.length;
  const mAll = dots.reduce((s, d) => s + d.v, 0) / dots.length;
  const barW = 220;
  fig("sampling-bias", "اللي برّه الإطار مش في العينة", "What the frame misses never enters the sample", "data", `
${R(52, 56, 194, 156, { rx: 10, fill: C.tur100, stroke: C.tur, dash: "6 5" })}
${dots.map((d) => CIRC(d.x, d.y, 7, { fill: d.framed ? C.tur : C.gold, stroke: d.framed ? C.teal : C.gold600, sw: 1.5 })).join("")}
${BI(150, 226, "إطار المعاينة", "sampling frame", { s: 9.5, c: C.teal })}
${BI(278, 240, "اللي مش أونلاين", "offline group", { s: 9.5, c: C.ink3 })}
${R(330, 70, barW, 34, { rx: 8, fill: C.white, stroke: C.line })}
${R(330, 70, barW * (mFrame / 5), 34, { rx: 8, fill: C.tur, stroke: C.tur })}
${BI(440, 62, "العينة: " + mFrame.toFixed(1) + " من 5", "sample: " + mFrame.toFixed(1) + " / 5", { s: 11 })}
${R(330, 130, barW, 34, { rx: 8, fill: C.white, stroke: C.line })}
${R(330, 130, barW * (mAll / 5), 34, { rx: 8, fill: C.gold, stroke: C.gold600 })}
${BI(440, 122, "الكل: " + mAll.toFixed(1) + " من 5", "everyone: " + mAll.toFixed(1) + " / 5", { s: 11 })}
${NOTE("نفس السؤال بإجابتين، والفرق هو اللي الإطار سابه بره.", "The same question, two answers: the gap is what the frame left out.")}
`, 640, 290);
}


/* ---------------- mobile variants ----------------
 * A 640-unit canvas shrunk into a 262px phone column renders 13px text at
 * 5.3px. These narrower canvases are 300 units wide with nothing smaller than
 * 13 units, so at 320 (262/300 = 0.87) the smallest label is 11.3px. They also
 * drop to a few axis numbers and stack dense figures instead of shrinking them.
 */
const MOBILE = {
  "hypothesis-test": { h: 240, body: (() => {
    const pdf = (z) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
    const X = (z) => 150 + z * 34, Y = (v) => 150 - v * 250;
    const curve = [], seg = (a, b) => { const out = []; for (let z = a; z <= b + 1e-9; z += 0.05) out.push(`${X(z).toFixed(1)},${Y(pdf(z)).toFixed(1)}`); return out; };
    for (let z = -3.2; z <= 3.2001; z += 0.05) curve.push(`${X(z).toFixed(1)},${Y(pdf(z)).toFixed(1)}`);
    const aL = seg(-3.2, -1.96), aR = seg(1.96, 3.2), pL = seg(-3.2, -2), pR = seg(2, 3.2);
    return `
${LINE(20, 150, 280, 150, { stroke: C.line, sw: 1.4 })}
<path d="M${aL.join(" L")} L${X(-1.96).toFixed(1)},150 Z" fill="${C.crit}" opacity=".16"/>
<path d="M${aR.join(" L")} L${X(3.2).toFixed(1)},150 Z" fill="${C.crit}" opacity=".16"/>
<path d="M${pL.join(" L")} L${X(-2).toFixed(1)},150 Z" fill="${C.gold600}" opacity=".5"/>
<path d="M${pR.join(" L")} L${X(3.2).toFixed(1)},150 Z" fill="${C.gold600}" opacity=".5"/>
<polyline points="${curve.join(" ")}" fill="none" stroke="${C.tur}" stroke-width="2.6"/>
${LINE(X(-1.96), 150, X(-1.96), 96, { stroke: C.crit, sw: 1.4, dash: "4 4" })}
${LINE(X(1.96), 150, X(1.96), 96, { stroke: C.crit, sw: 1.4, dash: "4 4" })}
${LINE(X(2), 150, X(2), Y(pdf(2)) - 26, { stroke: C.ink, sw: 1.6 })}
${CIRC(X(2), Y(pdf(2)) - 26, 4, { fill: C.ink, stroke: C.white, sw: 2 })}
${T(X(2) + 8, Y(pdf(2)) - 34, "z = 2.00", { s: 13, mono: true, w: 800 })}
${T(X(-2), 172, "−2", { a: "middle", s: 13, mono: true, c: C.ink3 })}
${T(X(0), 172, "0", { a: "middle", s: 13, mono: true, c: C.ink3 })}
${T(X(2), 172, "2", { a: "middle", s: 13, mono: true, c: C.ink3 })}
${T(X(-1.96) - 4, 198, "−1.96", { a: "end", s: 13, mono: true, c: C.crit })}
${T(X(1.96) + 4, 198, "+1.96", { s: 13, mono: true, c: C.crit })}
${T(30, 126, "α", { s: 13, c: C.crit, w: 800 })}
${T(262, 126, "p", { s: 13, c: C.gold600, w: 800 })}
${T(150, 226, "α = 0.05 · p = 0.0455", { a: "middle", s: 14, mono: true, w: 800, c: C.teal })}
`;
  })() },
  "distributions": { h: 250, body: `
${BI(150, 26, "طبيعي (Normal)", "Normal", { s: 13, c: C.tur })}
${Array.from({ length: 41 }, (_, i) => { const z = -3 + i * 0.15; return `${150 + z * 36},${116 - Math.exp((-z * z) / 2) * 58}`; }).join(" ").replace(/^/, '<polyline points="').concat('" fill="none" stroke="' + C.tur + '" stroke-width="2.4"/>')}
${LINE(24, 118, 276, 118, { stroke: C.line, sw: 1.2 })}
${BI(150, 158, "ملتوي (Skewed)", "Skewed", { s: 13, c: C.violet })}
${Array.from({ length: 41 }, (_, i) => { const x = i / 40; const y = Math.exp(-Math.pow((x - 0.22) / 0.16, 2) / 2) + 0.35 * Math.exp(-Math.pow((x - 0.62) / 0.3, 2) / 2); return `${30 + x * 240},${228 - y * 46}`; }).join(" ").replace(/^/, '<polyline points="').concat('" fill="none" stroke="' + C.violet + '" stroke-width="2.4"/>')}
${LINE(24, 230, 276, 230, { stroke: C.line, sw: 1.2 })}
` },
  "vectors-matrices": { h: 260, body: `
${LINE(50, 150, 260, 150, { stroke: C.line, sw: 1.4 })}
${LINE(50, 150, 50, 30, { stroke: C.line, sw: 1.4 })}
<path d="M50,150 L180,150 L180,60 Z" fill="${C.tur100}" opacity=".7" stroke="none"/>
${LINE(50, 150, 180, 150, { stroke: C.tur, sw: 3 })}
${LINE(50, 150, 180, 60, { stroke: C.teal, sw: 2.4 })}
${LINE(50, 150, 50, 60, { stroke: C.gold600, sw: 3 })}
${T(186, 156, "a", { s: 14, mono: true, w: 800, c: C.teal })}
${T(40, 56, "b", { s: 14, mono: true, w: 800, c: C.gold600 })}
<path d="M50,138 L62,138 L62,150" fill="none" stroke="${C.ink3}" stroke-width="1.4"/>
${T(68, 126, "90°", { s: 13, mono: true, c: C.ink3 })}
${T(50, 196, "det(A) = 6", { s: 14, mono: true, w: 800 })}
${BI(50, 226, "المساحة ×6", "area ×6", { s: 13, c: C.ink3 })}
` },
  "data-pipelines": { h: 350, body: `
${[["المصدر", "source"], ["تحقق", "validate"], ["تحويل", "transform"], ["مخزن", "warehouse"], ["لوحة", "dashboard"]].map(([ar, en], i) => {
  const y = 16 + i * 50;
  return R(30, y, 240, 40, { fill: i === 4 ? C.cream : C.white, stroke: C.line }) + BI(150, y + 26, ar + " (" + en + ")", en, { s: 13 });
}).join("")}
${[0, 1, 2, 3].map((i) => LINE(150, 56 + i * 50, 150, 64 + i * 50, { stroke: C.tur, sw: 2 })).join("")}
${R(30, 258, 240, 76, { fill: C.tur100, stroke: C.tur })}
${BI(150, 282, "دخل: 10,000", "in: 10,000", { s: 13 })}
${BI(150, 302, "خرج: 9,842", "out: 9,842", { s: 13 })}
${BI(150, 322, "اترفض: 158", "rejected: 158", { s: 13, c: C.crit })}
` },

  /* --- batch A: the first twelve of the remaining twenty-five --- */
  "ai-models": { h: 300, body: (() => {
    const feats = [50, 90, 130, 170], hid = [70, 110, 150];
    return defs(["t"]) + `
${feats.map((y) => CIRC(45, y, 14, { fill: C.tur100, stroke: C.tur })).join("")}
${hid.map((y) => CIRC(140, y, 14, { fill: C.gold, stroke: C.gold600 })).join("")}
${feats.map((fy) => hid.map((hy) => LINE(59, fy, 126, hy, { stroke: C.line, sw: 1 })).join("")).join("")}
${BI(64, 200, "خصائص", "features", { s: 13, c: C.ink3 })}
${R(186, 44, 96, 140, { fill: C.white, stroke: C.teal, sw: 2 })}
${BI(234, 76, "الموديل", "model", { s: 13, c: C.teal })}
${T(234, 108, "y = f(x)", { a: "middle", s: 13, mono: true, w: 800 })}
${T(234, 136, "weights", { a: "middle", s: 13, mono: true, c: C.ink3 })}
${ARROW(158, 110, 182, 110, { id: "t" })}
${ARROW(234, 188, 234, 214, { id: "t" })}
${R(174, 218, 110, 62, { fill: C.tur100, stroke: C.tur })}
${BI(229, 244, "تنبؤ", "output", { s: 13 })}
${T(229, 268, "0.91", { a: "middle", s: 14, mono: true, w: 900 })}
`;
  })() },
  "ai-monitoring": { h: 366, body: `
${R(16, 14, 268, 152, { fill: C.white, stroke: C.line })}
${BI(98, 40, "مقاييس (metrics)", "metrics", { s: 13, c: C.teal })}
${[["CPU", 62, C.tur], ["memory", 84, C.tur], ["latency", 41, C.crit], ["errors", 8, C.tur]].map(([n, v, col], i) => {
  const y = 58 + i * 26;
  return T(32, y + 14, n, { s: 13, mono: true }) + R(122, y, 116, 13, { rx: 6, fill: C.line }) + R(122, y, 116 * v / 100, 13, { rx: 6, fill: col }) + T(266, y + 13, v + "%", { a: "end", s: 13, mono: true, c: C.ink3 });
}).join("")}
${R(16, 180, 268, 84, { fill: C.crit, op: .08, stroke: C.crit })}
${BI(150, 206, "العَرَض", "symptom", { s: 13, c: C.crit })}
${T(150, 230, "latency up 3×", { a: "middle", s: 13, mono: true, w: 800 })}
${BI(150, 252, "مش بالضرورة السبب", "not necessarily the cause", { s: 13, c: C.ink3 })}
${R(16, 276, 268, 84, { fill: C.tur100, stroke: C.tur })}
${BI(150, 302, "السبب الجذري", "root cause", { s: 13, c: C.teal })}
${T(150, 326, "memory leak", { a: "middle", s: 13, mono: true, w: 800 })}
${BI(150, 348, "الأرقام هي اللي بتفرّق بينهم", "the numbers tell them apart", { s: 13, c: C.ink3 })}
` },
  "backup-recovery": { h: 404, body: `
${R(16, 14, 268, 68, { fill: C.tur100, stroke: C.tur })}
${BI(150, 40, "RPO", "RPO", { s: 14, c: C.teal })}
${BI(150, 64, "كام بيانات ممكن نخسرها", "how much data may be lost", { s: 13 })}
${R(16, 92, 268, 68, { fill: C.cream, stroke: C.gold600 })}
${BI(150, 118, "RTO", "RTO", { s: 14 })}
${BI(150, 142, "كام وقت نستحمل نوقف", "how long we can stay down", { s: 13 })}
${LINE(268, 182, 268, 380, { stroke: C.line, sw: 3 })}
${[["النسخة الكاملة", "full backup", C.tur], ["تغييرات يومية", "daily changes", C.tur], ["نقطة الاسترجاع", "restore point", C.tur], ["الحادثة", "incident", C.crit], ["الاسترجاع", "recovery", C.pos]].map(([ar, en, col], i) => {
  const y = 196 + i * 46;
  return CIRC(268, y, 9, { fill: C.white, stroke: col, sw: 3 }) + LINE(206, y, 258, y, { stroke: C.line, sw: 1.2 }) + BI(140, y + 5, ar, en, { s: 13, c: col });
}).join("")}
` },
  "binary-representation": { h: 222, body: `
${[128, 64, 32, 16].map((w, i) => R(20 + i * 68, 40, 60, 46, { fill: C.gold, stroke: C.gold600, sw: 1.6 }) + T(50 + i * 68, 72, String(w), { a: "middle", s: 13, mono: true, w: 800 })).join("")}
${["1", "0", "1", "1"].map((b, i) => T(50 + i * 68, 28, b, { a: "middle", s: 16, w: 900, mono: true, c: b === "1" ? C.teal : C.ink3 })).join("")}
${[8, 4, 2, 1].map((w, i) => R(20 + i * 68, 122, 60, 46, { fill: C.tur100, stroke: C.tur, sw: 1.6 }) + T(50 + i * 68, 154, String(w), { a: "middle", s: 13, mono: true, w: 800 })).join("")}
${["0", "1", "0", "0"].map((b, i) => T(50 + i * 68, 110, b, { a: "middle", s: 16, w: 900, mono: true, c: b === "1" ? C.teal : C.ink3 })).join("")}
${BI(150, 200, "كل خانة وزنها ضعف اللي جنبها", "Each place is worth double the one beside it", { s: 13, c: C.ink3 })}
` },
  "computer-systems": { h: 396, body: (() => {
    const st = (y, ar, en, fill) => R(20, y, 160, 50, { fill, stroke: C.tur, sw: 1.8 }) + BI(100, y + 31, ar, en, { s: 13 });
    return defs(["t"]) + `
${st(14, "إدخال", "Input", C.cream)}
${st(88, "معالجة", "Processing", C.tur100)}
${R(40, 160, 120, 42, { fill: C.white, stroke: C.ink3, dash: "5 4" })}
${T(100, 187, "CPU + RAM", { a: "middle", c: C.ink3, mono: true, s: 13 })}
${R(20, 234, 160, 68, { fill: C.white, stroke: C.tur, sw: 1.8 })}
${BI(100, 262, "تخزين", "Storage", { s: 13 })}
${BI(100, 288, "قراءة / كتابة", "read / write", { s: 13, c: C.ink3 })}
${R(20, 322, 160, 68, { fill: C.cream, stroke: C.tur, sw: 1.8 })}
${BI(100, 350, "إخراج", "Output", { s: 13 })}
${BI(100, 376, "نتيجة", "result", { s: 13, c: C.ink3 })}
${ARROW(100, 64, 100, 86, { id: "t" })}
${ARROW(100, 138, 100, 158, { id: "t" })}
${ARROW(80, 204, 80, 230, { id: "t" })}
${ARROW(120, 230, 120, 204, { id: "t" })}
${ARROW(100, 302, 100, 318, { id: "t" })}
`;
  })() },
  "conditionals": { h: 320, body: (() => `
${defs(["t", "r"])}
${R(105, 14, 90, 44, { rx: 22, fill: C.white })}
${BI(150, 42, "بداية", "start", { s: 13 })}
${ARROW(150, 58, 150, 96, { id: "t" })}
<path d="M150,100 L245,152 L150,204 L55,152 Z" fill="${C.gold}" opacity=".35" stroke="${C.gold600}" stroke-width="2"/>
${T(150, 157, "score >= 50", { a: "middle", s: 13, mono: true, w: 800 })}
<path d="M245,152 Q288,166 246,206 L226,222" fill="none" stroke="${C.tur}" stroke-width="2" marker-end="url(#a-t)"/>
${BI(196, 176, "صح (True)", "True", { s: 13, c: C.pos })}
<path d="M55,152 Q12,166 54,206 L74,222" fill="none" stroke="${C.tur}" stroke-width="2" marker-end="url(#a-t)"/>
${BI(104, 176, "غلط (False)", "False", { s: 13, c: C.crit })}
${R(160, 226, 120, 50, { fill: C.white, stroke: C.pos, sw: 2 })}
${T(220, 257, 'print("pass")', { a: "middle", s: 13, mono: true, c: C.pos })}
${R(20, 226, 120, 50, { fill: C.white, stroke: C.crit, sw: 2 })}
${T(80, 257, 'print("fail")', { a: "middle", s: 13, mono: true, c: C.crit })}
`
  )() },
  "cpu-memory": { h: 416, body: (() => `
${defs(["t"])}
${R(20, 14, 260, 172, { fill: C.tur100, stroke: C.tur, sw: 2 })}
${T(150, 42, "CPU", { a: "middle", s: 16, w: 900, c: C.teal })}
${R(40, 56, 220, 34, { fill: C.white, rx: 8 })}${T(150, 79, "Control Unit", { a: "middle", s: 13 })}
${R(40, 98, 220, 34, { fill: C.white, rx: 8 })}${T(150, 121, "ALU", { a: "middle", s: 13 })}
${R(40, 140, 220, 34, { fill: C.white, rx: 8 })}${T(150, 163, "Registers", { a: "middle", s: 13 })}
${BI(150, 202, "سرعة عالية جدًا", "very fast, tiny", { c: C.ink3, s: 13 })}
${R(20, 216, 260, 84, { fill: C.cream, stroke: C.gold600, sw: 2 })}
${T(150, 246, "RAM", { a: "middle", s: 16, w: 900, c: C.ink })}
${BI(150, 270, "مساحة عمل مؤقتة", "working space", { s: 13 })}
${BI(150, 292, "بتتمسح بالكهربا", "cleared on power off", { s: 13, c: C.ink3 })}
${R(20, 320, 260, 84, { fill: C.white, stroke: C.beige, sw: 2 })}
${T(150, 348, "SSD / HDD", { a: "middle", s: 14, w: 900 })}
${BI(150, 372, "تخزين دائم", "persistent", { s: 13 })}
${BI(150, 394, "أبطأ بكثير", "much slower", { s: 13, c: C.ink3 })}
${ARROW(40, 188, 40, 214, { id: "t" })}
${ARROW(40, 300, 40, 318, { id: "t" })}
`
  )() },
  "data-annotation": { h: 488, body: (() => `
${R(20, 14, 260, 158, { fill: C.tur100, stroke: C.line })}
${BI(150, 40, "ضيق · صح", "tight · correct", { s: 13, c: C.pos })}
${R(85, 62, 130, 84, { fill: C.white, stroke: C.ink3 })}
${R(76, 54, 148, 100, { fill: "none", stroke: C.pos, sw: 2.5 })}
${BI(150, 196, "الإطار الضيق بيعلّم الموديل الشكل", "A tight box teaches the shape", { s: 13, c: C.pos })}
${R(20, 218, 260, 158, { fill: C.tur100, stroke: C.line })}
${BI(150, 244, "واسع · غلط", "loose · wrong", { s: 13, c: C.crit })}
${R(100, 268, 100, 84, { fill: C.white, stroke: C.ink3 })}
${R(64, 258, 172, 106, { fill: "none", stroke: C.crit, sw: 2.5, dash: "6 4" })}
${BI(150, 400, "الإطار الواسع بيعلّمه الخلفية", "A loose box teaches the background", { s: 13, c: C.crit })}
${R(20, 414, 260, 62, { fill: C.white, stroke: C.line })}
${BI(150, 438, "جودة الوسم بتحدد", "Annotation quality sets", { s: 13 })}
${BI(150, 462, "سقف دقة الموديل", "the ceiling on model accuracy", { s: 13 })}
`
  )() },
  "data-flow": { h: 340, body: (() => {
    const stages = [["جمع", "Collect"], ["تنظيف", "Clean"], ["تحويل", "Transform"], ["تخزين", "Store"], ["تحليل", "Analyse"]];
    return defs(["t"]) + `
${stages.map(([ar, en], i) => R(40, 14 + i * 56, 220, 44, { fill: i === 4 ? C.cream : C.white, stroke: C.line }) + BI(150, 42 + i * 56, ar + " (" + en + ")", en, { s: 13 })).join("")}
${[0, 1, 2, 3].map((i) => ARROW(150, 58 + i * 56, 150, 68 + i * 56, { id: "t" })).join("")}
${BI(150, 316, "كل خطوة بتقلل الفوضى وبتزيد القيمة", "Each step removes noise and adds value", { s: 13, c: C.ink3 })}
`;
  })() },
  "data-structures": { h: 392, body: `
${BI(84, 26, "مصفوفة (Array)", "Array", { s: 14, c: C.teal })}
${[10, 20, 30, 40].map((v, i) => R(20 + i * 68, 38, 60, 44, { fill: C.tur100, stroke: C.tur }) + T(50 + i * 68, 66, String(v), { a: "middle", s: 14, mono: true, w: 800 }) + T(50 + i * 68, 96, "[" + i + "]", { a: "middle", s: 13, mono: true, c: C.ink3 })).join("")}
${BI(84, 130, "مكدس (Stack · LIFO)", "Stack · LIFO", { s: 13, c: C.teal })}
${[0, 1, 2].map((i) => R(20, 142 + i * 38, 120, 32, { fill: i === 0 ? C.gold : C.white, stroke: C.line })).join("")}
${T(80, 163, "push/pop", { a: "middle", s: 13, mono: true })}
${BI(222, 130, "طابور (Queue · FIFO)", "Queue · FIFO", { s: 13, c: C.teal })}
${[0, 1, 2, 3].map((i) => R(160 + i * 33, 142, 29, 32, { fill: i === 0 ? C.gold : C.white, stroke: C.line })).join("")}
${T(226, 190, "in → out", { a: "middle", s: 13, mono: true, c: C.ink3 })}
${BI(62, 276, "شجرة (Tree)", "Tree", { s: 14, c: C.teal })}
${CIRC(90, 310, 18, { fill: C.tur100, stroke: C.tur })}${T(90, 315, "8", { a: "middle", s: 13, mono: true })}
${CIRC(45, 362, 16, { fill: C.white, stroke: C.line })}${T(45, 367, "3", { a: "middle", s: 13, mono: true })}
${CIRC(135, 362, 16, { fill: C.white, stroke: C.line })}${T(135, 367, "10", { a: "middle", s: 13, mono: true })}
${LINE(80, 324, 50, 348, { stroke: C.tur })}${LINE(100, 324, 130, 348, { stroke: C.tur })}
` },
  "database-relationships": { h: 380, body: (() => `
${defs(["t"])}
${R(20, 14, 260, 122, { fill: C.white, stroke: C.tur, sw: 2 })}
${R(20, 14, 260, 32, { fill: C.teal, rx: 12 })}
${T(34, 36, "STUDENTS", { s: 13, mono: true, w: 900, c: C.white })}
${T(34, 70, "student_id  PK", { s: 13, mono: true })}
${T(34, 96, "name", { s: 13, mono: true })}
${T(34, 122, "class_id    FK", { s: 13, mono: true, c: C.teal })}
${ARROW(150, 138, 150, 184, { id: "t" })}
${R(170, 148, 80, 26, { rx: 13, fill: C.gold })}
${T(210, 166, "1 : N", { a: "middle", s: 13, mono: true, w: 900 })}
${R(20, 188, 260, 92, { fill: C.white, stroke: C.tur, sw: 2 })}
${R(20, 188, 260, 32, { fill: C.teal, rx: 12 })}
${T(34, 210, "CLASSES", { s: 13, mono: true, w: 900, c: C.white })}
${T(34, 244, "class_id   PK", { s: 13, mono: true })}
${T(34, 270, "teacher", { s: 13, mono: true })}
${R(20, 300, 260, 72, { rx: 10, fill: C.white, stroke: C.crit, dash: "6 4" })}
${BI(150, 324, "سطر يتيم", "orphan row", { s: 13, w: 800, c: C.crit })}
${T(150, 345, "student_id 7 · class_id 99", { a: "middle", s: 13, mono: true })}
${BI(150, 364, "مفيش فصل رقم 99", "no class 99", { s: 13, c: C.crit })}
`
  )() },
  "db-grants": { h: 384, body: (() => {
    const tables = ["students", "grades", "audit"];
    const roles = [["teacher", ["SELECT", "UPDATE", "—"]], ["student", ["SELECT", "—", "—"]], ["auditor", ["SELECT", "SELECT", "SELECT"]]];
    const chip = (x, y, tok) => {
      const fill = tok === "SELECT" ? C.tur100 : tok === "UPDATE" ? C.cream : C.white;
      const col = tok === "SELECT" ? C.teal : tok === "UPDATE" ? C.gold600 : C.ink3;
      return R(x, y, 96, 24, { fill, stroke: C.line, rx: 8 }) + T(x + 48, y + 17, tok, { a: "middle", s: 13, mono: true, w: 800, c: col });
    };
    return roles.map(([name, toks], r) => {
      const y = 14 + r * 122;
      return BI(150, y + 18, ({ teacher: "المدرّس", student: "الطالب", auditor: "المراجع" })[name] + " (" + name + ")", name, { s: 14 }) +
        tables.map((t, i) => T(24, y + 50 + i * 26, t, { s: 13, mono: true, c: C.ink3 }) + chip(176, y + 34 + i * 26, toks[i])).join("");
    }).join("");
  })() },

  /* --- batch B: the last thirteen --- */
  "db-health": { h: 286, body: (() => {
    const vals = [120, 118, 125, 122, 130, 128, 135, 540, 150, 132, 126, 124];
    const X = (i) => 46 + i * 20, Y = (v) => 206 - (v / 600) * 158;
    const pts = vals.map((v, i) => X(i).toFixed(1) + "," + Y(v).toFixed(1)).join(" ");
    return `
${[0, 150, 300, 450, 600].map((v) => LINE(46, Y(v), 288, Y(v), { stroke: C.line, sw: 1 }) + T(40, Y(v) + 4, String(v), { a: "end", s: 13, mono: true, c: C.ink3 })).join("")}
${LINE(46, Y(300), 288, Y(300), { stroke: C.crit, sw: 1.6, dash: "6 5" })}
<polyline points="${pts}" fill="none" stroke="${C.tur}" stroke-width="2.5" stroke-linejoin="round"/>
${CIRC(X(7), Y(540), 5, { fill: C.crit, stroke: C.white, sw: 2 })}
${T(X(7) + 6, Y(540) - 8, "540", { s: 13, mono: true, c: C.crit })}
${BI(150, 232, "العتبة 300", "threshold 300", { s: 13, c: C.crit })}
${BI(150, 260, "زمن الاستجابة (ms) · سلسلة كمثال", "latency (ms) · an example series", { s: 13, c: C.ink3 })}
`;
  })() },
  "derivative-tangent": { h: 316, body: (() => {
    const px = (x) => 34 + (x + 1) * 36, py = (y) => 240 - y * 18;
    const f = (x) => (x * x) / 4, df = (x) => x / 2;
    const x0 = 3, y0 = f(x0), m = df(x0);
    const pts = [];
    for (let x = -1; x <= 6.001; x += 0.1) pts.push(`${px(x).toFixed(1)},${py(f(x)).toFixed(1)}`);
    return `
${LINE(34, 240, 288, 240, { stroke: C.line })}
${LINE(34, 240, 34, 40, { stroke: C.line })}
<path d="M${pts.join(" L")}" fill="none" stroke="${C.tur}" stroke-width="3"/>
${LINE(px(1.5), py(y0 + m * (1.5 - x0)), px(4.5), py(y0 + m * (4.5 - x0)), { stroke: C.gold600, sw: 3 })}
${CIRC(px(x0), py(y0), 6, { fill: C.gold600, stroke: C.white, sw: 2 })}
${LINE(px(x0), py(y0), px(x0 + 1), py(y0), { stroke: C.ink3, sw: 1.4, dash: "4 3" })}
${LINE(px(x0 + 1), py(y0), px(x0 + 1), py(y0 + m), { stroke: C.ink3, sw: 1.4, dash: "4 3" })}
${T(px(x0 + 0.35), py(y0) + 24, "المسافة 1", { a: "middle", s: 13, c: C.ink3 })}
${T(px(x0 + 1) - 45, py(y0 + m) - 8, "الارتفاع 1.5", { a: "middle", s: 13, c: C.ink3 })}
${T(px(x0) - 8, py(y0) - 12, "x = 3", { s: 13, c: C.ink, a: "end", mono: true })}
${T(34, 34, "f(x) = x² / 4", { s: 13, c: C.teal, mono: true })}
${T(150, 280, "الميل f'(3) = 1.5", { a: "middle", s: 13, c: C.gold600, w: 800 })}
`;
  })() },
  "functions": { h: 306, body: (() => `
${defs(["t"])}
${R(20, 14, 260, 66, { fill: C.cream, stroke: C.gold600, sw: 2 })}
${BI(150, 40, "مدخلات", "inputs", { s: 13 })}
${T(150, 66, "a = 3, b = 4", { a: "middle", s: 13, mono: true })}
${ARROW(150, 82, 150, 104, { id: "t" })}
${R(20, 108, 260, 92, { fill: C.tur100, stroke: C.tur, sw: 2.5 })}
${T(150, 136, "def add(a,b):", { a: "middle", s: 13, mono: true })}
${T(150, 160, "return a + b", { a: "middle", s: 13, mono: true })}
${BI(150, 188, "الدالة", "function", { s: 13, c: C.teal })}
${ARROW(150, 202, 150, 224, { id: "t" })}
${R(20, 228, 260, 64, { fill: C.white, stroke: C.pos, sw: 2 })}
${BI(150, 252, "مخرجات", "output", { s: 13, c: C.pos })}
${T(150, 282, "7", { a: "middle", s: 16, mono: true, w: 900 })}
`
  )() },
  "industrial-sensors": { h: 430, body: `
${[["station 1", "temp 68.4°C", C.gold, C.gold600], ["station 2", "vibration 2.1 mm/s", C.tur, C.teal], ["station 3", "pressure 4.2 bar", C.blue, C.blue]].map(([n, reading, fill, stroke], i) => {
  const y = 16 + i * 84;
  return R(20, y, 260, 66, { fill: C.white, stroke: C.line }) + CIRC(48, y + 33, 9, { fill, stroke }) +
    BI(150, y + 26, n.replace("station ", "محطة "), n, { s: 13, c: C.ink3 }) + BI(150, y + 52, reading, reading, { s: 13, mono: true });
}).join("")}
${R(20, 268, 260, 74, { fill: C.tur100, stroke: C.tur })}
${BI(150, 294, "قراءة ← فلترة ← عتبة", "reading → filter → threshold", { s: 13 })}
${BI(150, 324, "التنبيه محتاج عتبة مش قراءة واحدة", "An alert needs a threshold, not one reading", { s: 13, c: C.ink3 })}
${BI(150, 368, "الحساس بيقيس؛ والقرار محتاج سياق", "A sensor measures; a decision needs context", { s: 13 })}
${BI(150, 400, "قراءة واحدة شاذة مش دليل على عطل", "One odd reading is not proof of a fault", { s: 13, c: C.ink3 })}
` },
  "loops": { h: 396, body: (() => `
${defs(["t"])}
${CIRC(150, 112, 72, { fill: "none", stroke: C.line, sw: 12 })}
${CIRC(150, 112, 72, { fill: "none", stroke: C.tur, sw: 12 })}
${T(150, 100, "for i in", { a: "middle", s: 13, mono: true })}
${T(150, 122, "range(1,5)", { a: "middle", s: 13, mono: true })}
${BI(150, 148, "4 دورات", "4 iterations", { s: 13, c: C.ink3 })}
${ARROW(150, 190, 150, 214, { id: "t" })}
${R(20, 218, 260, 66, { fill: C.tur100, stroke: C.tur })}
${T(34, 244, "total", { s: 13, mono: true, c: C.teal })}
${T(34, 270, "0 → 1 → 3 → 6 → 10", { s: 13, mono: true, w: 800 })}
${R(20, 300, 260, 66, { fill: C.white, stroke: C.line })}
${BI(150, 324, "شرط الخروج", "exit condition", { s: 13, c: C.ink3 })}
${BI(150, 348, "مفيش عناصر تانية → وقوف", "no more items → stop", { s: 13 })}
`
  )() },
  "math-operations": { h: 372, body: (() => `
${R(20, 14, 260, 70, { fill: C.white, stroke: C.line })}
${T(150, 44, "y = 2x + 1", { a: "middle", s: 15, mono: true, w: 800 })}
${BI(150, 68, "علاقة خطية", "a linear relation", { s: 13, c: C.ink3 })}
${R(20, 92, 260, 70, { fill: C.white, stroke: C.line })}
${T(150, 122, "x² + 1 = 0", { a: "middle", s: 15, mono: true, w: 800 })}
${BI(150, 146, "مفيش حل حقيقي", "no real solution", { s: 13, c: C.crit })}
${R(20, 170, 260, 70, { fill: C.white, stroke: C.line })}
${T(150, 200, "f'(x)", { a: "middle", s: 15, mono: true, w: 800 })}
${BI(150, 224, "معدل التغير", "rate of change", { s: 13, c: C.ink3 })}
${LINE(34, 352, 288, 352, { stroke: C.line })}${LINE(34, 352, 34, 256, { stroke: C.line })}
<path d="M40,352 C80,352 100,300 160,300 C220,300 250,330 284,330" fill="none" stroke="${C.tur}" stroke-width="3"/>
${CIRC(160, 300, 6, { fill: C.gold600, stroke: C.white, sw: 2 })}
${T(160, 282, "القمة: الميل = 0", { a: "middle", s: 13, c: C.gold600, w: 800 })}
`
  )() },
  "oop": { h: 424, body: (() => `
${defs(["t"])}
${R(20, 14, 260, 122, { fill: C.white, stroke: C.teal, sw: 2 })}
${T(34, 42, "class Student", { s: 13, mono: true, w: 800, c: C.teal })}
${LINE(20, 54, 280, 54, { stroke: C.line })}
${T(34, 80, "name", { s: 13, mono: true })}${T(34, 104, "grade", { s: 13, mono: true })}${T(34, 128, "promote()", { s: 13, mono: true, c: C.ink3 })}
${R(186, 22, 80, 22, { rx: 11, fill: C.gold, stroke: C.gold600, sw: 1 })}
${BI(226, 38, "قالب", "blueprint", { s: 13, c: C.ink })}
${ARROW(150, 138, 150, 172, { id: "t" })}
${R(20, 176, 260, 92, { fill: C.tur100, stroke: C.tur })}
${T(34, 202, "mona = Student()", { s: 13, mono: true })}
${T(34, 228, "name: Mona", { s: 13, mono: true })}
${T(34, 252, "grade: 1", { s: 13, mono: true })}
${R(20, 282, 260, 92, { fill: C.tur100, stroke: C.tur })}
${T(34, 308, "ali = Student()", { s: 13, mono: true })}
${T(34, 334, "name: Ali", { s: 13, mono: true })}
${T(34, 358, "grade: 2", { s: 13, mono: true })}
${BI(150, 400, "كل كائن ليه قيمه المستقلة", "each object has its own values", { s: 13, c: C.ink3 })}
`
  )() },
  "probability": { h: 412, body: (() => `
${BI(150, 26, "مساحة العينة · زهرين", "Sample space · two dice", { s: 13, c: C.teal })}
${Array.from({ length: 36 }).map((_, i) => {
  const r = Math.floor(i / 6), c = i % 6, sum = r + c + 2, hit = sum === 7;
  return R(26 + c * 42, 42 + r * 27, 38, 23, { rx: 6, fill: hit ? C.gold : C.white, stroke: hit ? C.gold600 : C.line, sw: hit ? 2 : 1 }) + T(45 + c * 42, 58 + r * 27, String(sum), { a: "middle", s: 13, mono: true, c: hit ? C.ink : C.ink3 });
}).join("")}
${R(20, 212, 260, 92, { fill: C.tur100, stroke: C.tur })}
${BI(150, 236, "مجموع 7 بيحصل في 6 حالات", "A sum of 7 happens in 6 outcomes", { s: 13 })}
${T(150, 264, "P(7) = 6/36 = 1/6 ≈ 0.167", { a: "middle", s: 14, mono: true, w: 800 })}
${BI(150, 290, "من 36 حالة ممكنة كلها متساوية", "out of 36 equally likely outcomes", { s: 13, c: C.ink3 })}
${R(20, 314, 260, 88, { fill: C.white, stroke: C.line })}
${BI(150, 338, "التجربة بتقرب من 1/6", "The experiment approaches 1/6", { s: 13 })}
${BI(150, 364, "كل ما عدد الرميات يزيد", "as the number of throws grows", { s: 13, c: C.ink3 })}
${R(20, 314, 260, 88, { fill: "none", stroke: C.line })}
`
  )() },
  "sampling-bias": { h: 372, body: (() => {
    const dots = [];
    for (let i = 0; i < 40; i++) {
      const col = i % 8, row = Math.floor(i / 8), framed = col < 6;
      dots.push({ x: 34 + col * 30, y: 48 + row * 26, framed, v: framed ? 4 + (i % 2) : 1 + (i % 2) });
    }
    const fr = dots.filter((d) => d.framed), mFrame = fr.reduce((s, d) => s + d.v, 0) / fr.length;
    const mAll = dots.reduce((s, d) => s + d.v, 0) / dots.length;
    return `
${R(22, 34, 196, 134, { rx: 10, fill: C.tur100, stroke: C.tur, dash: "6 5" })}
${dots.map((d) => CIRC(d.x, d.y, 7, { fill: d.framed ? C.tur : C.gold, stroke: d.framed ? C.teal : C.gold600, sw: 1.5 })).join("")}
${BI(120, 190, "إطار المعاينة", "sampling frame", { s: 13, c: C.teal })}
${BI(236, 214, "اللي مش أونلاين", "offline group", { s: 13, c: C.ink3 })}
${BI(150, 250, "العينة: " + mFrame.toFixed(1) + " من 5", "sample: " + mFrame.toFixed(1) + " / 5", { s: 13 })}
${R(30, 258, 240, 28, { rx: 8, fill: C.white, stroke: C.line })}
${R(30, 258, 240 * (mFrame / 5), 28, { rx: 8, fill: C.tur, stroke: C.tur })}
${BI(150, 316, "الكل: " + mAll.toFixed(1) + " من 5", "everyone: " + mAll.toFixed(1) + " / 5", { s: 13 })}
${R(30, 324, 240, 28, { rx: 8, fill: C.white, stroke: C.line })}
${R(30, 324, 240 * (mAll / 5), 28, { rx: 8, fill: C.gold, stroke: C.gold600 })}
`;
  })() },
  "scatter-fit": { h: 292, body: (() => {
    const xs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const ys = [2, 3, 3, 5, 6, 6, 8, 8, 9, 11];
    const n = xs.length;
    const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
    const sxy = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0);
    const sxx = xs.reduce((s, x) => s + (x - mx) * (x - mx), 0);
    const syy = ys.reduce((s, y) => s + (y - my) * (y - my), 0);
    const b1 = sxy / sxx, b0 = my - b1 * mx, r2 = (sxy * sxy) / (sxx * syy);
    const X = (x) => 40 + (x - 1) * 25, Y = (y) => 226 - y * 15;
    return `
${LINE(40, 226, 282, 226, { stroke: C.line, sw: 1.4 })}${LINE(40, 226, 40, 60, { stroke: C.line, sw: 1.4 })}
${xs.map((x, i) => CIRC(X(x), Y(ys[i]), 5, { fill: C.tur100, stroke: C.tur, sw: 2 })).join("")}
${LINE(X(1), Y(b0 + b1 * 1), X(10), Y(b0 + b1 * 10), { stroke: C.gold600, sw: 2.5 })}
${T(52, 40, "y = " + b1.toFixed(2) + "x + " + b0.toFixed(2), { s: 13, mono: true, w: 800, c: C.gold600 })}
${T(52, 62, "r² = " + r2.toFixed(2), { s: 13, mono: true, w: 800 })}
`;
  })() },
  "server-infrastructure": { h: 442, body: (() => `
${defs(["t", "r"])}
${R(60, 14, 180, 50, { fill: C.cream, stroke: C.gold600 })}
${BI(150, 45, "مستخدمين", "users", { s: 13 })}
${ARROW(150, 64, 150, 84, { id: "t" })}
${R(60, 88, 180, 50, { fill: C.white, stroke: C.tur })}
${BI(150, 119, "موزّع", "balancer", { s: 13 })}
${LINE(150, 138, 150, 158, { stroke: C.tur, sw: 2 })}
${LINE(58, 158, 242, 158, { stroke: C.tur, sw: 2 })}
${ARROW(58, 158, 58, 176, { id: "t" })}${ARROW(150, 158, 150, 176, { id: "t" })}${ARROW(242, 158, 242, 176, { id: "t" })}
${[0, 1, 2].map((i) => R(16 + i * 92, 178, 84, 54, { fill: C.tur100, stroke: C.tur }) + BI(58 + i * 92, 210, "سيرفر " + (i + 1), "server " + (i + 1), { s: 13 })).join("")}
${LINE(58, 232, 58, 258, { stroke: C.tur, sw: 2 })}${LINE(150, 232, 150, 258, { stroke: C.tur, sw: 2 })}${LINE(242, 232, 242, 258, { stroke: C.tur, sw: 2 })}
${LINE(58, 258, 242, 258, { stroke: C.tur, sw: 2 })}
${ARROW(150, 258, 150, 280, { id: "t" })}
${R(60, 284, 180, 50, { fill: C.white, stroke: C.line })}
${BI(150, 315, "قاعدة بيانات", "database", { s: 13 })}
<path d="M150,336 V358" fill="none" stroke="${C.crit}" stroke-width="1.6" stroke-dasharray="5 4" marker-end="url(#a-r)"/>
${R(60, 362, 180, 70, { fill: C.white, stroke: C.crit, dash: "6 4" })}
${BI(150, 388, "نسخة احتياطية", "backup", { s: 13, c: C.crit })}
${BI(150, 412, "برّه الخدمة", "off the service", { s: 13, c: C.ink3 })}
`
  )() },
  "sql-query": { h: 392, body: (() => {
    const step = (y, n) =>
      `<circle cx="34" cy="${y - 4}" r="10" fill="${C.tur100}" stroke="${C.tur}" stroke-width="1.2"/>` +
      `<text x="34" y="${y}" font-size="13" font-weight="700" fill="${C.teal}" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,monospace">${n}</text>`;
    const lines = [["FROM enrolments", 1], ["WHERE term = 'T1'", 2], ["GROUP BY name", 3], ["HAVING COUNT(*) > 1", 4], ["SELECT name, COUNT(*)", 5], ["ORDER BY 2 DESC", 6], ["LIMIT 10", 7]];
    const code = (y, t) => `<text x="50" y="${y}" font-size="13" font-weight="700" fill="${C.ink}" direction="ltr" font-family="ui-monospace,SFMono-Regular,Menlo,monospace">${esc(t)}</text>`;
    return `
${R(16, 12, 268, 180, { fill: C.white, stroke: C.line })}
${lines.map(([t, n], i) => step(36 + i * 23, n) + code(36 + i * 23, t)).join("")}
${R(16, 202, 268, 54, { fill: C.white, stroke: C.line })}
${T(30, 224, "WHERE", { s: 13, mono: true, w: 800, c: C.teal })}
${BI(150, 246, "بيفلتر الصفوف قبل التجميع", "filters rows before grouping", { s: 13, c: C.ink3 })}
${R(16, 264, 268, 54, { fill: C.white, stroke: C.line })}
${T(30, 286, "HAVING", { s: 13, mono: true, w: 800, c: C.teal })}
${BI(150, 308, "بيفلتر المجموعات بعده", "filters the groups after it", { s: 13, c: C.ink3 })}
${R(16, 326, 268, 54, { fill: C.white, stroke: C.line })}
${T(30, 348, "ORDER BY · LIMIT", { s: 13, mono: true, w: 800, c: C.teal })}
${BI(150, 370, "ترتيب النتيجة، وبعدها قطع", "sorts the result, then cuts it", { s: 13, c: C.ink3 })}
`;
  })() },
  "variables-memory": { h: 204, body: (() => `
${defs(["t"])}
${BI(100, 26, "أسماء", "names", { s: 13, c: C.ink3 })}
${BI(200, 26, "كائنات", "objects", { s: 13, c: C.ink3 })}
${R(30, 36, 110, 50, { fill: C.white, stroke: C.tur, sw: 2 })}${T(85, 68, "x", { a: "middle", s: 18, mono: true, w: 800 })}
${R(30, 102, 110, 50, { fill: C.white, stroke: C.tur, sw: 2 })}${T(85, 134, "y", { a: "middle", s: 18, mono: true, w: 800 })}
${R(160, 36, 110, 50, { fill: C.gold, stroke: C.gold600, sw: 2 })}${T(215, 69, "6", { a: "middle", s: 18, mono: true, w: 900 })}
${R(160, 102, 110, 50, { fill: C.tur100, stroke: C.tur, sw: 2 })}${T(215, 135, "5", { a: "middle", s: 18, mono: true, w: 900 })}
${ARROW(144, 61, 156, 61, { id: "t" })}
${ARROW(144, 127, 156, 127, { id: "t" })}
${BI(150, 186, "الاسم بيتحرك للكائن الجديد", "the name moves to the new object", { s: 13, c: C.ink3 })}
`
  )() },
};

/* ---------------- write files + manifest ---------------- */
const manifest = [];
for (const f of figures) {
  const attrEsc = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const noteJson = attrEsc(JSON.stringify((f.notes || []).map((n) => ({ ar: n.ar, en: n.en }))));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f.w} ${f.h}" role="img" aria-label="${esc(f.titleEn)}" class="diagram diagram--${f.id}" data-concept="${f.id}" data-notes="${noteJson}">
<title>${esc(f.title)} · ${esc(f.titleEn)}</title>
${f.body.trim()}
</svg>
`;
  writeFileSync(join(OUT, f.id + ".svg"), svg, "utf8");
  const mob = MOBILE[f.id];
  if (mob) {
    const msvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 ${mob.h}" role="img" aria-label="${esc(f.titleEn)}" class="diagram diagram--${f.id}" data-concept="${f.id}" data-notes="${noteJson}">
<title>${esc(f.title)} · ${esc(f.titleEn)}</title>
${mob.body.trim()}
</svg>
`;
    writeFileSync(join(OUT, f.id + ".mobile.svg"), msvg, "utf8");
  }
  manifest.push({ id: f.id, file: "assets/diagrams/" + f.id + ".svg", titleAr: f.title, titleEn: f.titleEn, domain: f.domain, viewBox: `0 0 ${f.w} ${f.h}`, notes: (f.notes || []).map((n) => ({ ar: n.ar, en: n.en })) });
}
writeFileSync(join(OUT, "manifest.json"), JSON.stringify({ version: 1, count: manifest.length, diagrams: manifest }, null, 2) + "\n", "utf8");
console.log("wrote", manifest.length, "diagrams");
