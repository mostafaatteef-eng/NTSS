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
const fig = (id, title, titleEn, domain, body, w = 640, h = 400, vx = 0, vy = 0) => { figures.push({ id, title, titleEn, domain, w, h, vx, vy, body, notes: pendingNote || [] }); pendingNote = null; };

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
<g class="flow-rtl">
${["جمع", "تنظيف", "تحويل", "تخزين", "تحليل"].map((s, i) => box(504 - i * 120, 150, 104, 64, s, ["Collect", "Clean", "Transform", "Store", "Analyse"][i], { fill: i === 4 ? C.cream : C.white })).join("")}
${[0, 1, 2, 3].map((i) => ARROW(504 - i * 120, 182, 488 - i * 120, 182, { id: "t" })).join("")}
</g>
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
/* The canvas is cropped to the row of panels: three shapes, one baseline.
 * Written out in full so the generator reproduces the file byte for byte. */
fig("distributions", "التوزيعات", "Distributions", "statistics", `
<line x1="24" y1="236" x2="616" y2="236" stroke="#DDE7E3" stroke-width="1.5"/>
<path d="M446.0,236.0 C466.0,236.0 466.0,120.0 526.0,120.0 C586.0,120.0 586.0,236.0 606.0,236.0" fill="none" stroke="#1CA29A" stroke-width="3"/>
<path d="M446,236 L606,236" stroke="#1CA29A" stroke-width="3" opacity=".25"/>
<rect x="240" y="120" width="160" height="116" fill="none" stroke="#2F5F9E" stroke-width="3" opacity=".85"/>
<path d="M34,236 C44,236 48,120 64,120 C100,120 108,205 140,224 C162,234 176,236 194,236" fill="none" stroke="#7A4B8E" stroke-width="3"/>
<path d="M34,236 L194,236" stroke="#7A4B8E" stroke-width="3" opacity=".25"/>
<text data-lang="ar" direction="rtl" x="526" y="104" font-size="11" font-weight="700" fill="#1CA29A" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">طبيعي (Normal)</text><text data-lang="en" direction="ltr" x="526" y="104" font-size="11" font-weight="700" fill="#1CA29A" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">Normal</text>
<text data-lang="ar" direction="rtl" x="320" y="104" font-size="11" font-weight="700" fill="#2F5F9E" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">منتظم (Uniform)</text><text data-lang="en" direction="ltr" x="320" y="104" font-size="11" font-weight="700" fill="#2F5F9E" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">Uniform</text>
<text data-lang="ar" direction="rtl" x="114" y="104" font-size="11" font-weight="700" fill="#7A4B8E" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">ملتوي (Skewed)</text><text data-lang="en" direction="ltr" x="114" y="104" font-size="11" font-weight="700" fill="#7A4B8E" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">Skewed</text>
<text data-lang="ar" direction="rtl" x="320" y="284" font-size="12" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">الشكل هو اللي بيحدد أي إحصاء مناسب</text><text data-lang="en" direction="ltr" x="320" y="284" font-size="12" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">The shape decides which statistic is appropriate</text>
${NOTE("المتوسط والانحراف المعياري بيوصفوا المركز والانتشار، مش شكل التوزيع نفسه.", "Mean and SD describe the centre and the spread, not the shape itself.")}
${NOTE("التوزيع الطبيعي متماثل، والملتوي ليه ذيل طويل ناحية واحدة.", "A normal curve is symmetric, while a skewed one has a long tail on one side.")}
`, 640, 216, 0, 82);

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
${BI(435, 190, "الأوزان", "weights", { a: "middle", s: 10, c: C.ink3 })}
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
<g class="flow-rtl">
${LINE(40, 60, 600, 60, { stroke: C.line, sw: 2 })}
${["النسخة الكاملة", "تغييرات يومية", "نقطة الاسترجاع", "الحادثة", "الاسترجاع"].map((s, i) => {
  const x = 570 - i * 120;
  const en = ["full backup", "daily changes", "restore point", "incident", "recovery"][i];
  const col = i === 3 ? C.crit : i === 4 ? C.pos : C.tur;
  return CIRC(x, 60, 11, { fill: C.white, stroke: col, sw: 3 }) + BI(x, 100, s, en, { s: 10, c: col });
}).join("")}
<path d="M90,112 L90,118 L210,118 L210,112" fill="none" stroke="${C.ink3}" stroke-width="1.4"/>
${BI(150, 138, "RTO", "RTO", { s: 12 })}
${BI(150, 156, "كام وقت نستحمل نوقف", "how long we can stay down", { s: 10.5, c: C.ink3 })}
<path d="M210,172 L210,178 L330,178 L330,172" fill="none" stroke="${C.ink3}" stroke-width="1.4"/>
${BI(270, 198, "RPO", "RPO", { s: 12, c: C.teal })}
${BI(270, 216, "كام بيانات ممكن نخسرها", "how much data may be lost", { s: 10.5, c: C.ink3 })}
</g>
${NOTE("النسخة اللي متجرّبتش استرجاع مش نسخة.", "A backup that was never restored is not a backup.")}
`, 640, 240);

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
${BI(96, 52, "الدور", "role", { s: 11, c: C.ink3, w: 800 })}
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
<polyline points="${curve.join(" ")}" fill="none" stroke="${C.tur}" stroke-width="2.5"/>
${LINE(X(-zCrit), 212, X(-zCrit), Y(pdf(zCrit)), { stroke: C.crit, sw: 1.2, dash: "4 4" })}
${LINE(X(zCrit), 212, X(zCrit), Y(pdf(zCrit)), { stroke: C.crit, sw: 1.2, dash: "4 4" })}
${T(X(-zCrit) - 4, 252, "−1.96", { a: "end", s: 12, mono: true, c: C.crit })}
${T(X(zCrit) + 4, 252, "+1.96", { s: 12, mono: true, c: C.crit })}
${LINE(X(zObs), 212, X(zObs), Y(pdf(zObs)), { stroke: C.ink, sw: 1.6 })}
${CIRC(X(zObs), Y(pdf(zObs)), 5, { fill: C.ink, stroke: C.white, sw: 2 })}
${T(X(zObs) + 10, Y(pdf(zObs)) - 24, "z = " + zObs.toFixed(2), { s: 12, mono: true, w: 800 })}
${BI(X(-2.6), 196, "α/2", "α/2", { s: 11.5, c: C.crit })}
${BI(X(2.6), 196, "α/2", "α/2", { s: 11.5, c: C.crit })}
${T(320, 276, "α = " + alpha.toFixed(2) + "  ·  α/2 = " + (alpha / 2).toFixed(3) + "  ·  p = " + p.toFixed(4), { a: "middle", s: 13, mono: true, w: 800, c: C.teal })}
${BI(320, 300, "α مجموع الذيلين، وكل ذيل بياخد نصه", "α covers both tails, and each tail takes half", { s: 11.5, c: C.ink3 })}
${NOTE("p أصغر من α يعني النتيجة بعيدة عن الفرض الصفري.", "A p below alpha means the result sits far from the null.")}
`, 640, 322);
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
/* ---------------- 30. annotation types ---------------- */
fig("annotation-types", "أنواع الوسم", "Kinds of label", "ai", `
${BI(110, 44, "تصنيف", "classification", { s: 13, w: 800 })}
${BI(110, 66, "الفئة بس", "class only", { s: 12, c: C.ink3 })}
${R(30, 84, 150, 60, { fill: C.white, stroke: C.line })}
${R(58, 100, 28, 28, { rx: 6, fill: C.tur100, stroke: C.tur })}
${R(96, 110, 24, 24, { rx: 6, fill: C.gold, stroke: C.gold600 })}
${ARROW(186, 114, 212, 114, { id: "t" })}
${R(218, 98, 120, 32, { rx: 16, fill: C.gold, stroke: C.gold600 })}
${T(278, 119, "defective", { a: "middle", s: 12, mono: true, w: 800 })}
${BI(110, 176, "مربع تحديد", "bounding box", { s: 13, w: 800 })}
${BI(110, 198, "الفئة + الموقع", "class + position", { s: 12, c: C.ink3 })}
${R(30, 216, 150, 60, { fill: C.white, stroke: C.line })}
${R(58, 226, 62, 40, { fill: "none", stroke: C.tur, sw: 2 })}
${ARROW(186, 246, 212, 246, { id: "t" })}
${R(218, 230, 120, 32, { rx: 16, fill: C.gold, stroke: C.gold600 })}
${T(278, 251, "damaged", { a: "middle", s: 12, mono: true, w: 800 })}
${BI(110, 308, "كيانات نصية", "text entities", { s: 13, w: 800 })}
${BI(110, 330, "الفئة جوه الجملة", "class inside the sentence", { s: 12, c: C.ink3 })}
${T(30, 366, "Sara", { s: 13, mono: true, w: 800, c: C.teal })}
${T(70, 366, "moved to", { s: 13, mono: true })}
${T(140, 366, "Cairo", { s: 13, mono: true, w: 800, c: C.teal })}
${R(30, 372, 30, 2.5, { fill: C.teal, stroke: C.teal })}
${R(140, 372, 40, 2.5, { fill: C.teal, stroke: C.teal })}
${R(30, 384, 74, 24, { rx: 12, fill: C.tur100, stroke: C.tur })}
${T(67, 400, "PERSON", { a: "middle", s: 12, mono: true, w: 800 })}
${R(112, 384, 54, 24, { rx: 12, fill: C.tur100, stroke: C.tur })}
${T(139, 400, "GPE", { a: "middle", s: 12, mono: true, w: 800 })}
${NOTE("التصنيف بيدي فئة للعنصر كله، والمربع بيضيف مكانه، والكيانات بتعلّم أجزاء جوه الجملة.", "A class labels the whole item, a box adds where it is, and entity tags mark parts inside a sentence.")}
`, 640, 420);

