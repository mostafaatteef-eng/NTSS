/* Sim: conditional statement as a path.
 * The condition is really evaluated in JavaScript for the chosen value; the
 * diagram then lights the branch the program takes. */
(function () {
  "use strict";
  const S = window.VL.svg, E = window.VL.engine;

  E.register("flow", function (host, api) {
    const L = (ar, en) => (ar && api.lang === "ar" ? ar : en);
    /* the threshold was typed in the diamond, in the test and in both captions;
       now it is one constant and every mention reads it. */
    const THRESH = 50;
    let score = 72;

    /* Two canvases, one code path: each layout is a table of boxes, arrows and
       type sizes. The wide one runs left to right; the phone one stacks start,
       condition and the two branches, because a 720-unit row cannot be read at
       262px. */
    const VARIANTS = {
      wide: {
        W: 720, H: 366,
        fStart: 14, fCond: 17, fBox: 13, fTF: 13, fTag: 13, fBadge: 13,
        start: { x: 40, y: 176, w: 120, h: 48, tx: 100, ty: 205 },
        badge: { x: 258, y: 58, w: 84, h: 30, tx: 300, ty: 84 },
        diamond: { cx: 300, cy: 200, dw: 190, dh: 96 },
        pass: { x: 560, y: 63, w: 128, h: 66, tx: 624, ty: 92 },
        fail: { x: 560, y: 271, w: 128, h: 66, tx: 624, ty: 300 },
        tT: { x: 396, y: 148, anchor: "start" },
        tF: { x: 396, y: 270, anchor: "start" },
        aIn: [160, 200, 206, 200],
        aPass: [395, 180, 554, 96],
        aFail: [395, 220, 554, 304],
        tagPass: [578, 116], tagFail: [578, 324],
      },
      compact: {
        W: 340, H: 306,
        fStart: 16, fCond: 18, fBox: 16, fTF: 16, fTag: 16, fBadge: 16,
        start: { x: 110, y: 6, w: 120, h: 40, tx: 170, ty: 31 },
        badge: { x: 4, y: 8, w: 100, h: 30, tx: 54, ty: 28 },
        diamond: { cx: 170, cy: 132, dw: 240, dh: 104 },
        pass: { x: 10, y: 214, w: 150, h: 74, tx: 85, ty: 242 },
        fail: { x: 180, y: 214, w: 150, h: 74, tx: 255, ty: 242 },
        tT: { x: 78, y: 200, anchor: "middle" },
        tF: { x: 262, y: 200, anchor: "middle" },
        aIn: [170, 46, 170, 79],
        aPass: [104, 178, 85, 210],
        aFail: [236, 178, 255, 210],
        tagPass: [26, 272], tagFail: [196, 272],
      },
    };

    const root = document.createElement("div");
    root.style.cssText = "width:100%;display:grid;gap:14px";
    const figWrap = document.createElement("div");
    figWrap.style.cssText = "display:flex;justify-content:center";
    const ctrls = document.createElement("div");
    ctrls.className = "vl-controls";
    ctrls.style.maxWidth = "460px";
    ctrls.style.margin = "0 auto";
    ctrls.innerHTML =
      '<div class="vl-field"><div class="vl-field__top"><label for="flow-score">score</label><output id="flow-out">' + score + "</output></div>" +
      '<input class="vl-range" id="flow-score" type="range" min="0" max="100" step="1" value="' + score + '"></div>';
    root.append(figWrap, ctrls);
    host.appendChild(root);

    const input = ctrls.querySelector("#flow-score");
    const out = ctrls.querySelector("#flow-out");
    input.addEventListener("input", () => { score = Number(input.value); out.textContent = score; draw(); });

    let ro = null;
    function draw() {
      const V = host.clientWidth > 0 && host.clientWidth < 380 ? VARIANTS.compact : VARIANTS.wide;
      const W = V.W, H = V.H;
      const pass = score >= THRESH;
      const svg = S.svg({ viewBox: `0 0 ${W} ${H}`, label: "if statement branch" });
      svg.classList.add("vl-figure");
      svg.appendChild(S.defs({ ink: "var(--c-ink-3)", ok: "var(--c-positive)", bad: "var(--c-critical)" }));

      /* start */
      svg.appendChild(S.rect(V.start.x, V.start.y, V.start.w, V.start.h, { rx: 24, fill: "var(--c-surface-3)", stroke: "var(--c-line-strong)" }));
      svg.appendChild(S.text("start", { x: V.start.tx, y: V.start.ty, "text-anchor": "middle", "font-size": V.fStart, "font-weight": 800, fill: "var(--c-ink-2)", "font-family": "var(--font-mono)" }));

      /* condition diamond */
      const { cx, cy, dw, dh } = V.diamond;
      svg.appendChild(S.path(`M${cx},${cy - dh / 2} L${cx + dw / 2},${cy} L${cx},${cy + dh / 2} L${cx - dw / 2},${cy} Z`,
        { fill: "var(--c-gold-100)", stroke: "var(--c-gold-600)", "stroke-width": 2 }));
      svg.appendChild(S.text("score >= " + THRESH, { x: cx, y: cy + V.fCond * 0.36, "text-anchor": "middle", "font-size": V.fCond, "font-weight": 800, fill: "var(--c-ink)", "font-family": "var(--font-mono)" }));
      svg.appendChild(S.arrow(V.aIn[0], V.aIn[1], V.aIn[2], V.aIn[3], { stroke: "var(--c-ink-3)" }));

      /* true / false branches: each box carries its own word inside it, because
         the figure is capped at 360px tall and a tag below the lower box was
         clipped. */
      const box = (b, label, on, colour) => {
        svg.appendChild(S.rect(b.x, b.y, b.w, b.h, { rx: 12, fill: on ? colour.fill : "var(--c-surface)", stroke: on ? colour.stroke : "var(--c-line)", "stroke-width": on ? 2.5 : 1.5 }));
        svg.appendChild(S.text(label, { x: b.tx, y: b.ty, "text-anchor": "middle", "font-size": V.fBox, "font-weight": 800, fill: on ? colour.stroke : "var(--c-ink-3)", "font-family": "var(--font-mono)" }));
      };
      box(V.pass, 'print("pass")', pass, { fill: "var(--c-positive-100)", stroke: "var(--c-positive)" });
      box(V.fail, 'print("fail")', !pass, { fill: "var(--c-critical-100)", stroke: "var(--c-critical)" });

      svg.appendChild(S.arrow(V.aPass[0], V.aPass[1], V.aPass[2], V.aPass[3], { stroke: pass ? "var(--c-positive)" : "var(--c-line-strong)", width: pass ? 3 : 1.6 }));
      svg.appendChild(S.arrow(V.aFail[0], V.aFail[1], V.aFail[2], V.aFail[3], { stroke: !pass ? "var(--c-critical)" : "var(--c-line-strong)", width: !pass ? 3 : 1.6 }));
      svg.appendChild(S.text("True", { x: V.tT.x, y: V.tT.y, "text-anchor": V.tT.anchor, "font-size": V.fTF, "font-weight": 800, fill: pass ? "var(--c-positive)" : "var(--c-ink-3)", "font-family": "var(--font-mono)" }));
      svg.appendChild(S.text("False", { x: V.tF.x, y: V.tF.y, "text-anchor": V.tF.anchor, "font-size": V.fTF, "font-weight": 800, fill: !pass ? "var(--c-critical)" : "var(--c-ink-3)", "font-family": "var(--font-mono)" }));

      /* the branch that runs says so in words and carries a filled triangle, so
         the reading does not depend on the colour of the box. */
      const tag = (p, on) => {
        const x = p[0], y = p[1];
        if (on) svg.appendChild(S.path("M" + x + "," + (y - 7) + " l9,7 h-9 z", { fill: "var(--c-ink)" }));
        svg.appendChild(S.text(on ? L("اتنفّذ", "ran") : L("مبيتنفّذش", "skipped"), { x: x + (on ? 13 : 0), y, "font-size": V.fTag, "font-weight": 800, fill: on ? "var(--c-ink)" : "var(--c-ink-3)", "font-family": api.lang === "ar" ? "var(--font-ui)" : "var(--font-mono)" }));
      };
      tag(V.tagPass, pass);
      tag(V.tagFail, !pass);

      /* value badge */
      svg.appendChild(S.rect(V.badge.x, V.badge.y, V.badge.w, V.badge.h, { rx: 15, fill: "var(--c-teal)" }));
      svg.appendChild(S.text("score = " + score, { x: V.badge.tx, y: V.badge.ty, "text-anchor": "middle", "font-size": V.fBadge, "font-weight": 800, fill: "#fff", "font-family": "var(--font-mono)" }));

      figWrap.innerHTML = "";
      figWrap.appendChild(svg);
      api.caption(
        pass ? "الشرط صحّ: " + score + " ≥ " + THRESH + "، فالمسار اللي اتنفّذ هو pass."
             : "الشرط غلط: " + score + " أصغر من " + THRESH + "، فالمسار اللي اتنفّذ هو fail.",
        pass ? "The condition is true: " + score + " ≥ " + THRESH + ", so the pass branch runs."
             : "The condition is false: " + score + " is below " + THRESH + ", so the fail branch runs."
      );
    }
    draw();
    if (typeof ResizeObserver === "function") { ro = new ResizeObserver(() => draw()); ro.observe(host); }
    return { start() {}, pause() {}, reset() { score = 72; input.value = 72; out.textContent = 72; draw(); }, destroy() { if (ro) { ro.disconnect(); ro = null; } figWrap.innerHTML = ""; } };
  });
})();
