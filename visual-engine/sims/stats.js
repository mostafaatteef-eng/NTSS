/* Sims: descriptive statistics (dot plot with a balance point) and a one-sample
 * z-test. All numbers come from visual-engine/math.js, which is unit-tested. */
(function () {
  "use strict";
  const S = window.VL.svg, E = window.VL.engine, M = window.VL.math;

  /* ---------- 1. mean as a balance point ---------- */
  E.register("stats-mean", function (host, api) {
    const L = (ar, en) => (api.lang === "ar" ? ar : en);
    const W = 720, H = 292;
    const BASE = [2, 3, 3, 5, 7];
    let outlier = 7;

    const root = document.createElement("div");
    root.style.cssText = "width:100%;display:grid;gap:14px";
    const figWrap = document.createElement("div");
    figWrap.style.cssText = "display:flex;justify-content:center";
    const ctrls = document.createElement("div");
    ctrls.className = "vl-controls";
    ctrls.style.maxWidth = "440px";
    ctrls.style.margin = "0 auto";
    ctrls.innerHTML = '<div class="vl-field"><div class="vl-field__top"><label for="st-out">' + L("أعلى قيمة (outlier)", "highest value (outlier)") + '</label><output id="st-outv">7</output></div>' +
      '<input class="vl-range" id="st-out" type="range" min="7" max="24" step="1" value="7"></div>';
    const readouts = document.createElement("div");
    readouts.className = "vl-readouts";
    readouts.style.justifyContent = "center";
    root.append(figWrap, ctrls, readouts);
    host.appendChild(root);
    const input = ctrls.querySelector("#st-out"), outv = ctrls.querySelector("#st-outv");
    input.addEventListener("input", () => { outlier = Number(input.value); outv.textContent = outlier; draw(); });

    function draw() {
      const data = [2, 3, 3, 5, outlier];
      const m = M.mean(data), med = M.median(data), mo = M.mode(data), s = M.sd(data);
      const svg = S.svg({ viewBox: `0 0 ${W} ${H}`, label: "dot plot with mean and median" });
      svg.classList.add("vl-figure");
      const padL = 48, padR = 24, axisY = 220, xMax = 26;
      const X = (v) => padL + (v / xMax) * (W - padL - padR);

      /* grid + axis */
      for (let v = 0; v <= xMax; v += 2) {
        svg.appendChild(S.line(X(v), 40, X(v), axisY, { stroke: "var(--v-grid)", "stroke-width": 1 }));
        svg.appendChild(S.text(String(v), { x: X(v), y: axisY + 20, "text-anchor": "middle", "font-size": 12, fill: "var(--v-axis)", "font-family": "var(--font-mono)" }));
      }
      svg.appendChild(S.line(padL, axisY, W - padR, axisY, { stroke: "var(--v-axis)", "stroke-width": 1.5 }));

      /* dots stacked */
      const stack = {};
      data.forEach((v) => {
        stack[v] = (stack[v] || 0) + 1;
        const y = axisY - 12 - (stack[v] - 1) * 26;
        svg.appendChild(S.circle(X(v), y, 9, { fill: "var(--c-turquoise)", stroke: "#fff", "stroke-width": 2 }));
      });

      /* mean as a balance triangle under the axis */
      svg.appendChild(S.path(`M${X(m)},${axisY + 26} l9,16 h-18 z`, { fill: "var(--c-teal)" }));
      svg.appendChild(S.line(X(m), 46, X(m), axisY + 24, { stroke: "var(--c-teal)", "stroke-width": 2, "stroke-dasharray": "6 5" }));
      svg.appendChild(S.biText("المتوسط", "mean", { x: X(m), y: 34, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--c-teal)" }));
      /* median marker */
      svg.appendChild(S.line(X(med), 52, X(med), axisY, { stroke: "var(--c-gold-600)", "stroke-width": 2, "stroke-dasharray": "2 4" }));
      svg.appendChild(S.biText("الوسيط", "median", { x: X(med), y: 64, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--c-gold-600)" }));

      figWrap.innerHTML = ""; figWrap.appendChild(svg);

      readouts.innerHTML = "";
      const add = (l, v) => { const d = document.createElement("div"); d.className = "vl-readout"; d.innerHTML = "<small>" + l + "</small><b>" + v + "</b>"; readouts.appendChild(d); };
      add("n", data.length);
      add(L("المتوسط", "mean"), M.round(m, 2));
      add(L("الوسيط", "median"), med);
      add(L("المنوال", "mode"), mo === null ? L("لا يوجد", "none") : mo);
      add(L("الانحراف المعياري", "SD (n−1)"), M.round(s, 2));

      api.caption(
        "القيمة " + outlier + " شدّت المتوسط لـ " + M.round(m, 2) + " لكن الوسيط فضل " + med + ". المتوسط بيتأثر بالقيم الشاذة، الوسيط أقل تأثرًا.",
        "The value " + outlier + " pulled the mean to " + M.round(m, 2) + " while the median stayed at " + med + ". The mean follows outliers; the median resists them."
      );
    }
    draw();
    return { start() {}, pause() {}, reset() { outlier = 7; input.value = 7; outv.textContent = 7; draw(); }, destroy() { figWrap.innerHTML = ""; } };
  });

  /* ---------- 2. one-sample z-test ---------- */
  E.register("stats-test", function (host, api) {
    const L = (ar, en) => (api.lang === "ar" ? ar : en);
    const W = 720, H = 300;
    const MU0 = 100, SIGMA = 15, N = 25, ALPHA = 0.05;
    const SE = SIGMA / Math.sqrt(N);            /* 3 */
    const ZCRIT = 1.959964;                      /* two-tailed, alpha = 0.05 */
    let xbar = 106;

    const root = document.createElement("div");
    root.style.cssText = "width:100%;display:grid;gap:14px";
    const figWrap = document.createElement("div");
    figWrap.style.cssText = "display:flex;justify-content:center";
    const ctrls = document.createElement("div");
    ctrls.className = "vl-controls";
    ctrls.style.maxWidth = "460px";
    ctrls.style.margin = "0 auto";
    ctrls.innerHTML = '<div class="vl-field"><div class="vl-field__top"><label for="zt-x">' + L("متوسط العينة x̄", "sample mean x̄") + '</label><output id="zt-out">106.0</output></div>' +
      '<input class="vl-range" id="zt-x" type="range" min="90" max="110" step="0.5" value="106"></div>';
    const readouts = document.createElement("div");
    readouts.className = "vl-readouts";
    readouts.style.justifyContent = "center";
    root.append(figWrap, ctrls, readouts);
    host.appendChild(root);
    const input = ctrls.querySelector("#zt-x"), outv = ctrls.querySelector("#zt-out");
    input.addEventListener("input", () => { xbar = Number(input.value); outv.textContent = xbar.toFixed(1); draw(); });

    function draw() {
      const z = (xbar - MU0) / SE;
      const p = M.twoTailedP(z);
      const reject = p < ALPHA;
      const svg = S.svg({ viewBox: `0 0 ${W} ${H}`, label: "sampling distribution with rejection regions" });
      svg.classList.add("vl-figure");
      const padL = 24, padR = 24, baseY = 250, topY = 40;
      const zMin = -4, zMax = 4;
      const X = (t) => padL + ((t - zMin) / (zMax - zMin)) * (W - padL - padR);
      const peak = M.normalPdf(0, 0, 1);
      const Y = (t) => baseY - (M.normalPdf(t, 0, 1) / peak) * (baseY - topY);

      /* rejection regions (two tails beyond ±zcrit) */
      for (const side of [-1, 1]) {
        const pts = [];
        const from = side < 0 ? -4 : ZCRIT, to = side < 0 ? -ZCRIT : 4;
        for (let t = from; t <= to + 1e-9; t += 0.05) pts.push(`${X(t)},${Y(t)}`);
        pts.push(`${X(to)},${baseY}`, `${X(from)},${baseY}`);
        svg.appendChild(S.el("polygon", { points: pts.join(" "), fill: "var(--c-critical)", opacity: 0.16 }));
      }
      /* observed tail area */
      if (Math.abs(z) < 4) {
        const pts = [];
        const side = z < 0 ? -1 : 1;
        const from = side < 0 ? -4 : z, to = side < 0 ? z : 4;
        for (let t = from; t <= to + 1e-9; t += 0.05) pts.push(`${X(t)},${Y(t)}`);
        pts.push(`${X(to)},${baseY}`, `${X(from)},${baseY}`);
        svg.appendChild(S.el("polygon", { points: pts.join(" "), fill: "var(--c-gold)", opacity: 0.55 }));
      }

      /* curve */
      const curve = [];
      for (let t = zMin; t <= zMax; t += 0.02) curve.push(`${X(t)},${Y(t)}`);
      svg.appendChild(S.el("polyline", { points: curve.join(" "), fill: "none", stroke: "var(--c-teal)", "stroke-width": 2.5 }));

      /* axis */
      svg.appendChild(S.line(padL, baseY, W - padR, baseY, { stroke: "var(--v-axis)", "stroke-width": 1.5 }));
      for (let t = -3; t <= 3; t++) {
        svg.appendChild(S.line(X(t), baseY, X(t), baseY + 5, { stroke: "var(--v-axis)" }));
        svg.appendChild(S.text(String(t), { x: X(t), y: baseY + 19, "text-anchor": "middle", "font-size": 12, fill: "var(--v-axis)", "font-family": "var(--font-mono)" }));
      }
      svg.appendChild(S.biText("قيم z", "z values", { x: W - padR, y: baseY + 34, "text-anchor": "end", "font-size": 12, fill: "var(--v-axis)" }));

      /* critical lines */
      for (const side of [-1, 1]) {
        svg.appendChild(S.line(X(side * ZCRIT), baseY, X(side * ZCRIT), Y(side * ZCRIT) - 6, { stroke: "var(--c-critical)", "stroke-width": 1.5, "stroke-dasharray": "4 4" }));
      }
      svg.appendChild(S.text("−1.96", { x: X(-ZCRIT), y: baseY - 10, "text-anchor": "end", "font-size": 10, "font-weight": 800, fill: "var(--c-critical)", "font-family": "var(--font-mono)" }));
      svg.appendChild(S.text("+1.96", { x: X(ZCRIT), y: baseY - 10, "font-size": 10, "font-weight": 800, fill: "var(--c-critical)", "font-family": "var(--font-mono)" }));

      /* observed z */
      const zx = X(M.clamp(z, -3.95, 3.95));
      svg.appendChild(S.line(zx, baseY, zx, topY + 10, { stroke: "var(--c-ink)", "stroke-width": 2 }));
      svg.appendChild(S.rect(zx - 34, topY - 4, 68, 24, { rx: 12, fill: "var(--c-ink)" }));
      svg.appendChild(S.text("z = " + z.toFixed(2), { x: zx, y: topY + 12, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#fff", "font-family": "var(--font-mono)" }));

      figWrap.innerHTML = ""; figWrap.appendChild(svg);

      readouts.innerHTML = "";
      const add = (l, v, s) => { const d = document.createElement("div"); d.className = "vl-readout"; if (s) d.dataset.state = s; d.innerHTML = "<small>" + l + "</small><b>" + v + "</b>"; readouts.appendChild(d); };
      add(L("الخطأ المعياري", "SE = σ/√n"), SE.toFixed(2));
      add("z", z.toFixed(2));
      add(L("p (ذيلين)", "p (two-tailed)"), p < 0.0001 ? "< 0.0001" : p.toFixed(4), reject ? "bad" : "ok");
      add(L("القرار", "decision"), reject ? L("ارفض H₀", "reject H₀") : L("لا ترفض H₀", "do not reject H₀"), reject ? "bad" : "ok");

      api.caption(
        "H₀: μ = 100، σ = 15، n = 25 فـ SE = 3. متوسط العينة " + xbar.toFixed(1) + " بيدي z = " + z.toFixed(2) + " و p = " + (p < 0.0001 ? "< 0.0001" : p.toFixed(4)) + "، وده " + (reject ? "أصغر" : "أكبر") + " من α = 0.05، يعني " + (reject ? "بنرفض H₀." : "مش بنرفض H₀."),
        "H₀: μ = 100, σ = 15, n = 25, so SE = 3. A sample mean of " + xbar.toFixed(1) + " gives z = " + z.toFixed(2) + " and p = " + (p < 0.0001 ? "< 0.0001" : p.toFixed(4)) + ", which is " + (reject ? "below" : "above") + " α = 0.05, so we " + (reject ? "reject H₀." : "do not reject H₀.")
      );
    }
    draw();
    return { start() {}, pause() {}, reset() { xbar = 106; input.value = 106; outv.textContent = "106.0"; draw(); }, destroy() { figWrap.innerHTML = ""; } };
  });
})();