/* ---------------- 31. the annotation tool ---------------- */
fig("annotation-tool", "أداة التوسيم", "Inside an annotation tool", "ai", defs(["t"]) + `
${BI(109, 40, "رسم الحدود", "draw the boundary", { s: 13, w: 800 })}
${R(24, 56, 170, 120, { fill: C.white, stroke: C.line })}
${R(52, 76, 114, 80, { fill: "none", stroke: C.tur, sw: 2.4 })}
${R(78, 92, 62, 48, { rx: 10, fill: C.tur100, stroke: C.tur, sw: 1.4 })}
${CIRC(58, 82, 5, { fill: C.white, stroke: C.tur, sw: 2 })}${CIRC(160, 82, 5, { fill: C.white, stroke: C.tur, sw: 2 })}
${CIRC(58, 150, 5, { fill: C.white, stroke: C.tur, sw: 2 })}${CIRC(160, 150, 5, { fill: C.white, stroke: C.tur, sw: 2 })}
${BI(109, 200, "المربع بيلف العنصر بالظبط", "the box hugs the item", { s: 12, c: C.ink3 })}
${BI(300, 40, "الفئة من القايمة", "class from the list", { s: 13, w: 800 })}
${["damaged", "intact", "unknown"].map((c, i) => R(210, 56 + i * 40, 180, 32, { rx: 8, fill: i === 0 ? C.gold : C.white, stroke: i === 0 ? C.gold600 : C.line }) + T(230, 77 + i * 40, c, { s: 12, mono: true, w: i === 0 ? 800 : 400 })).join("")}
${BI(300, 200, "الاختيار من القايمة بيمنع اختلاف التهجئة", "picking from the list prevents spelling drift", { s: 12, c: C.ink3 })}
${BI(512, 40, "التصدير", "the export", { s: 13, w: 800 })}
${R(400, 56, 224, 120, { rx: 8, fill: C.ink, stroke: C.ink })}
${T(410, 80, "{", { s: 11.5, mono: true, c: C.white })}
${T(410, 100, '  "image": "p-014.jpg",', { s: 11.5, mono: true, c: C.white })}
${T(410, 120, '  "class": "damaged",', { s: 11.5, mono: true, c: C.white })}
${T(410, 140, '  "bbox": [58, 76, 120, 80]', { s: 11.5, mono: true, c: C.white })}
${T(410, 160, "}", { s: 11.5, mono: true, c: C.white })}
${BI(512, 200, "صيغة التدريب", "the training format", { s: 12, c: C.ink3 })}
${NOTE("المربع الواسع بيدخّل الخلفية جوه العنصر، والفئة المكتوبة بإيد بتقسّم الفئة الواحدة لاتنين.", "A loose box teaches background as part of the item, and a hand-typed class splits one class into two.")}
`, 640, 230);

/* ---------------- 32. agreement between annotators ---------------- */
fig("annotation-agreement", "اتفاق المراجعين", "Agreement between annotators", "ai", (() => {
  const A = [58, 76, 150, 110], B = [66, 80, 150, 110];
  const ix = Math.max(0, Math.min(A[0] + A[2], B[0] + B[2]) - Math.max(A[0], B[0]));
  const iy = Math.max(0, Math.min(A[1] + A[3], B[1] + B[3]) - Math.max(A[1], B[1]));
  const inter = ix * iy, union = A[2] * A[3] + B[2] * B[3] - inter, iou = inter / union;
  return `
${R(30, 50, 220, 150, { fill: C.white, stroke: C.line })}
${R(A[0], A[1], A[2], A[3], { fill: "none", stroke: C.tur, sw: 2.4 })}
${R(B[0], B[1], B[2], B[3], { fill: "none", stroke: C.gold600, sw: 2.4, dash: "6 4" })}
${R(280, 50, 150, 40, { rx: 8, fill: C.tur100, stroke: C.tur })}
${LINE(292, 70, 310, 70, { stroke: C.tur, sw: 2.6, cap: "round" })}
${BI(364, 75, "المراجع أ", "annotator A", { s: 12 })}
${R(280, 100, 150, 40, { rx: 8, fill: C.cream, stroke: C.gold600 })}
${LINE(292, 120, 310, 120, { stroke: C.gold600, sw: 2.6, dash: "6 4", cap: "round" })}
${BI(364, 125, "المراجع ب", "annotator B", { s: 12 })}
${BI(355, 176, "IoU = " + iou.toFixed(2), "IoU = " + iou.toFixed(2), { s: 15, w: 800, c: C.teal })}
${BI(355, 200, "الحد الأدنى", "the floor", { s: 12, c: C.ink3 })}
${T(355, 222, "IoU ≥ 0.80", { a: "middle", s: 13, mono: true, w: 800, c: C.pos })}
${BI(355, 246, "أقل من كده يتراجع", "below that, recheck", { s: 12, c: C.ink3 })}
${NOTE("نفس القواعد المكتوبة لكل المراجعين هي اللي بتخلي الأرقام دي معنى.", "The same written guidelines for every annotator are what make these numbers mean something.")}
`;
})(), 640, 272);

/* ---------------- 3:1:4 transformation ---------------- */
fig("annotation-transform", "تحويل البيانات واتساق الوسوم", "Transformation and label consistency", "ai", (() => {
  const B = [120, 80, 160, 120], S = 0.5;
  const kx = 190 / 640, ky = 150 / 480;
  return defs(["t"]) + `
${T(135, 44, "640 × 480", { a: "middle", s: 12, mono: true, c: C.ink3 })}
${R(40, 56, 190, 150, { fill: C.white })}
${CIRC(40 + (B[0] + B[2] / 2) * kx, 56 + (B[1] + B[3] / 2) * ky, 15, { fill: C.tur100, stroke: C.tur, sw: 1.4 })}
${R(40 + B[0] * kx, 56 + B[1] * ky, B[2] * kx, B[3] * ky, { fill: "none", stroke: C.tur, sw: 2.2 })}
${T(135, 232, "bbox [120, 80, 160, 120]", { a: "middle", s: 12, mono: true, c: C.ink })}
${T(377, 44, "320 × 240", { a: "middle", s: 12, mono: true, c: C.ink3 })}
${R(330, 56, 95, 75, { fill: C.white })}
${CIRC(330 + (B[0] + B[2] / 2) * S * 0.297, 56 + (B[1] + B[3] / 2) * S * 0.3125, 7.5, { fill: C.tur100, stroke: C.tur, sw: 1.4 })}
${R(330 + B[0] * S * 0.297, 56 + B[1] * S * 0.3125, B[2] * S * 0.297, B[3] * S * 0.3125, { fill: "none", stroke: C.tur, sw: 2.2 })}
${T(377, 157, "bbox [60, 40, 80, 60]", { a: "middle", s: 12, mono: true, c: C.ink })}
${ARROW(242, 130, 322, 130, { id: "t" })}
${T(282, 118, "× 0.5", { a: "middle", s: 12, mono: true, w: 800, c: C.tur })}
${R(330, 186, 270, 46, { rx: 10, fill: C.tur100, stroke: C.tur })}
${BI(465, 214, "داخل الحدود", "inside bounds", { s: 13, c: C.teal })}
${NOTE("غيّر الحجم أو الصيغة واضرب كل إحداثي في نفس النسبة، وبعدها اتأكد إن المربع لسه جوّه الصورة.", "Resize or reformat, multiply every coordinate by the same ratio, then check the box still sits inside the image.")}
`;
})(), 640, 262);

/* ---------------- 3:1:5 annotation projects ---------------- */
fig("annotation-project", "مشروعات توسيم البيانات", "Annotation projects", "ai", defs(["t"]) + `
<g class="flow-rtl">
${box(486, 96, 130, 64, "تحديد", "Define", { fill: C.white })}
${box(334, 96, 130, 64, "توسيم", "Annotate", { fill: C.white })}
${box(182, 96, 130, 64, "مراجعة", "QA", { fill: C.tur100 })}
${box(30, 96, 130, 64, "تسليم", "Deliver", { fill: C.cream })}
${ARROW(486, 128, 466, 128, { id: "t" })}${ARROW(334, 128, 314, 128, { id: "t" })}${ARROW(182, 128, 162, 128, { id: "t" })}
</g>
${BI(320, 200, "1,200 صورة", "1,200 images", { s: 12, c: C.ink })}
${BI(320, 222, "عينة المراجعة: 10% من 1,200 = 120 صورة", "QA sample: 10% of 1,200 = 120 images", { s: 12, c: C.ink3 })}
${NOTE("ابدأ بمشروع تجريبي صغير، احسم الحالات الملتبسة، وبعدها وسّع.", "Run a small pilot first, settle the ambiguous cases, then scale up.")}
`, 640, 248);

