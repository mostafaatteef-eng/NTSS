/* Sim: vectors in the plane — addition, dot product, angle, projection.
 * Geometry and numbers come from visual-engine/math.js. */
(function () {
  "use strict";
  const S = window.VL.svg, E = window.VL.engine, M = window.VL.math;

  E.register("vectors", function (host, api) {
    const W = 560, H = 460, ox = 280, oy = 240, unit = 34;
    let a = [3, 1], b = [1, 3], mode = "add";

    const root = document.createElement("div");
    root.style.cssText = "width:100%;display:grid;gap:12px";
    const chips = document.createElement("div");
    chips.className = "vl-chips"; chips.style.justifyContent = "center";
    const L = (ar, en) => (api.lang === "ar" ? ar : en);
    chips.innerHTML = [["add", L("جمع a + b", "a + b")], ["dot", L("الضرب النقطي", "dot product")], ["angle", L("الزاوية", "angle")]]
      .map(([k, l]) => '<button class="vl-chip" data-mode="' + k + '" aria-pressed="' + (k === mode) + '">' + l + "</button>").join("");
    const figWrap = document.createElement("div");
    figWrap.style.cssText = "display:flex;justify-content:center";
    const ctrls = document.createElement("div");
    ctrls.className = "vl-controls";
    ctrls.style.cssText = "max-width:460px;margin:0 auto;grid-template-columns:1fr 1fr;gap:10px";
    ctrls.innerHTML =
      '<div class="vl-field"><div class="vl-field__top"><label for="v-ax">aₓ</label><output id="v-axo">3</output></div><input class="vl-range" id="v-ax" type="range" min="-5" max="5" step="1" value="3"></div>' +
      '<div class="vl-field"><div class="vl-field__top"><label for="v-ay">a_y</label><output id="v-ayo">1</output></div><input class="vl-range" id="v-ay" type="range" min="-5" max="5" step="1" value="1"></div>' +
      '<div class="vl-field"><div class="vl-field__top"><label for="v-bx">bₓ</label><output id="v-bxo">1</output></div><input class="vl-range" id="v-bx" type="range" min="-5" max="5" step="1" value="1"></div>' +
      '<div class="vl-field"><div class="vl-field__top"><label for="v-by">b_y</label><output id="v-byo">3</output></div><input class="vl-range" id="v-by" type="range" min="-5" max="5" step="1" value="3"></div>';
    const readouts = document.createElement("div");
    readouts.className = "vl-readouts"; readouts.style.justifyContent = "center";
    root.append(chips, figWrap, ctrls, readouts);
    host.appendChild(root);

    chips.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-mode]"); if (!btn) return;
      mode = btn.dataset.mode;
      [...chips.querySelectorAll("[data-mode]")].forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.mode === mode)));
      draw();
    });
    ["ax", "ay", "bx", "by"].forEach((id) => {
      const inp = ctrls.querySelector("#v-" + id);
      inp.addEventListener("input", () => {
        const v = Number(inp.value);
        if (id === "ax") a = [v, a[1]]; if (id === "ay") a = [a[0], v];
        if (id === "bx") b = [v, b[1]]; if (id === "by") b = [b[0], v];
        ctrls.querySelector("#v-" + id + "o").textContent = v;
        draw();
      });
    });

    function draw() {
      const svg = S.svg({ viewBox: `0 0 ${W} ${H}`, label: "vectors in the plane" });
      svg.classList.add("vl-figure");
      svg.appendChild(S.defs({ ink: "var(--c-ink-3)", teal: "var(--c-teal)", blue: "var(--v-2)", gold: "var(--c-gold-600)", violet: "var(--v-4)" }));

      /* grid */
      for (let i = -6; i <= 6; i++) {
        svg.appendChild(S.line(ox + i * unit, 20, ox + i * unit, H - 20, { stroke: i === 0 ? "var(--v-axis)" : "var(--v-grid)", "stroke-width": i === 0 ? 1.5 : 1 }));
        svg.appendChild(S.line(20, oy + i * unit, W - 20, oy + i * unit, { stroke: i === 0 ? "var(--v-axis)" : "var(--v-grid)", "stroke-width": i === 0 ? 1.5 : 1 }));
      }
      const P = (v) => [ox + v[0] * unit, oy - v[1] * unit];
      const drawVec = (v, color, label, dash) => {
        const [x, y] = P(v);
        svg.appendChild(S.line(ox, oy, x, y, { stroke: color, "stroke-width": 3.5, "stroke-linecap": "round", "stroke-dasharray": dash || null, "marker-end": "url(#vl-arrow-teal)" }));
        if (label) svg.appendChild(S.text(label, { x: x + (v[0] >= 0 ? 10 : -10), y: y + (v[1] >= 0 ? -10 : 16), "text-anchor": v[0] >= 0 ? "start" : "end", "font-size": 13, "font-weight": 900, fill: color, "font-family": "var(--font-mono)" }));
      };

      const sum = M.vAdd(a, b);
      const dot = M.vDot(a, b);
      const ang = M.vAngle(a, b);
      const proj = M.vProject(a, b);

      if (mode === "add") {
        drawVec(a, "var(--c-teal)", "a");
        drawVec(b, "var(--v-2)", "b");
        /* parallelogram */
        const [ax, ay] = P(a), [bx, by] = P(b), [sx, sy] = P(sum);
        svg.appendChild(S.line(ax, ay, sx, sy, { stroke: "var(--v-2)", "stroke-width": 2, "stroke-dasharray": "6 5", opacity: .8 }));
        svg.appendChild(S.line(bx, by, sx, sy, { stroke: "var(--c-teal)", "stroke-width": 2, "stroke-dasharray": "6 5", opacity: .8 }));
        svg.appendChild(S.line(ox, oy, sx, sy, { stroke: "var(--v-3)", "stroke-width": 4, "stroke-linecap": "round", "marker-end": "url(#vl-arrow-gold)" }));
        svg.appendChild(S.text("a + b", { x: sx + 10, y: sy - 10, "font-size": 13, "font-weight": 900, fill: "var(--v-3)", "font-family": "var(--font-mono)" }));
      } else if (mode === "dot") {
        drawVec(a, "var(--c-teal)", "a");
        drawVec(b, "var(--v-2)", "b");
        /* projection of a on b */
        const [px, py] = P(proj);
        svg.appendChild(S.line(px, py, P(a)[0], P(a)[1], { stroke: "var(--v-4)", "stroke-width": 1.5, "stroke-dasharray": "4 4" }));
        svg.appendChild(S.circle(px, py, 5, { fill: "var(--v-4)" }));
        svg.appendChild(S.text("proj", { x: px + 8, y: py + 16, "font-size": 11, "font-weight": 800, fill: "var(--v-4)", "font-family": "var(--font-mono)" }));
        svg.appendChild(S.rect(16, 16, 176, 30, { rx: 8, fill: "var(--c-surface-3)", stroke: "var(--c-line)" }));
        svg.appendChild(S.text("a·b = " + M.round(dot, 2), { x: 26, y: 36, "font-size": 13, "font-weight": 900, fill: "var(--c-ink)", "font-family": "var(--font-mono)" }));
      } else {
        drawVec(a, "var(--c-teal)", "a");
        drawVec(b, "var(--v-2)", "b");
        const [ax, ay] = P(a), [bx, by] = P(b);
        const ra = Math.hypot(ax - ox, ay - oy), rb = Math.hypot(bx - ox, by - oy);
        const r = Math.min(ra, rb) * 0.42;
        const a1 = Math.atan2(ay - oy, ax - ox), a2 = Math.atan2(by - oy, bx - ox);
        const large = Math.abs(a1 - a2) > Math.PI ? 1 : 0;
        const sweep = a2 > a1 ? 1 : 0;
        svg.appendChild(S.path(`M${ox + r * Math.cos(a1)},${oy + r * Math.sin(a1)} A${r},${r} 0 ${large} ${sweep} ${ox + r * Math.cos(a2)},${oy + r * Math.sin(a2)}`,
          { fill: "none", stroke: "var(--c-gold-600)", "stroke-width": 3 }));
        svg.appendChild(S.text(isFinite(ang) ? M.round(ang, 1) + "°" : "—", { x: ox + r * 1.35, y: oy - r * 1.35, "font-size": 14, "font-weight": 900, fill: "var(--c-ink)", "font-family": "var(--font-mono)" }));
      }

      figWrap.innerHTML = ""; figWrap.appendChild(svg);

      readouts.innerHTML = "";
      const add = (l, v) => { const d = document.createElement("div"); d.className = "vl-readout"; d.innerHTML = "<small>" + l + "</small><b>" + v + "</b>"; readouts.appendChild(d); };
      add("a", "(" + a.join(", ") + ")");
      add("b", "(" + b.join(", ") + ")");
      add("a + b", "(" + sum.join(", ") + ")");
      add("a · b", String(dot));
      add("|a|", M.round(M.vLen(a), 2));
      add("angle", isFinite(ang) ? M.round(ang, 1) + "°" : "—");

      const cap = {
        add: ["جمع المتجهين: من طرف a نرسم b، والناتج هو القطر في متوازي الأضلاع. a + b = (" + sum.join(", ") + ").",
              "Vector addition: lay b at the tip of a; the sum is the diagonal of the parallelogram. a + b = (" + sum.join(", ") + ")."],
        dot: ["الضرب النقطي a·b = " + dot + ". لو موجب فالمتجهان بينهم زاوية حادة، ولو صفر فمتعامدان، ولو سالب فالزاوية منفرجة.",
              "The dot product a·b = " + dot + ". Positive means an acute angle, zero means perpendicular, negative means obtuse."],
        angle: ["الزاوية بين المتجهين " + (isFinite(ang) ? M.round(ang, 1) + "°" : "غير معرّفة") + "، محسوبة من cos θ = (a·b) / (|a||b|).",
                "The angle between the vectors is " + (isFinite(ang) ? M.round(ang, 1) + "°" : "undefined") + ", computed from cos θ = (a·b) / (|a||b|)."],
      }[mode];
      api.caption(cap[0], cap[1]);
    }
    draw();
    return { start() {}, pause() {}, reset() { a = [3, 1]; b = [1, 3]; mode = "add"; draw(); }, destroy() { figWrap.innerHTML = ""; } };
  });
})();
