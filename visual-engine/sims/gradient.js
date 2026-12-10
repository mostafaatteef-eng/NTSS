/* Sim: gradient descent on f(w) = (w - 3)^2.
 * Every point is a real Euler step computed in visual-engine/math.js. The verdict
 * (converging / oscillating / diverging) comes from the numbers, not from styling. */
(function () {
  "use strict";
  const S = window.VL.svg, E = window.VL.engine, M = window.VL.math;

  const RATES = [0.05, 0.1, 0.9, 1.0, 1.05];
  const STEPS = 24;
  E.register("gradient", function (host, api) {
    const L = (ar, en) => (api.lang === "ar" ? ar : en);
    /* two canvases: the phone frame is narrower and taller, and every label is
       sized so it survives a 262px host */
    const VARIANTS = {
      wide: { W: 720, H: 380, padL: 56, padR: 30, baseY: 334, topY: 24, f: 13, dot: 9, xStep: 4, yTicks: [0, 20, 40, 60, 80] },
      compact: { W: 340, H: 420, padL: 44, padR: 16, baseY: 372, topY: 26, f: 16, dot: 8, xStep: 4, yTicks: [0, 40, 80] },
    };
    let lr = 0.1, k = 0;
    const run = () => M.gradientDescent({ w0: -2, target: 3, lr, steps: STEPS });

    const root = document.createElement("div");
    root.style.cssText = "width:100%;display:grid;gap:12px";
    const chips = document.createElement("div");
    chips.className = "vl-chips"; chips.style.justifyContent = "center";
    chips.innerHTML = RATES.map((r) => '<button class="vl-chip" data-lr="' + r + '" aria-pressed="' + (r === lr) + '">lr = ' + r + "</button>").join("");
    const figWrap = document.createElement("div");
    figWrap.style.cssText = "display:flex;justify-content:center";
    const readouts = document.createElement("div");
    readouts.className = "vl-readouts"; readouts.style.justifyContent = "center";
    /* the title says the learning rate decides the ending, so every rate is run
       to the same 24 steps and its distance from the minimum is printed: the
       claim becomes a column a student can compare, not a sentence. */
    const compare = document.createElement("div");
    compare.style.cssText = "max-width:520px;margin:0 auto;width:100%";
    root.append(chips, figWrap, readouts, compare);
    host.appendChild(root);
    /* .vl-table--sm lands on --fs-2xs, which is 11px at a 320px host: the
       comparison table gets one step up, inside the sim only */
    root.classList.add("vl-grad-tbl");
    const sizeFix = document.createElement("style");
    sizeFix.textContent = ".vl-grad-tbl .vl-table--sm,.vl-grad-tbl .vl-table--sm td,.vl-grad-tbl .vl-table--sm th,.vl-grad-tbl .vl-table--sm caption{font-size:12px}";
    root.appendChild(sizeFix);
    chips.addEventListener("click", (e) => {
      const b = e.target.closest("[data-lr]"); if (!b) return;
      lr = Number(b.dataset.lr); k = 0;
      [...chips.querySelectorAll("[data-lr]")].forEach((x) => x.setAttribute("aria-pressed", String(Number(x.dataset.lr) === lr)));
      draw();
    });

    let ro = null;
    function draw() {
      const compact = host.clientWidth > 0 && host.clientWidth < 380;
      const V = compact ? VARIANTS.compact : VARIANTS.wide;
      const W = V.W, H = V.H, F = V.f;
      const res = run();
      const rows = res.rows;
      const idx = Math.min(k, rows.length - 1);
      const cur = rows[idx];
      const wMin = -6, wMax = 12;
      const X = (w) => V.padL + ((M.clamp(w, wMin, wMax) - wMin) / (wMax - wMin)) * (W - V.padL - V.padR);
      const lossMax = Math.pow(9, 2);
      const Y = (l) => V.baseY - (Math.min(l, lossMax) / lossMax) * (V.baseY - V.topY);

      const svg = S.svg({ viewBox: `0 0 ${W} ${H}`, label: "loss curve with gradient descent steps" });
      svg.classList.add("vl-figure");
      /* axes */
      svg.appendChild(S.line(V.padL, V.baseY, W - V.padR, V.baseY, { stroke: "var(--v-axis)", "stroke-width": 1.5 }));
      svg.appendChild(S.line(V.padL, V.topY, V.padL, V.baseY, { stroke: "var(--v-axis)", "stroke-width": 1.5 }));
      /* ticks every 4 and the axis name above the line: at 3 the last two labels
         met at the right edge, and "w" landed on the last tick */
      for (let w = -4; w <= 12; w += V.xStep) {
        svg.appendChild(S.text(String(w), { x: X(w), y: V.baseY + F + 8, "text-anchor": "middle", "font-size": F, fill: "var(--v-axis)", "font-family": "var(--font-mono)" }));
      }
      /* the loss axis carries its own numbers: an unlabelled vertical axis reads
         as an oversight, not as a scale */
      V.yTicks.forEach((v) => {
        const y = Y(v);
        svg.appendChild(S.line(V.padL, y, W - V.padR, y, { stroke: "var(--v-grid)", "stroke-width": 1 }));
        svg.appendChild(S.text(String(v), { x: V.padL - 6, y: y + F * 0.35, "text-anchor": "end", "font-size": F, fill: "var(--v-axis)", "font-family": "var(--font-mono)" }));
      });
      svg.appendChild(S.biText("w", "w", { x: W - V.padR, y: V.baseY - 8, "text-anchor": "end", "font-size": F, "font-weight": 800, fill: "var(--v-axis)" }));
      /* the axis title sits at the top right: at the left it met the top tick label */
      svg.appendChild(S.biText("الخسارة f(w)", "loss f(w)", { x: W - V.padR, y: V.topY - 6, "text-anchor": "end", "font-size": F, "font-weight": 800, fill: "var(--v-axis)" }));

      /* curve */
      const pts = [];
      for (let w = wMin; w <= wMax; w += 0.08) pts.push(`${X(w)},${Y(Math.pow(w - 3, 2))}`);
      svg.appendChild(S.el("polyline", { points: pts.join(" "), fill: "none", stroke: "var(--c-teal)", "stroke-width": 2.5 }));
      svg.appendChild(S.circle(X(3), Y(0), 5, { fill: "var(--c-teal)" }));
      /* above the vertex, in the empty inside of the parabola: sitting beside the
         point put the label across the curve at both widths */
      svg.appendChild(S.biText("أقل خسارة", "minimum", { x: X(3), y: Y(0) - F * 2.6, "text-anchor": "middle", "font-size": F, "font-weight": 800, fill: "var(--c-teal)" }));

      /* path so far */
      const path = rows.slice(0, idx + 1).map((r) => `${X(r.w)},${Y(r.loss)}`).join(" ");
      if (idx > 0) svg.appendChild(S.el("polyline", { points: path, fill: "none", stroke: "var(--c-gold-600)", "stroke-width": 2, "stroke-dasharray": "5 4" }));
      rows.slice(0, idx + 1).forEach((r, i) => {
        if (i === 0) return;
        svg.appendChild(S.circle(X(r.w), Y(r.loss), 4, { fill: "var(--c-gold-600)", opacity: 0.55 }));
      });
      /* current point */
      svg.appendChild(S.circle(X(cur.w), Y(cur.loss), V.dot, { fill: "var(--c-ink)", stroke: "#fff", "stroke-width": 2.5 }));

      /* tangent slope indicator */
      const slope = cur.grad;
      const dx = 1.4;
      svg.appendChild(S.line(X(cur.w - dx), Y(cur.loss - slope * dx), X(cur.w + dx), Y(cur.loss + slope * dx), { stroke: "var(--c-critical)", "stroke-width": 2, "stroke-linecap": "round" }));
      const slopeRight = X(cur.w) > W * 0.62;
      /* the label follows the page language: an English-only caption in an
         Arabic scene is the same defect as an image-only legend */
      svg.appendChild(S.text(L("الميل = ", "slope = ") + "\u200E" + M.round(slope, 2), {
        /* past the end of the tangent, not beside the point: the tangent spans
           about 1.4 w-units either side and crossed the text at both widths */
        x: X(cur.w) + (slopeRight ? -V.f * 4.5 : V.f * 4.5), y: Y(cur.loss) + V.f * 0.5,
        "text-anchor": slopeRight ? "end" : "start",
        "font-size": F, "font-weight": 800, fill: "var(--c-critical)",
        "font-family": api.lang === "ar" ? "var(--font-ui)" : "var(--font-mono)",
      }));

      figWrap.innerHTML = ""; figWrap.appendChild(svg);

      readouts.innerHTML = "";
      const add = (l, v, s) => { const d = document.createElement("div"); d.className = "vl-readout"; if (s) d.dataset.state = s; d.innerHTML = "<small>" + l + "</small><b>" + v + "</b>"; readouts.appendChild(d); };
      add("step", String(cur.k));
      add("w", M.round(cur.w, 4));
      add("f(w)", M.round(cur.loss, 4));
      add("f'(w)", M.round(cur.grad, 4));
      add(L("السلوك", "verdict"), {
        converging: L("تقارب", "converging"),
        oscillating: L("تذبذب", "oscillating"),
        diverging: L("تباعد", "diverging"),
      }[res.verdict], res.verdict === "converging" ? "ok" : "bad");

      const stateAr = { converging: "بيقرّب من الحل", oscillating: "بيتنطط حوالين الحل", diverging: "بيتباعد" }[res.verdict];
      const stateEn = { converging: "moving toward the minimum", oscillating: "bouncing around the minimum", diverging: "moving away" }[res.verdict];
      compare.innerHTML = "";
      const ct = document.createElement("table");
      ct.className = "vl-table vl-table--sm";
      ct.setAttribute("dir", "ltr");
      ct.innerHTML = "<caption>" + L("الخمسة معدلات بعد " + STEPS + " خطوة", "all five rates after " + STEPS + " steps") + "</caption><thead><tr><th>lr</th><th>w</th><th>f(w)</th><th>|w − 3|</th><th>" + L("السلوك", "verdict") + "</th></tr></thead>";
      const ctb = document.createElement("tbody");
      RATES.forEach((r) => {
        const rr = M.gradientDescent({ w0: -2, target: 3, lr: r, steps: STEPS });
        const last = rr.rows[rr.rows.length - 1];
        const tr = document.createElement("tr");
        if (r === lr) tr.dataset.hit = "1";
        [r, M.round(last.w, 2), M.round(last.loss, 2), M.round(Math.abs(last.w - 3), 2), { converging: L("تقارب", "converging"), oscillating: L("تذبذب", "oscillating"), diverging: L("تباعد", "diverging") }[rr.verdict]].forEach((v) => {
          const td = document.createElement("td");
          td.textContent = v;
          if (typeof v === "number") td.className = "num";
          tr.appendChild(td);
        });
        ctb.appendChild(tr);
      });
      ct.appendChild(ctb);
      /* the stylesheet upper-cases th, which turns f(w) into F(W) and w into W —
         a different symbol in a maths scene. Keep the maths as written. */
      ct.querySelectorAll("th").forEach((th) => { th.style.textTransform = "none"; });
      const cw = document.createElement("div");
      cw.className = "vl-table-wrap";
      cw.appendChild(ct);
      compare.appendChild(cw);

      api.caption(
        "بمعدل تعلّم " + lr + ": الخطوة " + cur.k + " عند w = " + M.round(cur.w, 3) + " وf(w) = " + M.round(cur.loss, 3) + "، والميل " + M.round(cur.grad, 2) + ". السلوك: " + stateAr + ".",
        "At learning rate " + lr + ": step " + cur.k + " sits at w = " + M.round(cur.w, 3) + " with f(w) = " + M.round(cur.loss, 3) + " and slope " + M.round(cur.grad, 2) + ". Behaviour: " + stateEn + "."
      );
    }
    draw();
    if (typeof ResizeObserver === "function") { ro = new ResizeObserver(() => draw()); ro.observe(host); }
    return {
      start() {}, pause() {},
      step() { const n = run().rows.length; if (k < n - 1) { k++; draw(); } },
      back() { if (k > 0) { k--; draw(); } },
      reset() { k = 0; draw(); },
      get canStep() { return k < run().rows.length - 1; },
      get canBack() { return k > 0; },
      destroy() { if (ro) { ro.disconnect(); ro = null; } figWrap.innerHTML = ""; },
    };
  });
})();