/* ---------------- 3:2:0 metrics ---------------- */
fig("ai-metrics", "مؤشرات أنظمة الذكاء الاصطناعي", "AI system metrics", "ai", `
${R(24, 60, 180, 108, { fill: C.white })}
${BI(114, 92, "زمن الاستجابة", "latency", { s: 12, c: C.ink3 })}
${T(114, 132, "p95 = 320 ms", { a: "middle", s: 14, mono: true, w: 800, c: C.teal })}
${R(234, 60, 180, 108, { fill: C.white })}
${BI(324, 92, "معدل الأخطاء", "error rate", { s: 12, c: C.ink3 })}
${T(324, 132, "1.8%", { a: "middle", s: 14, mono: true, w: 800, c: C.teal })}
${R(444, 60, 180, 108, { fill: C.white })}
${BI(534, 92, "الموارد", "resources", { s: 12, c: C.ink3 })}
${T(534, 132, "CPU 62%", { a: "middle", s: 14, mono: true, w: 800, c: C.teal })}
${R(210, 196, 220, 44, { rx: 10, fill: C.tur100, stroke: C.tur })}
${BI(320, 224, "تحت الحد", "under the limit", { s: 13, c: C.teal })}
${T(320, 262, "320 ≤ 500 ms", { a: "middle", s: 12, mono: true, c: C.pos })}
${NOTE("دقة النموذج لوحدها مش وصف لصحة النظام: راقب الزمن والأخطاء والموارد كمان.", "Model accuracy alone does not describe system health: watch latency, errors and resources too.")}
`, 640, 288);

/* ---------------- 3:2:1 monitoring tools ---------------- */
fig("ai-monitoring-tools", "أدوات مراقبة الأداء", "Performance monitoring tools", "ai", `
<g class="flow-rtl">
${R(20, 60, 190, 140, { fill: C.white })}
${BI(115, 90, "السجلات", "logs", { s: 13 })}
${T(115, 128, "12:04 ERROR", { a: "middle", s: 12, mono: true, c: C.crit })}
${T(115, 152, "timeout", { a: "middle", s: 12, mono: true, c: C.ink3 })}
${R(225, 60, 190, 140, { fill: C.white })}
${BI(320, 90, "التتبعات", "traces", { s: 13 })}
${T(320, 128, "checkout", { a: "middle", s: 12, mono: true, c: C.ink })}
${T(320, 152, "820 ms", { a: "middle", s: 12, mono: true, c: C.ink3 })}
${R(430, 60, 190, 140, { fill: C.tur100 })}
${BI(525, 90, "المقاييس", "metrics", { s: 13 })}
${T(525, 128, "p95", { a: "middle", s: 12, mono: true, c: C.ink })}
${T(525, 152, "320 ms", { a: "middle", s: 12, mono: true, c: C.teal })}
</g>
${BI(320, 240, "المقياس يكشف، التتبع يحدد المسار، السجل يفسر", "metrics detect, traces locate, logs explain", { s: 12, c: C.ink })}
${NOTE("الإنذار دليل على عَرَض، مش بالضرورة على السبب.", "An alert is evidence of a symptom, not necessarily of the cause.")}
`, 640, 262);

/* ---------------- 3:2:2 user activity ---------------- */
fig("user-activity", "نشاط المستخدم وصحة قواعد البيانات", "User activity and database health", "ai", (() => {
  const hrs = ["0", "3", "6", "9", "12", "15", "18", "21"];
  const req = [120, 90, 80, 140, 420, 900, 1500, 2400];
  const max = 2400, base = 220, top = 60;
  const bars = hrs.map((h, i) => {
    const x = 70 + i * 67, w = 46, hh = (req[i] / max) * (base - top);
    const peak = req[i] === max;
    return R(x, base - hh, w, hh, { rx: 6, fill: peak ? C.gold : C.tur100, stroke: peak ? C.gold600 : C.tur, sw: 1.6 }) +
      T(x + w / 2, base - hh - 7, req[i].toLocaleString("en-US"), { a: "middle", s: 11.5, mono: true, c: peak ? C.ink : C.ink3 }) +
      T(x + w / 2, base + 18, h, { a: "middle", s: 12, mono: true, c: C.ink3 });
  }).join("");
  return `
${LINE(60, base, 610, base, { stroke: C.line, sw: 1.4 })}
${LINE(60, top, 60, base, { stroke: C.line, sw: 1.4 })}
${bars}
${BI(320, 276, "الذروة 21:00", "peak at 21:00", { s: 12, c: C.ink })}
${BI(320, 304, "زمن الاستجابة وقت الذروة 480 ms", "latency at peak 480 ms", { s: 12, c: C.ink3 })}
${BI(320, 326, "مقابل 260 ms في الهدوء", "vs 260 ms off-peak", { s: 12, c: C.ink3 })}
${NOTE("الطلبات بترتفع مع الساعة، لكن الارتفاع المتزامن مش دليل على السببية.", "Requests rise with the hour, but a rise happening at the same time is not proof of cause.")}
`;
})(), 640, 340);

/* ---------------- 3:2:3 backup restore ---------------- */
fig("backup-restore", "النسخ الاحتياطي والاستعادة", "Backup, restore and verify", "data", defs(["t"]) + `
<g class="flow-rtl">
${box(446, 84, 170, 70, "نسخة 02:00", "backup 02:00", { fill: C.white })}
${box(238, 84, 170, 70, "استعادة تجريبية", "restore in staging", { fill: C.tur100 })}
${box(24, 84, 170, 70, "تحقق", "verify", { fill: C.cream })}
${ARROW(444, 119, 412, 119, { id: "t" })}${ARROW(236, 119, 204, 119, { id: "t" })}
${T(531, 186, "48,120 rows", { a: "middle", s: 12, mono: true, c: C.ink3 })}
${T(323, 186, "18 min", { a: "middle", s: 12, mono: true, c: C.ink3 })}
${T(109, 186, "48,120 = 48,120", { a: "middle", s: 12, mono: true, c: C.pos })}
</g>
${BI(320, 236, "النسخة الموجودة مش دليل إنها بترجع", "a backup existing is not proof it restores", { s: 12, c: C.ink })}
${NOTE("اختبر الاستعادة في بيئة منفصلة، وقيس زمن الاستعلام قبل التحسين وبعده.", "Test restoration in a separate environment, and measure query time before and after tuning.")}
`, 640, 262);

/* ---------------- 3:2:4 update testing ---------------- */
fig("update-testing", "تحديث الأنظمة والاختبار", "System updates and testing", "data", defs(["t"]) + `
<g class="flow-rtl">
${box(486, 92, 130, 64, "إصدار v2.4", "version v2.4", { fill: C.white })}
${box(334, 92, 130, 64, "اختبار انحدار", "regression test", { fill: C.white })}
${box(182, 92, 130, 64, "نشر تدريجي", "canary deploy", { fill: C.tur100 })}
${box(30, 92, 130, 64, "خطة رجوع", "rollback", { fill: C.cream })}
${ARROW(484, 124, 466, 124, { id: "t" })}${ARROW(332, 124, 314, 124, { id: "t" })}${ARROW(180, 124, 162, 124, { id: "t" })}
${T(551, 186, "staging", { a: "middle", s: 12, mono: true, c: C.ink3 })}
${T(399, 186, "42/42 pass", { a: "middle", s: 12, mono: true, c: C.pos })}
${T(247, 186, "10%", { a: "middle", s: 12, mono: true, c: C.ink3 })}
${T(95, 186, "v2.3", { a: "middle", s: 12, mono: true, c: C.ink3 })}
</g>
${BI(320, 232, "فشل أي اختبار = وقف النشر", "any failing test stops the deploy", { s: 12, c: C.ink })}
${NOTE("الرجوع الآمن بيتوقف على توافق قاعدة البيانات مع الإصدار القديم، مش على الكود بس.", "A safe rollback depends on the database staying compatible with the old version, not on the code alone.")}
`, 640, 258);

