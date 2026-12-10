/* Sim: python memory model — names point at objects.
 * One fixed program, traced by hand into four states. It is a simulation of this
 * example, not a Python runtime, and the panel says so. */
(function () {
  "use strict";
  const S = window.VL.svg, E = window.VL.engine;

  /* state after each step: objects created, and where each name points */
  const STATES = [
    { names: {}, objects: [], out: "" },
    { names: { x: 5 }, objects: [5], out: "" },
    { names: { x: 5, y: 5 }, objects: [5], out: "" },
    { names: { x: 6, y: 5 }, objects: [5, 6], out: "" },
    { names: { x: 6, y: 5 }, objects: [5, 6], out: "5" },
  ];

  /* every number in the words below is read out of the trace, so the code lines
     and the captions cannot drift from the state the figure draws */
  const V1 = STATES[1].names.x;
  const V2 = STATES[3].names.x;
  const YV = STATES[4].names.y;
  const OUT = STATES[4].out;
  const PROGRAM = [
    { code: "x = " + V1, ar: "الاسم x بقى يشاور على الكائن " + V1, en: "The name x now points at the object " + V1 },
    { code: "y = x", ar: "y يشاور على نفس الكائن — مفيش نسخة جديدة", en: "y points at the same object — nothing was copied" },
    { code: "x = x + 1", ar: "x + 1 بنى كائنًا جديدًا " + V2 + "، وx بقى يشاور عليه", en: "x + 1 built a new object " + V2 + "; x now points at it" },
    { code: "print(y)", ar: "y لسه يشاور على " + YV + " — عشان كده المخرجات " + OUT, en: "y still points at " + YV + " — so the output is " + OUT },
  ];

  E.register("memory", function (host, api) {
    const L = (ar, en) => (api.lang === "ar" ? ar : en);
    /* two canvases: at a 262px host the wide 760-unit frame shrank 11-unit type
       to under 4px, so the phone gets its own frame and its own type sizes */
    const VARIANTS = {
      wide: { W: 760, nameX: 50, nameW: 160, objX: 400, objW: 180, divider: 300, rowGap: 70, top: 80, fHead: 14, fName: 18, fVal: 22, fType: 13, typeSide: true },
      compact: { W: 340, nameX: 6, nameW: 126, objX: 184, objW: 120, divider: 162, rowGap: 92, top: 74, fHead: 16, fName: 18, fVal: 20, fType: 16, typeSide: false },
    };
    /* step 0 is the state before the program runs: the namespace is empty, and
       the caption says the thing the scene exists to say. Starting at 1 hid it
       behind the back button. */
    let step = 0;

    const root = document.createElement("div");
    root.className = "vl-sim vl-sim--memory";
    root.style.cssText = "width:100%;display:grid;gap:12px";
    const code = document.createElement("div");
    code.className = "vl-code";
    code.style.maxHeight = "none";
    const figWrap = document.createElement("div");
    figWrap.style.cssText = "width:100%;display:flex;justify-content:center";
    const readouts = document.createElement("div");
    readouts.className = "vl-readouts";
    readouts.style.justifyContent = "center";
    /* What this is, said on the page and not only in this comment: a traced
       example, not an interpreter running the student's code. */
    const disclosure = document.createElement("p");
    disclosure.className = "vl-note";
    disclosure.textContent = L(
      "ده تتبّع مثال واحد محسوب بالإيد خطوة بخطوة، مش مفسّر بايثون شغّال.",
      "This is one example traced by hand, step by step, not a running Python interpreter."
    );
    root.append(code, figWrap, readouts, disclosure);
    host.appendChild(root);

    const LINES = PROGRAM.map((p) => p.code);

    let ro = null;
    function draw() {
      const V = host.clientWidth > 0 && host.clientWidth < 380 ? VARIANTS.compact : VARIANTS.wide;
      const W = V.W;
      const st = STATES[step];
      /* The figure is only as tall as the rows it draws. A fixed 300-unit box
         left the bottom third of the stage empty on a phone. */
      const rows = Math.max(Object.keys(st.names).length, st.objects.length, 1);
      /* the phone puts the type tag under each box, so the last row needs room for it */
      const H = V.top + (rows - 1) * V.rowGap + (V.typeSide ? 46 : 74);
      /* the line the trace is currently on: 0 before the program starts */
      const active = step === 0 ? -1 : step - 1;
      code.innerHTML = LINES.map((ln, i) =>
        '<div class="vl-code__line"' + (i === active ? ' data-active="1"' : "") + '>' +
        '<span class="vl-code__n">' + (i + 1) + '</span><span class="vl-code__t">' + ln + "</span></div>"
      ).join("");
      const svg = S.svg({ viewBox: `0 0 ${W} ${H}`, label: "Python names and objects" });
      svg.classList.add("vl-figure");
      svg.appendChild(S.defs({ ink: "var(--c-teal)", gold: "var(--c-gold)" }));

      /* columns */
      const nameCx = V.nameX + V.nameW / 2, objCx = V.objX + V.objW / 2;
      /* the parenthetical only fits the wide frame; on the phone the header
         overflowed the left edge of the canvas */
      svg.appendChild(S.biText(V.typeSide ? "الأسماء (namespace)" : "الأسماء", V.typeSide ? "Names (namespace)" : "Names", { x: nameCx, y: 26, "text-anchor": "middle", "font-size": V.fHead, "font-weight": 800, fill: "var(--c-ink-3)" }));
      svg.appendChild(S.biText(V.typeSide ? "الكائنات (objects)" : "الكائنات", V.typeSide ? "Objects" : "Objects", { x: objCx, y: 26, "text-anchor": "middle", "font-size": V.fHead, "font-weight": 800, fill: "var(--c-ink-3)" }));
      svg.appendChild(S.line(V.divider, 40, V.divider, H - 20, { stroke: "var(--c-line)", "stroke-width": 1, "stroke-dasharray": "4 6" }));

      /* names */
      const nameKeys = Object.keys(st.names);
      const nameY = {};
      if (!nameKeys.length) {
        svg.appendChild(S.biText("فاضي", "empty", { x: nameCx, y: V.top + 10, "text-anchor": "middle", "font-size": V.fHead, fill: "var(--c-ink-3)" }));
      }
      nameKeys.forEach((k, i) => {
        const y = V.top + i * V.rowGap; nameY[k] = y;
        svg.appendChild(S.rect(V.nameX, y - 22, V.nameW, 44, { rx: 12, fill: "var(--c-surface-3)", stroke: "var(--c-line-strong)" }));
        svg.appendChild(S.text(k, { x: nameCx, y: y + V.fName * 0.36, "text-anchor": "middle", "font-size": V.fName, "font-weight": 800, fill: "var(--c-ink)", "font-family": "var(--font-mono)" }));
      });

      /* objects */
      st.objects.forEach((v, i) => {
        const y = V.top + i * V.rowGap;
        const isNew = step >= 3 && v === 6;
        svg.appendChild(S.rect(V.objX, y - 24, V.objW, 48, { rx: 12, fill: isNew ? "var(--c-gold-100)" : "var(--c-turquoise-100)", stroke: isNew ? "var(--c-gold-600)" : "var(--c-turquoise)" }));
        svg.appendChild(S.text(String(v), { x: objCx, y: y + V.fVal * 0.36, "text-anchor": "middle", "font-size": V.fVal, "font-weight": 900, fill: "var(--c-ink)", "font-family": "var(--font-mono)" }));
        /* the type tag sits beside the box when there is room, and under it on the phone */
        svg.appendChild(S.text("int", V.typeSide
          ? { x: V.objX + V.objW + 20, y: y + 5, "font-size": V.fType, "font-weight": 700, fill: "var(--c-ink-3)", "font-family": "var(--font-mono)" }
          : { x: objCx, y: y + 48, "text-anchor": "middle", "font-size": V.fType, "font-weight": 700, fill: "var(--c-ink-3)", "font-family": "var(--font-mono)" }));
      });

      /* name → object arrows */
      nameKeys.forEach((k) => {
        const target = st.objects.indexOf(st.names[k]);
        if (target < 0) return;
        const y1 = nameY[k], y2 = V.top + target * V.rowGap;
        svg.appendChild(S.arrow(V.nameX + V.nameW + 5, y1, V.objX - 4, y2, { stroke: "var(--c-teal)", width: 2.5, bow: 0.04 }));
      });

      figWrap.innerHTML = "";
      figWrap.appendChild(svg);

      readouts.innerHTML = "";
      const add = (label, value, state) => {
        const d = document.createElement("div");
        d.className = "vl-readout";
        if (state) d.dataset.state = state;
        d.innerHTML = "<small>" + label + "</small><b>" + value + "</b>";
        readouts.appendChild(d);
      };
      add("x", nameKeys.includes("x") ? st.names.x : "—");
      add("y", nameKeys.includes("y") ? st.names.y : "—");
      add("x is y", nameKeys.includes("y") ? (st.names.x === st.names.y && st.names.x !== undefined ? "True" : "False") : "—", step === 2 ? "ok" : "");
      /* the count is read off the state, so "x + 1 built a new object" is a
         number on screen and not only an arrow. */
      add(L("الكائنات", "objects"), st.objects.length);
      add("output", st.out || "—");

      api.caption(step === 0 ? "الاسم مش صندوق — الاسم لافتة بتشاور على كائن." : PROGRAM[step - 1].ar,
                  step === 0 ? "A name is not a box — it is a label that points at an object." : PROGRAM[step - 1].en);
    }

    if (typeof ResizeObserver === "function") { ro = new ResizeObserver(() => draw()); ro.observe(host); }
    function stepForward() { if (step < STATES.length - 1) { step++; draw(); } }
    function stepBack() { if (step > 0) { step--; draw(); } }
    draw();

    return {
      start() {}, pause() {}, reset() { step = 0; draw(); },
      step: stepForward, back: stepBack,
      get canBack() { return step > 0; },
      get canStep() { return step < STATES.length - 1; },
      destroy() { if (ro) { ro.disconnect(); ro = null; } figWrap.innerHTML = ""; },
    };
  });
})();
