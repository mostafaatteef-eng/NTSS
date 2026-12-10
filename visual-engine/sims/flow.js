/* Sim: conditional statement as a path.
 * The condition is really evaluated in JavaScript for the chosen value; the
 * diagram then lights the branch the program takes. */
(function () {
  "use strict";
  const S = window.VL.svg, E = window.VL.engine;

  E.register("flow", function (host, api) {
    const L = (ar, en) => (ar && api.lang === "ar" ? ar : en);
    const W = 720, H = 366;
    /* the threshold was typed in the diamond, in the test and in both captions;
       now it is one constant and every mention reads it. */
    const THRESH = 50;
    let score = 72;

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

    function draw() {
      const pass = score >= THRESH;
      const svg = S.svg({ viewBox: `0 0 ${W} ${H}`, label: "if statement branch" });
      svg.classList.add("vl-figure");
      svg.appendChild(S.defs({ ink: "var(--c-ink-3)", ok: "var(--c-positive)", bad: "var(--c-critical)" }));

      /* start */
      svg.appendChild(S.rect(40, 176, 120, 48, { rx: 24, fill: "var(--c-surface-3)", stroke: "var(--c-line-strong)" }));
      svg.appendChild(S.text("start", { x: 100, y: 205, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--c-ink-2)", "font-family": "var(--font-mono)" }));

      /* condition diamond */
      const cx = 300, cy = 200, dw = 190, dh = 96;
      svg.appendChild(S.path(`M${cx},${cy - dh / 2} L${cx + dw / 2},${cy} L${cx},${cy + dh / 2} L${cx - dw / 2},${cy} Z`,
        { fill: "var(--c-gold-100)", stroke: "var(--c-gold-600)", "stroke-width": 2 }));
      svg.appendChild(S.text("score >= " + THRESH, { x: cx, y: cy + 6, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "var(--c-ink)", "font-family": "var(--font-mono)" }));
      svg.appendChild(S.arrow(160, 200, cx - dw / 2 - 4, 200, { stroke: "var(--c-ink-3)" }));

      /* true / false branches */
      const bx = 560, ty = 96, fy = 304;
      /* each branch box carries its own word inside it: the figure is capped at
         360px tall by the stylesheet, so a tag below the lower box was clipped. */
      const BH = 66;
      svg.appendChild(S.rect(bx, ty - BH / 2, 128, BH, { rx: 12, fill: pass ? "var(--c-positive-100)" : "var(--c-surface)", stroke: pass ? "var(--c-positive)" : "var(--c-line)", "stroke-width": pass ? 2.5 : 1.5 }));
      svg.appendChild(S.text('print("pass")', { x: bx + 64, y: ty - 4, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: pass ? "var(--c-positive)" : "var(--c-ink-3)", "font-family": "var(--font-mono)" }));
      svg.appendChild(S.rect(bx, fy - BH / 2, 128, BH, { rx: 12, fill: !pass ? "var(--c-critical-100)" : "var(--c-surface)", stroke: !pass ? "var(--c-critical)" : "var(--c-line)", "stroke-width": !pass ? 2.5 : 1.5 }));
      svg.appendChild(S.text('print("fail")', { x: bx + 64, y: fy - 4, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: !pass ? "var(--c-critical)" : "var(--c-ink-3)", "font-family": "var(--font-mono)" }));

      svg.appendChild(S.arrow(cx + dw / 2, cy - 20, bx - 6, ty, { stroke: pass ? "var(--c-positive)" : "var(--c-line-strong)", width: pass ? 3 : 1.6 }));
      svg.appendChild(S.arrow(cx + dw / 2, cy + 20, bx - 6, fy, { stroke: !pass ? "var(--c-critical)" : "var(--c-line-strong)", width: !pass ? 3 : 1.6 }));
      /* the two labels sit clear of the arrows, and the stage is tall enough for
         the tag under the lower branch (it was clipped by the 366-unit box). */
      svg.appendChild(S.text("True", { x: cx + 96, y: cy - 52, "font-size": 12, "font-weight": 800, fill: pass ? "var(--c-positive)" : "var(--c-ink-3)", "font-family": "var(--font-mono)" }));
      svg.appendChild(S.text("False", { x: cx + 96, y: cy + 70, "font-size": 12, "font-weight": 800, fill: !pass ? "var(--c-critical)" : "var(--c-ink-3)", "font-family": "var(--font-mono)" }));

      /* the branch that runs says so in words and carries a filled triangle, so
         the reading does not depend on the colour of the box. */
      const tag = (x, y, on) => {
        if (on) svg.appendChild(S.path("M" + x + "," + (y - 7) + " l9,7 h-9 z", { fill: "var(--c-ink)" }));
        svg.appendChild(S.text(on ? L("اتنفّذ", "ran") : L("مبيتنفّذش", "skipped"), { x: x + (on ? 13 : 0), y, "font-size": 11, "font-weight": 800, fill: on ? "var(--c-ink)" : "var(--c-ink-3)" }));
      };
      tag(bx + 18, ty + 20, pass);
      tag(bx + 18, fy + 20, !pass);

      /* value badge */
      svg.appendChild(S.rect(cx - 42, cy - dh / 2 - 46, 84, 30, { rx: 15, fill: "var(--c-teal)" }));
      svg.appendChild(S.text("score = " + score, { x: cx, y: cy - dh / 2 - 26, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff", "font-family": "var(--font-mono)" }));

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
    return { start() {}, pause() {}, reset() { score = 72; input.value = 72; out.textContent = 72; draw(); }, destroy() { figWrap.innerHTML = ""; } };
  });
})();