/* ---------------- 3:2:5 feedback loop ---------------- */
fig("feedback-loop", "ملاحظات المستخدمين", "User feedback", "ai", (() => {
  const rows = [["تعطل", "crash", 96], ["بطء", "slow", 60], ["تصميم", "design", 84]];
  const total = 240, maxW = 330;
  const bars = rows.map(([ar, en, v], i) => {
    const y = 74 + i * 62, w = (v / total) * maxW;
    return R(130, y, maxW, 34, { rx: 8, fill: C.white, stroke: C.line }) +
      R(130, y, w, 34, { rx: 8, fill: i === 0 ? C.gold : C.tur100, stroke: i === 0 ? C.gold600 : C.tur, sw: 1.5 }) +
      BI(78, y + 23, ar, en, { s: 13 }) +
      T(130 + w + 10, y + 23, String(v), { s: 12, mono: true, w: 800, c: C.ink });
  }).join("");
  return `
${bars}
${BI(320, 262, "المجموع 240 ملاحظة", "240 notes in total", { s: 12, c: C.ink3 })}
${NOTE("صنّف بحسب الأثر والتكرار والجهد: التعطل المتكرر قبل أي تغيير تجميلي.", "Classify by impact, frequency and effort: a repeated crash comes before a cosmetic change.")}
`;
})(), 640, 288);

/* ---------------- 41. rotation is not a resize ----------------
 * A rotation keeps every side the same length, but the axis-aligned box that has
 * to contain the tilted rectangle grows: (W|cos|+H|sin|)(W|sin|+H|cos|) / (W*H).
 * For a 4:3 box that is 2.04 at 45 degrees and 1.00 again at 90, and the curve is
 * sampled every 5 degrees from the formula rather than drawn by eye. */
{
  const BW = 160, BH = 120, A0 = BW * BH;
  const ratio = (deg) => {
    const t = (deg * Math.PI) / 180;
    const c = Math.abs(Math.cos(t)), sn = Math.abs(Math.sin(t));
    return ((BW * c + BH * sn) * (BW * sn + BH * c)) / A0;
  };
  /* The plot keeps a clear band above the peaks and a clear band under the 1.00
   * rule, so every callout and every label lands in empty space instead of on the
   * curve: peaks carry their box on the point, troughs hang theirs on a leader. */
  const PX0 = 78, PX1 = 508, PY0 = 34, PY1 = 246, RT = 2.32, RB = 0.8;
  const X = (d) => PX0 + (d / 360) * (PX1 - PX0);
  const Y = (r) => PY0 + ((RT - r) / (RT - RB)) * (PY1 - PY0);
  const curve = [];
  for (let d = 0; d <= 360; d += 5) curve.push(X(d).toFixed(1) + "," + Y(ratio(d)).toFixed(1));
  const peak = ratio(45);
  /* the 4:3 rectangle turned by d at 1/8 scale, with the box that has to contain it */
  const mini = (d, cx, cy, box) => {
    const t = (d * Math.PI) / 180;
    const bw = box * Math.abs(Math.cos(t)) + box * 0.75 * Math.abs(Math.sin(t));
    const bh = box * Math.abs(Math.sin(t)) + box * 0.75 * Math.abs(Math.cos(t));
    return `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(cy - bh / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="none" stroke="${C.gold600}" stroke-width="1" stroke-dasharray="3 2"/>` +
      `<rect x="${(cx - box / 2).toFixed(1)}" y="${(cy - box * 0.375).toFixed(1)}" width="${box}" height="${(box * 0.75).toFixed(1)}" fill="${C.white}" stroke="${C.teal}" stroke-width="1.2" transform="rotate(${-d} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`;
  };
  const onPeak = (d) => mini(d, X(d), Y(peak), 20) + T(X(d).toFixed(1), 58, "θ=" + d, { a: "middle", s: 11, mono: true, c: C.ink3 });
  const onTrough = (d) => LINE(X(d).toFixed(1), Y(1).toFixed(1), X(d).toFixed(1), 224.5, { stroke: C.gold600, sw: 1, dash: "3 2" }) + mini(d, X(d), 232, 20) + T((X(d) + 16).toFixed(1), 236, "θ=" + d, { s: 11, mono: true, c: C.ink3 });
  fig("rotation-box-growth", "الدوران مش تحجيم", "Rotation is not a resize", "ai", `
${R(40, 30, 480, 220, { fill: C.white, stroke: C.line, rx: 10 })}
${[1.5, 2.0].map((r) => LINE(PX0, Y(r).toFixed(1), PX1, Y(r).toFixed(1), { stroke: C.line, sw: 1, dash: "4 4" }) + T(72, (Y(r) + 4).toFixed(1), r.toFixed(1), { a: "end", s: 11, mono: true, c: C.ink3 })).join("")}
${LINE(PX0, Y(1).toFixed(1), PX1, Y(1).toFixed(1), { stroke: C.gold600, sw: 1.5, dash: "6 4" })}
${T(72, (Y(1) + 4).toFixed(1), "1.0", { a: "end", s: 11, mono: true, c: C.ink3 })}
${[0, 90, 180, 270, 360].map((d, i) => T(X(d).toFixed(1), 264, String(d), { a: i === 0 ? "start" : i === 4 ? "end" : "middle", s: 11, mono: true, c: C.ink3 })).join("")}
<polyline points="${curve.join(" ")}" fill="none" stroke="${C.teal}" stroke-width="3" stroke-linejoin="round"/>
${onPeak(45)}${onPeak(135)}
${onTrough(0)}${onTrough(90)}
${BI(293, 286, "الزاوية θ", "angle θ", { s: 12, c: C.ink3 })}
${BI(293, 22, "مساحة الصندوق ÷ مساحته الأصلية", "box area ÷ original area", { s: 12, c: C.ink3 })}
${BI(440, 236, "لو الدوران كان تحجيم", "if rotation were a resize", { s: 11.5, c: C.ink3 })}
${NOTE("الركنة بتلف على دايرة، فالضلع مش بيقصر.", "The corner travels on a circle, so the side cannot get shorter.")}
${NOTE("الصندوق بيكبر لـ" + peak.toFixed(2) + " ضعف عند 45° وبيرجع 1.00 عند 90°.", "The box grows to " + peak.toFixed(2) + "× at 45° and is back to 1.00× at 90°.")}
`, 560, 300);
}

const MOBILE = {
  "hypothesis-test": { h: 272, body: (() => {
    const pdf = (z) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
    const X = (z) => 150 + z * 34, Y = (v) => 150 - v * 250;
    const curve = [], seg = (a, b) => { const out = []; for (let z = a; z <= b + 1e-9; z += 0.05) out.push(`${X(z).toFixed(1)},${Y(pdf(z)).toFixed(1)}`); return out; };
    for (let z = -3.2; z <= 3.2001; z += 0.05) curve.push(`${X(z).toFixed(1)},${Y(pdf(z)).toFixed(1)}`);
    const aL = seg(-3.2, -1.96), aR = seg(1.96, 3.2), pL = seg(-3.2, -2), pR = seg(2, 3.2);
    return `
${LINE(20, 150, 280, 150, { stroke: C.line, sw: 1.4 })}
<path d="M${aL.join(" L")} L${X(-1.96).toFixed(1)},150 Z" fill="${C.crit}" opacity=".16"/>
<path d="M${aR.join(" L")} L${X(3.2).toFixed(1)},150 Z" fill="${C.crit}" opacity=".16"/>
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
${BI(44, 126, "α/2", "α/2", { s: 13, c: C.crit, w: 800 })}
${BI(250, 126, "α/2", "α/2", { s: 13, c: C.crit, w: 800 })}
${T(150, 226, "α = 0.05 · α/2 = 0.025 · p = 0.0455", { a: "middle", s: 13, mono: true, w: 800, c: C.teal })}
${BI(150, 250, "α مجموع الذيلين، وكل ذيل بياخد نصه", "α covers both tails, and each tail takes half", { s: 13, c: C.ink3 })}
`;
  })() },
  "distributions": { h: 372, body: `<text data-lang="ar" direction="rtl" x="150" y="26" font-size="13" font-weight="700" fill="#1CA29A" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">طبيعي (Normal)</text><text data-lang="en" direction="ltr" x="150" y="26" font-size="13" font-weight="700" fill="#1CA29A" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">Normal</text>
<polyline points="42,115.35567820078195 47.39999999999999,115.00080666392516 52.8,114.48495822847275 58.2,113.75390531960346 63.60000000000001,112.74418375562024 69,111.3855484943428 74.39999999999999,109.60546953233985 79.8,107.33585703547575 85.2,104.52187545315036 90.6,101.13227121792573 96,97.17015689321572 101.4,92.68275978051003 106.8,87.76836915432165 112.19999999999999,82.5787137270356 117.6,77.31534497020849 123,72.21930308463757 128.4,67.55432773814623 133.79999999999998,63.58498948335463 139.2,60.55214605368021 144.6,58.64884341254848 150,58 155.4,58.64884341254848 160.79999999999998,60.552146053680204 166.2,63.584989483354626 171.6,67.55432773814621 177,72.21930308463757 182.4,77.31534497020849 187.8,82.57871372703559 193.2,87.76836915432165 198.6,92.68275978051 204,97.17015689321572 209.39999999999998,101.13227121792572 214.8,104.52187545315034 220.2,107.33585703547575 225.6,109.60546953233985 231,111.3855484943428 236.39999999999998,112.74418375562024 241.8,113.75390531960346 247.2,114.48495822847275 252.6,115.00080666392516 258,115.35567820078195" fill="none" stroke="#1CA29A" stroke-width="2.4"/>
<line x1="24" y1="118" x2="276" y2="118" stroke="#DDE7E3" stroke-width="1.2"/>
<text data-lang="ar" direction="rtl" x="150" y="158" font-size="13" font-weight="700" fill="#2F5F9E" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">منتظم (Uniform)</text><text data-lang="en" direction="ltr" x="150" y="158" font-size="13" font-weight="700" fill="#2F5F9E" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">Uniform</text>
<rect x="60" y="188" width="180" height="42" fill="none" stroke="#2F5F9E" stroke-width="2.4"/>
<line x1="24" y1="230" x2="276" y2="230" stroke="#DDE7E3" stroke-width="1.2"/>
<text data-lang="ar" direction="rtl" x="150" y="360" font-size="13" font-weight="700" fill="#5B7572" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">الشكل هو اللي بيحدد أي إحصاء مناسب</text><text data-lang="en" direction="ltr" x="150" y="360" font-size="13" font-weight="700" fill="#5B7572" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">The shape decides which statistic is appropriate</text>
<text data-lang="ar" direction="rtl" x="150" y="272" font-size="13" font-weight="700" fill="#7A4B8E" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">ملتوي (Skewed)</text><text data-lang="en" direction="ltr" x="150" y="272" font-size="13" font-weight="700" fill="#7A4B8E" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">Skewed</text><line x1="24" y1="330" x2="276" y2="330" stroke="#DDE7E3" stroke-width="1.2"/><polyline points="30,317.2 36,312.9 42,308.2 48,303.4 54,298.7 60,294.3 66,290.5 72,287.4 78,285.3 84,284.3 90,284.3 96,285.3 102,287.3 108,290.0 114,293.2 120,296.7 126,300.3 132,303.7 138,306.9 144,309.8 150,312.2 156,314.2 162,315.8 168,317.2 174,318.2 180,319.0 186,319.7 192,320.4 198,321.0 204,321.5 210,322.2 216,322.8 222,323.5 228,324.2 234,325.0 240,325.8 246,326.6 252,327.4 258,328.2 264,329.0 270,329.8" fill="none" stroke="#7A4B8E" stroke-width="2.4"/>` },
  "vectors-matrices": { h: 320, body: `<line x1="50" y1="150" x2="260" y2="150" stroke="#DDE7E3" stroke-width="1.4"/>
<line x1="50" y1="150" x2="50" y2="30" stroke="#DDE7E3" stroke-width="1.4"/>
<path d="M50,150 L180,150 L180,60 Z" fill="#DFF3F1" opacity=".7" stroke="none"/>
<line x1="50" y1="150" x2="180" y2="150" stroke="#1CA29A" stroke-width="3"/>
<line x1="50" y1="150" x2="180" y2="60" stroke="#116B65" stroke-width="2.4"/>
<line x1="50" y1="150" x2="50" y2="60" stroke="#D9B800" stroke-width="3"/>
<text x="186" y="156" direction="ltr" font-size="14" font-weight="800" fill="#116B65" text-anchor="start" font-family="ui-monospace,SFMono-Regular,Menlo,monospace">a = (2, 1)</text>
<text x="40" y="24" direction="ltr" font-size="14" font-weight="800" fill="#D9B800" text-anchor="start" font-family="ui-monospace,SFMono-Regular,Menlo,monospace">b = (−1, 2)</text>
<path d="M50,138 L62,138 L62,150" fill="none" stroke="#5B7572" stroke-width="1.4"/>
<text x="68" y="126" direction="ltr" font-size="13" font-weight="700" fill="#5B7572" text-anchor="start" font-family="ui-monospace,SFMono-Regular,Menlo,monospace">90°</text>
<text x="50" y="196" direction="ltr" font-size="14" font-weight="800" fill="#172E2C" text-anchor="start" font-family="ui-monospace,SFMono-Regular,Menlo,monospace">det(A) = 6</text>
<text data-lang="ar" direction="rtl" x="50" y="226" font-size="13" font-weight="700" fill="#5B7572" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">المساحة ×6</text><text data-lang="en" direction="ltr" x="50" y="226" font-size="13" font-weight="700" fill="#5B7572" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">area ×6</text>
<text data-lang="ar" direction="rtl" x="150" y="180" font-size="13" font-weight="700" fill="#5B7572" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">a·b = 0 يعني المتجهين عموديين</text><text data-lang="en" direction="ltr" x="150" y="180" font-size="13" font-weight="700" fill="#5B7572" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">a·b = 0 means the vectors are perpendicular</text><text x="50" y="240" direction="ltr" font-size="13" font-weight="800" fill="#172E2C" text-anchor="start" font-family="ui-monospace,SFMono-Regular,Menlo,monospace">A = [ 2  1 ]</text><text x="50" y="258" direction="ltr" font-size="13" font-weight="800" fill="#172E2C" text-anchor="start" font-family="ui-monospace,SFMono-Regular,Menlo,monospace">[ 0  3 ]</text><text data-lang="ar" direction="rtl" x="150" y="292" font-size="13" font-weight="700" fill="#5B7572" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">المصفوفة بتحوّل المستوى</text><text data-lang="en" direction="ltr" x="150" y="292" font-size="13" font-weight="700" fill="#5B7572" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">a matrix transforms the plane</text>` },
  "data-pipelines": { h: 444, body: `<rect x="30" y="16" width="240" height="40" rx="12" fill="#FFFFFF" stroke="#DDE7E3" stroke-width="1.5"/><text data-lang="ar" direction="rtl" x="150" y="42" font-size="13" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">المصدر (source)</text><text data-lang="en" direction="ltr" x="150" y="42" font-size="13" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">source</text><rect x="30" y="66" width="240" height="40" rx="12" fill="#FFFFFF" stroke="#DDE7E3" stroke-width="1.5"/><text data-lang="ar" direction="rtl" x="150" y="92" font-size="13" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">تحقق (validate)</text><text data-lang="en" direction="ltr" x="150" y="92" font-size="13" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">validate</text><rect x="30" y="116" width="240" height="40" rx="12" fill="#FFFFFF" stroke="#DDE7E3" stroke-width="1.5"/><text data-lang="ar" direction="rtl" x="150" y="142" font-size="13" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">تحويل (transform)</text><text data-lang="en" direction="ltr" x="150" y="142" font-size="13" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">transform</text><rect x="30" y="166" width="240" height="40" rx="12" fill="#FFFFFF" stroke="#DDE7E3" stroke-width="1.5"/><text data-lang="ar" direction="rtl" x="150" y="192" font-size="13" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">مخزن (warehouse)</text><text data-lang="en" direction="ltr" x="150" y="192" font-size="13" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">warehouse</text><rect x="30" y="216" width="240" height="40" rx="12" fill="#FFEAAF" stroke="#DDE7E3" stroke-width="1.5"/><text data-lang="ar" direction="rtl" x="150" y="242" font-size="13" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">لوحة (dashboard)</text><text data-lang="en" direction="ltr" x="150" y="242" font-size="13" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">dashboard</text>
<line x1="150" y1="56" x2="150" y2="64" stroke="#1CA29A" stroke-width="2"/><line x1="150" y1="106" x2="150" y2="114" stroke="#1CA29A" stroke-width="2"/><line x1="150" y1="156" x2="150" y2="164" stroke="#1CA29A" stroke-width="2"/><line x1="150" y1="206" x2="150" y2="214" stroke="#1CA29A" stroke-width="2"/>
<rect x="30" y="258" width="240" height="76" rx="12" fill="#DFF3F1" stroke="#1CA29A" stroke-width="1.5"/>
<text data-lang="ar" direction="rtl" x="150" y="282" font-size="13" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">دخل: 10,000</text><text data-lang="en" direction="ltr" x="150" y="282" font-size="13" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">in: 10,000</text>
<text data-lang="ar" direction="rtl" x="150" y="302" font-size="13" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">خرج: 9,842</text><text data-lang="en" direction="ltr" x="150" y="302" font-size="13" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">out: 9,842</text>
<text data-lang="ar" direction="rtl" x="150" y="322" font-size="13" font-weight="700" fill="#B4372F" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">اترفض: 158</text><text data-lang="en" direction="ltr" x="150" y="322" font-size="13" font-weight="700" fill="#B4372F" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">rejected: 158</text>
<text data-lang="ar" direction="rtl" x="150" y="356" font-size="13" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">كل مرحلة بتسجّل:</text><text data-lang="en" direction="ltr" x="150" y="356" font-size="13" font-weight="700" fill="#172E2C" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">Every stage logs:</text><text data-lang="ar" direction="rtl" x="150" y="378" font-size="13" font-weight="700" fill="#5B7572" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">كام صف دخل، وكام خرج، وكام اترفض</text><text data-lang="en" direction="ltr" x="150" y="378" font-size="13" font-weight="700" fill="#5B7572" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">rows in, rows out, rows rejected</text><text data-lang="ar" direction="rtl" x="150" y="406" font-size="13" font-weight="700" fill="#5B7572" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">لو الأرقام مش متساوية</text><text data-lang="en" direction="ltr" x="150" y="406" font-size="13" font-weight="700" fill="#5B7572" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">If those numbers do not add up</text><text data-lang="ar" direction="rtl" x="150" y="428" font-size="13" font-weight="700" fill="#5B7572" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">فيه خطوة بتضيّع بيانات</text><text data-lang="en" direction="ltr" x="150" y="428" font-size="13" font-weight="700" fill="#5B7572" text-anchor="middle" font-family="Cairo,system-ui,sans-serif">a step is losing data</text>` },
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
${BI(234, 136, "الأوزان", "weights", { a: "middle", s: 13, c: C.ink3 })}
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
  "backup-recovery": { h: 444, body: `
${R(16, 14, 268, 92, { fill: C.tur100, stroke: C.tur })}
${BI(150, 40, "RPO", "RPO", { s: 14, c: C.teal })}
${BI(150, 64, "كام بيانات ممكن نخسرها", "how much data may be lost", { s: 13 })}
${BI(150, 86, "من نقطة الاسترجاع للحادثة", "from the restore point to the incident", { s: 13, c: C.ink3 })}
${R(16, 116, 268, 92, { fill: C.cream, stroke: C.gold600 })}
${BI(150, 142, "RTO", "RTO", { s: 14 })}
${BI(150, 166, "كام وقت نستحمل نوقف", "how long we can stay down", { s: 13 })}
${BI(150, 188, "من الحادثة للاسترجاع", "from the incident to recovery", { s: 13, c: C.ink3 })}
${LINE(268, 222, 268, 420, { stroke: C.line, sw: 3 })}
${[["النسخة الكاملة", "full backup", C.tur], ["تغييرات يومية", "daily changes", C.tur], ["نقطة الاسترجاع", "restore point", C.tur], ["الحادثة", "incident", C.crit], ["الاسترجاع", "recovery", C.pos]].map(([ar, en, col], i) => {
  const y = 236 + i * 46;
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
${stages.map(([ar, en], i) => R(40, 14 + i * 56, 220, 44, { fill: i === 4 ? C.cream : C.white, stroke: C.line }) + BI(150, 42 + i * 56, ar, en, { s: 13 })).join("")}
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
  "db-grants": { h: 408, body: (() => {
    const tables = ["students", "grades", "audit"];
    const roles = [["teacher", ["SELECT", "UPDATE", "—"]], ["student", ["SELECT", "—", "—"]], ["auditor", ["SELECT", "SELECT", "SELECT"]]];
    const chip = (x, y, tok) => {
      const fill = tok === "SELECT" ? C.tur100 : tok === "UPDATE" ? C.cream : C.white;
      const col = tok === "SELECT" ? C.teal : tok === "UPDATE" ? C.gold600 : C.ink3;
      return R(x, y, 96, 24, { fill, stroke: C.line, rx: 8 }) + T(x + 48, y + 17, tok, { a: "middle", s: 13, mono: true, w: 800, c: col });
    };
    return BI(150, 22, "الدور", "role", { s: 13, c: C.ink3, w: 800 }) + roles.map(([name, toks], r) => {
      const y = 36 + r * 122;
      return BI(150, y + 18, ({ teacher: "المدرّس", student: "الطالب", auditor: "المراجع" })[name] + " (" + name + ")", name, { s: 14 }) +
        tables.map((t, i) => T(276, y + 50 + i * 26, t, { a: "end", s: 13, mono: true, c: C.ink3 }) + chip(24, y + 34 + i * 26, toks[i])).join("");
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
  "annotation-types": { h: 430, body: `
${BI(150, 26, "تصنيف", "classification", { s: 13, w: 800 })}
${R(30, 38, 96, 46, { fill: C.white, stroke: C.line })}
${R(46, 50, 22, 22, { rx: 5, fill: C.tur100, stroke: C.tur })}
${R(74, 58, 18, 18, { rx: 5, fill: C.gold, stroke: C.gold600 })}
${ARROW(132, 61, 152, 61, { id: "t" })}
${R(158, 46, 112, 30, { rx: 15, fill: C.gold, stroke: C.gold600 })}
${T(214, 66, "defective", { a: "middle", s: 13, mono: true, w: 800 })}
${BI(150, 106, "الفئة بس", "class only", { s: 13, c: C.ink3 })}
${BI(150, 152, "مربع تحديد", "bounding box", { s: 13, w: 800 })}
${R(30, 164, 96, 46, { fill: C.white, stroke: C.line })}
${R(46, 172, 46, 30, { fill: "none", stroke: C.tur, sw: 2 })}
${ARROW(132, 187, 152, 187, { id: "t" })}
${R(158, 172, 112, 30, { rx: 15, fill: C.gold, stroke: C.gold600 })}
${T(214, 192, "damaged", { a: "middle", s: 13, mono: true, w: 800 })}
${BI(150, 232, "الفئة + الموقع", "class + position", { s: 13, c: C.ink3 })}
${BI(150, 278, "كيانات نصية", "text entities", { s: 13, w: 800 })}
${T(34, 312, "Sara", { s: 13, mono: true, w: 800, c: C.teal })}
${T(74, 312, "moved to", { s: 13, mono: true })}
${T(144, 312, "Cairo", { s: 13, mono: true, w: 800, c: C.teal })}
${R(34, 318, 30, 2.5, { fill: C.teal, stroke: C.teal })}
${R(144, 318, 40, 2.5, { fill: C.teal, stroke: C.teal })}
${R(34, 330, 74, 24, { rx: 12, fill: C.tur100, stroke: C.tur })}
${T(71, 346, "PERSON", { a: "middle", s: 13, mono: true, w: 800 })}
${R(116, 330, 54, 24, { rx: 12, fill: C.tur100, stroke: C.tur })}
${T(143, 346, "GPE", { a: "middle", s: 13, mono: true, w: 800 })}
${BI(150, 384, "الفئة جوه الجملة", "class inside the sentence", { s: 13, c: C.ink3 })}
` },
  "annotation-tool": { h: 640, body: `
${defs(["t"])}
${BI(150, 26, "رسم الحدود", "draw the boundary", { s: 13, w: 800 })}
${R(60, 38, 180, 110, { fill: C.white, stroke: C.line })}
${R(88, 56, 120, 74, { fill: "none", stroke: C.tur, sw: 2.4 })}
${R(112, 70, 72, 46, { rx: 10, fill: C.tur100, stroke: C.tur, sw: 1.4 })}
${CIRC(94, 62, 4.5, { fill: C.white, stroke: C.tur, sw: 2 })}${CIRC(202, 62, 4.5, { fill: C.white, stroke: C.tur, sw: 2 })}
${CIRC(94, 124, 4.5, { fill: C.white, stroke: C.tur, sw: 2 })}${CIRC(202, 124, 4.5, { fill: C.white, stroke: C.tur, sw: 2 })}
${BI(150, 172, "المربع بيلف العنصر بالظبط", "the box hugs the item", { s: 13, c: C.ink3 })}
${BI(150, 216, "الفئة من القايمة", "class from the list", { s: 13, w: 800 })}
${["damaged", "intact", "unknown"].map((c, i) => R(50, 228 + i * 40, 200, 32, { rx: 8, fill: i === 0 ? C.gold : C.white, stroke: i === 0 ? C.gold600 : C.line }) + T(70, 249 + i * 40, c, { s: 13, mono: true, w: i === 0 ? 800 : 400 })).join("")}
${BI(150, 384, "الاختيار من القايمة بيمنع اختلاف التهجئة", "picking from the list prevents spelling drift", { s: 13, c: C.ink3 })}
${BI(150, 428, "التصدير", "the export", { s: 13, w: 800 })}
${R(34, 440, 232, 126, { rx: 8, fill: C.ink, stroke: C.ink })}
${T(46, 466, "{", { s: 13, mono: true, c: C.white })}
${T(46, 488, '  "image": "p-014.jpg",', { s: 13, mono: true, c: C.white })}
${T(46, 510, '  "class": "damaged",', { s: 13, mono: true, c: C.white })}
${T(46, 532, '  "bbox": [58, 76, 120, 80]', { s: 13, mono: true, c: C.white })}
${T(46, 552, "}", { s: 13, mono: true, c: C.white })}
${BI(150, 596, "صيغة التدريب", "the training format", { s: 13, c: C.ink3 })}
` },
  "annotation-agreement": { h: 366, body: (() => {
    const A = [50, 40, 160, 110], B = [58, 44, 160, 110];
    const ix = Math.max(0, Math.min(A[0] + A[2], B[0] + B[2]) - Math.max(A[0], B[0]));
    const iy = Math.max(0, Math.min(A[1] + A[3], B[1] + B[3]) - Math.max(A[1], B[1]));
    const inter = ix * iy, union = A[2] * A[3] + B[2] * B[3] - inter, iou = inter / union;
    return `
${R(20, 26, 220, 140, { fill: C.white, stroke: C.line })}
${R(A[0], A[1], A[2], A[3], { fill: "none", stroke: C.tur, sw: 2.4 })}
${R(B[0], B[1], B[2], B[3], { fill: "none", stroke: C.gold600, sw: 2.4, dash: "6 4" })}
${R(24, 182, 122, 34, { rx: 8, fill: C.tur100, stroke: C.tur })}
${LINE(32, 199, 48, 199, { stroke: C.tur, sw: 2.6, cap: "round" })}
${BI(94, 204, "المراجع أ", "annotator A", { s: 13 })}
${R(154, 182, 122, 34, { rx: 8, fill: C.cream, stroke: C.gold600 })}
${LINE(162, 199, 178, 199, { stroke: C.gold600, sw: 2.6, dash: "6 4", cap: "round" })}
${BI(224, 204, "المراجع ب", "annotator B", { s: 13 })}
${BI(150, 254, "IoU = " + iou.toFixed(2), "IoU = " + iou.toFixed(2), { s: 16, w: 800, c: C.teal })}
${BI(150, 284, "الحد الأدنى", "the floor", { s: 13, c: C.ink3 })}
${T(150, 310, "IoU ≥ 0.80", { a: "middle", s: 13, mono: true, w: 800, c: C.pos })}
${BI(150, 336, "أقل من كده يتراجع", "below that, recheck", { s: 13, c: C.ink3 })}
`;
  })() },

  "annotation-transform": { h: 478, body: (() => {
    const B = [120, 80, 160, 120], S = 0.5;
    return defs(["t"]) + `
${T(150, 30, "640 × 480", { a: "middle", s: 13, mono: true, c: C.ink3 })}
${R(60, 42, 180, 142, { fill: C.white })}
${CIRC(60 + (B[0] + B[2] / 2) * 0.281, 42 + (B[1] + B[3] / 2) * 0.296, 14, { fill: C.tur100, stroke: C.tur, sw: 1.4 })}
${R(60 + B[0] * 0.281, 42 + B[1] * 0.296, B[2] * 0.281, B[3] * 0.296, { fill: "none", stroke: C.tur, sw: 2.2 })}
${T(150, 208, "bbox [120, 80, 160, 120]", { a: "middle", s: 13, mono: true, c: C.ink })}
${ARROW(150, 220, 150, 250, { id: "t" })}
${T(196, 240, "× 0.5", { a: "middle", s: 13, mono: true, w: 800, c: C.tur })}
${T(150, 274, "320 × 240", { a: "middle", s: 13, mono: true, c: C.ink3 })}
${R(95, 286, 90, 71, { fill: C.white })}
${CIRC(95 + (B[0] + B[2] / 2) * S * 0.281, 286 + (B[1] + B[3] / 2) * S * 0.296, 7, { fill: C.tur100, stroke: C.tur, sw: 1.4 })}
${R(95 + B[0] * S * 0.281, 286 + B[1] * S * 0.296, B[2] * S * 0.281, B[3] * S * 0.296, { fill: "none", stroke: C.tur, sw: 2.2 })}
${T(150, 412, "bbox [60, 40, 80, 60]", { a: "middle", s: 13, mono: true, c: C.ink })}
${R(60, 424, 180, 38, { rx: 10, fill: C.tur100, stroke: C.tur })}
${BI(150, 449, "داخل الحدود", "inside bounds", { s: 13, c: C.teal })}
`;
  })() },
  "annotation-project": { h: 400, body: defs(["t"]) + `
${box(70, 20, 160, 52, "تحديد", "Define", { fill: C.white })}
${ARROW(150, 74, 150, 96, { id: "t" })}
${box(70, 98, 160, 52, "توسيم", "Annotate", { fill: C.white })}
${ARROW(150, 152, 150, 174, { id: "t" })}
${box(70, 176, 160, 52, "مراجعة", "QA", { fill: C.tur100 })}
${ARROW(150, 230, 150, 252, { id: "t" })}
${box(70, 254, 160, 52, "تسليم", "Deliver", { fill: C.cream })}
${BI(150, 340, "1,200 صورة", "1,200 images", { s: 13 })}
${BI(150, 368, "عينة المراجعة: 10% من 1,200 = 120", "QA sample: 10% of 1,200 = 120", { s: 13, c: C.ink3 })}
`},
  "ai-metrics": { h: 430, body: `
${R(30, 20, 240, 84, { fill: C.white })}
${BI(150, 50, "زمن الاستجابة", "latency", { s: 13, c: C.ink3 })}
${T(150, 84, "p95 = 320 ms", { a: "middle", s: 14, mono: true, w: 800, c: C.teal })}
${R(30, 116, 240, 84, { fill: C.white })}
${BI(150, 146, "معدل الأخطاء", "error rate", { s: 13, c: C.ink3 })}
${T(150, 180, "1.8%", { a: "middle", s: 14, mono: true, w: 800, c: C.teal })}
${R(30, 212, 240, 84, { fill: C.white })}
${BI(150, 242, "الموارد", "resources", { s: 13, c: C.ink3 })}
${T(150, 276, "CPU 62%", { a: "middle", s: 14, mono: true, w: 800, c: C.teal })}
${R(60, 312, 180, 40, { rx: 10, fill: C.tur100, stroke: C.tur })}
${BI(150, 338, "تحت الحد", "under the limit", { s: 13, c: C.teal })}
${T(150, 380, "320 ≤ 500 ms", { a: "middle", s: 13, mono: true, c: C.pos })}
`},
  "ai-monitoring-tools": { h: 412, body: `
${R(20, 20, 260, 100, { fill: C.tur100 })}
${BI(150, 50, "المقاييس", "metrics", { s: 13 })}
${T(150, 82, "p95", { a: "middle", s: 13, mono: true, c: C.ink })}
${T(150, 106, "320 ms", { a: "middle", s: 13, mono: true, c: C.teal })}
${R(20, 132, 260, 100, { fill: C.white })}
${BI(150, 162, "التتبعات", "traces", { s: 13 })}
${T(150, 194, "checkout", { a: "middle", s: 13, mono: true, c: C.ink })}
${T(150, 218, "820 ms", { a: "middle", s: 13, mono: true, c: C.ink3 })}
${R(20, 244, 260, 100, { fill: C.white })}
${BI(150, 274, "السجلات", "logs", { s: 13 })}
${T(150, 306, "12:04 ERROR", { a: "middle", s: 13, mono: true, c: C.crit })}
${T(150, 330, "timeout", { a: "middle", s: 13, mono: true, c: C.ink3 })}
${BI(150, 384, "المقياس يكشف، التتبع يحدد المسار، السجل يفسر", "metrics detect, traces locate, logs explain", { s: 13 })}
`},
  "user-activity": { h: 400, body: (() => {
    const hrs = ["0", "3", "6", "9", "12", "15", "18", "21"];
    const req = [120, 90, 80, 140, 420, 900, 1500, 2400];
    const max = 2400;
    const bars = hrs.map((h, i) => {
      const y = 18 + i * 30, w = (req[i] / max) * 156, peak = req[i] === max;
      return T(282, y + 17, h, { a: "middle", s: 13, mono: true, c: C.ink3 }) +
        R(96, y + 3, 156, 22, { rx: 6, fill: C.white, stroke: C.line, sw: 1.2 }) +
        R(252 - w, y + 3, w, 22, { rx: 6, fill: peak ? C.gold : C.tur100, stroke: peak ? C.gold600 : C.tur, sw: 1.4 }) +
        T(86, y + 17, req[i].toLocaleString("en-US"), { a: "end", s: 13, mono: true, w: 800, c: peak ? C.ink : C.ink3 });
    }).join("");
    return `
${bars}
${BI(150, 282, "الذروة 21:00", "peak at 21:00", { s: 13 })}
${BI(150, 314, "زمن الاستجابة وقت الذروة 480 ms", "latency at peak 480 ms", { s: 13, c: C.ink3 })}
${BI(150, 340, "مقابل 260 ms في الهدوء", "vs 260 ms off-peak", { s: 13, c: C.ink3 })}
`;
  })() },
  "backup-restore": { h: 400, body: defs(["t"]) + `
${box(60, 20, 180, 54, "نسخة 02:00", "backup 02:00", { fill: C.white })}
${T(150, 98, "48,120 rows", { a: "middle", s: 13, mono: true, c: C.ink3 })}
${ARROW(150, 108, 150, 130, { id: "t" })}
${box(60, 134, 180, 54, "استعادة تجريبية", "restore in staging", { fill: C.tur100 })}
${T(150, 212, "18 min", { a: "middle", s: 13, mono: true, c: C.ink3 })}
${ARROW(150, 222, 150, 244, { id: "t" })}
${box(60, 248, 180, 54, "تحقق", "verify", { fill: C.cream })}
${T(150, 326, "48,120 = 48,120", { a: "middle", s: 13, mono: true, c: C.pos })}
${BI(150, 372, "النسخة الموجودة مش دليل إنها بترجع", "a backup existing is not proof it restores", { s: 13 })}
`},
  "update-testing": { h: 470, body: defs(["t"]) + `
${box(70, 16, 160, 50, "إصدار v2.4", "version v2.4", { fill: C.white })}
${T(150, 82, "staging", { a: "middle", s: 13, mono: true, c: C.ink3 })}
${ARROW(150, 88, 150, 108, { id: "t" })}
${box(70, 110, 160, 50, "اختبار انحدار", "regression test", { fill: C.white })}
${T(150, 176, "42/42 pass", { a: "middle", s: 13, mono: true, c: C.pos })}
${ARROW(150, 182, 150, 202, { id: "t" })}
${box(70, 204, 160, 50, "نشر تدريجي", "canary deploy", { fill: C.tur100 })}
${T(150, 270, "10%", { a: "middle", s: 13, mono: true, c: C.ink3 })}
${ARROW(150, 276, 150, 296, { id: "t" })}
${box(70, 298, 160, 50, "خطة رجوع", "rollback", { fill: C.cream })}
${T(150, 364, "v2.3", { a: "middle", s: 13, mono: true, c: C.ink3 })}
${BI(150, 412, "فشل أي اختبار = وقف النشر", "any failing test stops the deploy", { s: 13 })}
`},
  "feedback-loop": { h: 330, body: (() => {
    const rows = [["تعطل", "crash", 96], ["بطء", "slow", 60], ["تصميم", "design", 84]];
    const maxW = 170, total = 240;
    return rows.map(([ar, en, v], i) => {
      const y = 30 + i * 70, w = (v / total) * maxW;
      return R(96, y, maxW, 34, { rx: 8, fill: C.white, stroke: C.line }) +
        R(96, y, w, 34, { rx: 8, fill: i === 0 ? C.gold : C.tur100, stroke: i === 0 ? C.gold600 : C.tur, sw: 1.5 }) +
        BI(52, y + 23, ar, en, { s: 13 }) +
        T(96 + w + 8, y + 23, String(v), { s: 13, mono: true, w: 800, c: C.ink });
    }).join("") + `
${BI(150, 276, "المجموع 240 ملاحظة", "240 notes in total", { s: 13, c: C.ink3 })}
`;
  })() },
  "rotation-box-growth": { h: 320, body: (() => {
    const BW = 160, BH = 120, A0 = BW * BH;
    const ratio = (deg) => {
      const t = (deg * Math.PI) / 180;
      const c = Math.abs(Math.cos(t)), sn = Math.abs(Math.sin(t));
      return ((BW * c + BH * sn) * (BW * sn + BH * c)) / A0;
    };
    const PX0 = 58, PX1 = 270, PY0 = 34, PY1 = 252, RT = 2.32, RB = 0.72;
    const X = (d) => PX0 + (d / 360) * (PX1 - PX0);
    const Y = (r) => PY0 + ((RT - r) / (RT - RB)) * (PY1 - PY0);
    const curve = [];
    for (let d = 0; d <= 360; d += 5) curve.push(X(d).toFixed(1) + "," + Y(ratio(d)).toFixed(1));
    const peak = ratio(45);
    const mini = (d, cx, cy, box) => {
      const t = (d * Math.PI) / 180;
      const bw = box * Math.abs(Math.cos(t)) + box * 0.75 * Math.abs(Math.sin(t));
      const bh = box * Math.abs(Math.sin(t)) + box * 0.75 * Math.abs(Math.cos(t));
      return `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(cy - bh / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="none" stroke="${C.gold600}" stroke-width="1" stroke-dasharray="3 2"/>` +
        `<rect x="${(cx - box / 2).toFixed(1)}" y="${(cy - box * 0.375).toFixed(1)}" width="${box}" height="${(box * 0.75).toFixed(1)}" fill="${C.white}" stroke="${C.teal}" stroke-width="1.2" transform="rotate(${-d} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`;
    };
    const onPeak = (d) => mini(d, X(d), Y(peak), 18) + T(X(d).toFixed(1), 56, "θ=" + d, { a: "middle", s: 13, mono: true, c: C.ink3 });
    const onTrough = (d) => LINE(X(d).toFixed(1), Y(1).toFixed(1), X(d).toFixed(1), 221, { stroke: C.gold600, sw: 1, dash: "3 2" }) + mini(d, X(d), 227.5, 18) + T((X(d) + 14).toFixed(1), 232, "θ=" + d, { s: 13, mono: true, c: C.ink3 });
    return `
${R(28, 30, 258, 226, { fill: C.white, stroke: C.line, rx: 10 })}
${[1.5, 2.0].map((r) => LINE(PX0, Y(r).toFixed(1), PX1, Y(r).toFixed(1), { stroke: C.line, sw: 1, dash: "4 4" }) + T(52, (Y(r) + 4).toFixed(1), r.toFixed(1), { a: "end", s: 13, mono: true, c: C.ink3 })).join("")}
${LINE(PX0, Y(1).toFixed(1), PX1, Y(1).toFixed(1), { stroke: C.gold600, sw: 1.5, dash: "6 4" })}
${T(52, (Y(1) + 4).toFixed(1), "1.0", { a: "end", s: 13, mono: true, c: C.ink3 })}
${[0, 90, 180, 270, 360].map((d, i) => T(X(d).toFixed(1), 268, String(d), { a: i === 0 ? "start" : i === 4 ? "end" : "middle", s: 13, mono: true, c: C.ink3 })).join("")}
<polyline points="${curve.join(" ")}" fill="none" stroke="${C.teal}" stroke-width="3" stroke-linejoin="round"/>
${onPeak(45)}${onPeak(135)}
${onTrough(0)}${onTrough(90)}
${BI(164, 292, "الزاوية θ", "angle θ", { s: 13, c: C.ink3 })}
${BI(150, 23, "مساحة الصندوق ÷ مساحته الأصلية", "box area ÷ original area", { s: 13, c: C.ink3 })}
${BI(178, 247, "لو الدوران كان تحجيم", "if rotation were a resize", { s: 13, c: C.ink3 })}
`;
  })() },
};

/* ---------------- write files + manifest ---------------- */
const manifest = [];
for (const f of figures) {
  const attrEsc = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const noteJson = attrEsc(JSON.stringify((f.notes || []).map((n) => ({ ar: n.ar, en: n.en }))));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f.vx || 0} ${f.vy || 0} ${f.w} ${f.h}" role="img" aria-label="${esc(f.titleEn)}" class="diagram diagram--${f.id}" data-concept="${f.id}" data-notes="${noteJson}">
<title>${esc(f.title)} · ${esc(f.titleEn)}</title>
${f.body.trim()}
</svg>
`;
  writeFileSync(join(OUT, f.id + ".svg"), svg, "utf8");
  const mob = MOBILE[f.id];
  let mobileViewBox = null;
  if (mob) {
    const msvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 ${mob.h}" role="img" aria-label="${esc(f.titleEn)}" class="diagram diagram--${f.id}" data-concept="${f.id}" data-notes="${noteJson}">
<title>${esc(f.title)} · ${esc(f.titleEn)}</title>
${mob.body.trim()}
</svg>
`;
    writeFileSync(join(OUT, f.id + ".mobile.svg"), msvg, "utf8");
    /* read back from the file we just wrote, so the manifest can never claim a
       box the drawing does not have */
    mobileViewBox = (msvg.match(/viewBox="([^"]+)"/) || [])[1] || null;
  }
  manifest.push({ id: f.id, file: "assets/diagrams/" + f.id + ".svg", mobileFile: "assets/diagrams/" + f.id + ".mobile.svg", mobileViewBox, titleAr: f.title, titleEn: f.titleEn, domain: f.domain, viewBox: `${f.vx || 0} ${f.vy || 0} ${f.w} ${f.h}`, notes: (f.notes || []).map((n) => ({ ar: n.ar, en: n.en })) });
}
writeFileSync(join(OUT, "manifest.json"), JSON.stringify({ version: 1, count: manifest.length, diagrams: manifest }, null, 2) + "\n", "utf8");

/* The page needs one number per figure before the file arrives, so it can
 * reserve the right shape instead of jumping when the drawing lands. Keeping
 * that table by hand in app.js meant a second copy of the manifest that would
 * drift in silence, so the build writes it. */
{
  const rows = manifest.map((e) => {
    const d = e.viewBox.split(" ").map(Number);
    const m = (e.mobileViewBox || "").split(" ").map(Number);
    const notes = (e.notes || []).length;
    const value = `${d[2]}/${d[3]}|${m[2]}/${m[3]}|${notes}`;
    return `    ${JSON.stringify(e.id)}: ${JSON.stringify(value)},`;
  });
  const boxJs = `/* Generated by scripts/build-diagrams.mjs from assets/diagrams/manifest.json.
 * Do not edit by hand: run the generator, and it reproduces this file byte for
 * byte. Each value is "desktopW/desktopH|mobileW/mobileH|noteCount", so a page
 * can reserve the drawing's box before the file arrives. */
(function (g) {
  "use strict";
  g.NTSS_BOX = {
${rows.join("\n")}
  };
})(typeof window !== "undefined" ? window : globalThis);
`;
  writeFileSync(join(process.cwd(), "visual-lessons", "box.js"), boxJs, "utf8");
}
console.log("wrote", manifest.length, "diagrams");
