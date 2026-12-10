/* Sims: descriptive statistics (dot plot with a balance point) and a one-sample
 * z-test. All numbers come from visual-engine/math.js, which is unit-tested. */
(function () {
  "use strict";
  const S = window.VL.svg, E = window.VL.engine, M = window.VL.math;

  /* ---------- 1. mean as a balance point ---------- */
  E.register("stats-mean", function (host, api) {
    const L = (ar, en) => (api.lang === "ar" ? ar : en);
    const W = 720, H = 292;
    /* a pool of ratings, so the sample is a sample: n picks the first n-1 of
       them and the last one is the value under the slider. With n = 5 and the
       slider at 7 the data is exactly the [2,3,3,5,7] the lesson opens with. */
    const POOL = [2, 3, 3, 5, 4, 6, 5, 3, 7, 4, 6, 5, 3, 8, 5, 4, 6, 7, 5, 4, 6, 5, 8, 4, 5, 6, 3, 7, 5];
    let n = 5, outlier = 7, two = true, shift = 1;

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
    ctrls.innerHTML += '<div class="vl-field"><div class="vl-field__top"><label for="st-n">' + L("حجم العينة n", "sample size n") + '</label><output id="st-nv">5</output></div>' +
      '<input class="vl-range" id="st-n" type="range" min="3" max="30" step="1" value="5"></div>' +
      '<div class="vl-field"><div class="vl-field__top"><label for="st-two">' + L("قراءتين: قبل وبعد", "two readings: before and after") + '</label><output id="st-twov">' + L("مقفول", "off") + '</output></div>' +
      '<button class="vl-chip" id="st-two" type="button" aria-pressed="false">' + L("اعرض قراءتين", "show two readings") + '</button></div>' +
      '<div class="vl-field" id="st-shiftf" style="display:none"><div class="vl-field__top"><label for="st-shift">' + L("حركة الإصلاح", "the fix moves the rating by") + '</label><output id="st-shiftv">+1</output></div>' +
      '<input class="vl-range" id="st-shift" type="range" min="-3" max="3" step="0.5" value="1"></div>';
    const readouts = document.createElement("div");
    readouts.className = "vl-readouts";
    readouts.style.justifyContent = "center";
    root.append(figWrap, ctrls, readouts);
    host.appendChild(root);
    const input = ctrls.querySelector("#st-out"), outv = ctrls.querySelector("#st-outv");
    input.addEventListener("input", () => { outlier = Number(input.value); outv.textContent = outlier; draw(); });
    const nIn = ctrls.querySelector("#st-n"), nOut = ctrls.querySelector("#st-nv");
    nIn.addEventListener("input", () => { n = Number(nIn.value); nOut.textContent = n; draw(); });
    const twoBtn = ctrls.querySelector("#st-two"), twoOut = ctrls.querySelector("#st-twov"), shiftF = ctrls.querySelector("#st-shiftf");
    twoBtn.addEventListener("click", () => {
      two = !two;
      twoBtn.setAttribute("aria-pressed", String(two));
      twoOut.textContent = two ? L("مفتوح", "on") : L("مقفول", "off");
      shiftF.style.display = two ? "" : "none";
      draw();
    });
    const shiftIn = ctrls.querySelector("#st-shift"), shiftOut = ctrls.querySelector("#st-shiftv");
    shiftIn.addEventListener("input", () => { shift = Number(shiftIn.value); shiftOut.textContent = (shift > 0 ? "+" : "") + shift; draw(); });
    /* the pair is on when the scene opens, so a scene that needs two readings
       does not hide it behind a discovery step */
    twoBtn.setAttribute("aria-pressed", "true");
    twoOut.textContent = L("مفتوح", "on");
    shiftF.style.display = "";

    /* Two canvases: the wide one keeps the full axis and sets every label at 18
       units; the compact one thins the ticks to four and lets the plot run
       taller, which is what makes 16 units fit at 262px. */
    const VARIANTS = {
      wide: { W: 720, H: 340, padL: 64, padR: 24, axisY: 250, tick: 4, f: 18, dot: 9, stack: 26 },
      compact: { W: 340, H: 420, padL: 44, padR: 14, axisY: 300, tick: 8, f: 16, dot: 7, stack: 20 },
    };
    let mode = host.clientWidth > 0 && host.clientWidth < 380;

    function draw() {
      const compact = host.clientWidth > 0 && host.clientWidth < 380;
      mode = compact;
      const V = compact ? VARIANTS.compact : VARIANTS.wide;
      const W = V.W, H = V.H, F = V.f;
      const data = POOL.slice(0, Math.max(0, n - 1)).concat([outlier]);
      const m = M.mean(data), med = M.median(data), mo = M.mode(data), s = M.sd(data);
      const svg = S.svg({ viewBox: `0 0 ${W} ${H}`, label: "dot plot with mean and median" });
      svg.classList.add("vl-figure");
      /* the axis fits the data: a fixed 0..26 left two thirds of the frame empty
         and squeezed every dot into one corner of the phone canvas */
      const maxV = Math.max(...data, ...(two ? data.map((v) => Math.max(0, v + shift)) : []));
      const xMax = Math.max(8, Math.ceil((maxV + 1) / 4) * 4);
      const step = xMax <= 8 ? 2 : 4;
      const padL = V.padL, padR = V.padR, axisY = V.axisY;
      const X = (v) => padL + (v / xMax) * (W - padL - padR);
      const mono = "var(--font-mono)", face = api.lang === "ar" ? "var(--font-ui)" : mono;

      for (let v = 0; v <= xMax; v += step) {
        svg.appendChild(S.line(X(v), axisY - 180, X(v), axisY, { stroke: "var(--v-grid)", "stroke-width": 1 }));
        svg.appendChild(S.text(String(v), { x: X(v), y: axisY + F + 8, "text-anchor": "middle", "font-size": F, fill: "var(--v-axis)", "font-family": mono }));
      }
      svg.appendChild(S.line(padL, axisY, W - padR, axisY, { stroke: "var(--v-axis)", "stroke-width": 1.5 }));

      const after = two ? data.map((v) => Math.max(0, Math.min(xMax, v + shift))) : null;
      const dots = (vals, baseY, hollow) => {
        const st = {};
        vals.forEach((v) => {
          st[v] = (st[v] || 0) + 1;
          const y = baseY - (st[v] - 1) * V.stack;
          svg.appendChild(S.circle(X(v), y, hollow ? V.dot - 1 : V.dot, hollow
            ? { fill: "var(--c-surface)", stroke: "var(--v-2)", "stroke-width": 2 }
            : { fill: "var(--c-turquoise)", stroke: "#fff", "stroke-width": 2 }));
        });
      };
      const baseA = two ? axisY - 110 : axisY - 14;
      dots(data, baseA, false);
      if (after) {
        dots(after, axisY - 12, true);
        svg.appendChild(S.text(L("قبل", "before"), { x: 6, y: baseA + 6, "font-size": F, fill: "var(--c-ink-3)", "font-family": face }));
        svg.appendChild(S.text(L("بعد", "after"), { x: 6, y: axisY - 6, "font-size": F, fill: "var(--v-2)", "font-family": face }));
        const mB = M.mean(after);
        svg.appendChild(S.line(X(mB), axisY - 100, X(mB), axisY, { stroke: "var(--v-2)", "stroke-width": 2, "stroke-dasharray": "6 5" }));
        svg.appendChild(S.circle(X(mB), axisY, 6, { fill: "var(--v-2)", stroke: "#fff", "stroke-width": 2 }));
        svg.appendChild(S.text(L("بعد · المتوسط " + M.round(mB, 2), "after · mean " + M.round(mB, 2)), { x: W - padR, y: 56, "text-anchor": "end", "font-size": F, "font-weight": 800, fill: "var(--v-2)", "font-family": face }));
      }

      svg.appendChild(S.circle(X(m), axisY, 6, { fill: "var(--c-teal)", stroke: "#fff", "stroke-width": 2 }));
      svg.appendChild(S.line(X(m), axisY - 174, X(m), axisY + 24, { stroke: "var(--c-teal)", "stroke-width": 2, "stroke-dasharray": "6 5" }));
      if (two) {
        svg.appendChild(S.text(L("قبل · المتوسط " + M.round(m, 2), "before · mean " + M.round(m, 2)), { x: W - padR, y: 32, "text-anchor": "end", "font-size": F, "font-weight": 800, fill: "var(--c-teal)", "font-family": face }));
      } else {
        svg.appendChild(S.text(L("المتوسط " + M.round(m, 2), "mean " + M.round(m, 2)), { x: Math.min(Math.max(X(m), 60), W - 60), y: 32, "text-anchor": "middle", "font-size": F, "font-weight": 800, fill: "var(--c-teal)", "font-family": face }));
      }
      svg.appendChild(S.line(X(med), axisY - 168, X(med), axisY, { stroke: "var(--c-gold-600)", "stroke-width": 2, "stroke-dasharray": "2 4" }));
      svg.appendChild(S.path(`M${X(med)},${axisY - 8} l8,8 -8,8 -8,-8 z`, { fill: "var(--c-gold-600)" }));
      svg.appendChild(S.line(X(med), axisY + 8, X(med), axisY + F + 34, { stroke: "var(--c-gold-600)", "stroke-width": 1, "stroke-dasharray": "2 3", opacity: .8 }));
      svg.appendChild(S.text(L("الوسيط " + med, "median " + med), { x: Math.min(Math.max(X(med), 70), W - 70), y: axisY + F + 46, "text-anchor": "middle", "font-size": F, "font-weight": 800, fill: "var(--c-gold-600)", "font-family": face }));

      figWrap.innerHTML = ""; figWrap.appendChild(svg);

      readouts.innerHTML = "";
      const add = (l, v) => { const d = document.createElement("div"); d.className = "vl-readout"; d.innerHTML = "<small>" + l + "</small><b>" + v + "</b>"; readouts.appendChild(d); };
      add("n", data.length);
      add(L("المتوسط", "mean"), M.round(m, 2));
      add(L("الوسيط", "median"), med);
      add(L("المنوال", "mode"), mo === null ? L("لا يوجد", "none") : mo);
      add(L("الانحراف المعياري", "SD (n−1)"), M.round(s, 2));
      add(L("ميل عنصر واحد", "one item's pull"), M.round((outlier - m) / data.length, 2));
      let verdict = null;
      if (after) {
        const mB = M.mean(after), diff = mB - m;
        add(L("متوسط قبل", "mean before"), M.round(m, 2));
        add(L("متوسط بعد", "mean after"), M.round(mB, 2));
        add(L("الفرق", "difference"), (diff > 0 ? "+" : "") + M.round(diff, 2));
        verdict = Math.abs(diff) >= s
          ? L("الفرق " + M.round(diff, 2) + " أكبر من الانتشار " + M.round(s, 2) + "، فالقراءتين مختلفتين فعلًا.",
              "The difference of " + M.round(diff, 2) + " is larger than the spread of " + M.round(s, 2) + ", so the two readings really differ.")
          : L("الفرق " + M.round(diff, 2) + " أصغر من الانتشار " + M.round(s, 2) + "، فالإصلاح لسه مبيّنش فرق.",
              "The difference of " + M.round(diff, 2) + " is smaller than the spread of " + M.round(s, 2) + ", so the fix has not shown a difference yet.");
        const vd = document.createElement("p");
        vd.className = "vl-note";
        vd.style.gridColumn = "1 / -1";
        vd.style.fontWeight = "700";
        vd.textContent = verdict;
        readouts.appendChild(vd);
      }

      api.caption(
        verdict
          ? "نفس العينة (" + data.length + " قراءة) قبل وبعد. " + verdict
          : "القيمة " + outlier + " شدّت المتوسط لـ " + M.round(m, 2) + " لكن الوسيط فضل " + med + ". المتوسط بيتأثر بالقيم الشاذة، الوسيط أقل تأثرًا. وعلى عينة " + data.length + "، العنصر الواحد بيحرّك المتوسط بـ " + M.round((outlier - m) / data.length, 2) + ".",
        verdict
          ? "The same sample (" + data.length + " ratings) before and after. " + verdict
          : "The value " + outlier + " pulled the mean to " + M.round(m, 2) + " while the median stayed at " + med + ". The mean follows outliers; the median resists them. On a sample of " + data.length + ", one item moves the mean by " + M.round((outlier - m) / data.length, 2) + "."
      );
    }
    const ro = new ResizeObserver(() => {
      const now = host.clientWidth > 0 && host.clientWidth < 380;
      if (now !== mode) draw();
    });
    ro.observe(host);
    draw();
    return { start() {}, pause() {}, reset() { outlier = 7; n = 5; two = true; shift = 1; input.value = 7; outv.textContent = 7; nIn.value = "5"; nOut.textContent = "5"; twoBtn.setAttribute("aria-pressed", "true"); twoOut.textContent = L("مفتوح", "on"); shiftF.style.display = ""; shiftIn.value = "1"; shiftOut.textContent = "+1"; draw(); }, destroy() { ro.disconnect(); figWrap.innerHTML = ""; } };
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
      /* observed tail area: p is two-tailed, so both tails beyond |z| are
         shaded. Shading only the side the sample landed on drew half of the
         number the badge reports. */
      if (Math.abs(z) < 4) {
        const a = Math.abs(z);
        for (const side of [-1, 1]) {
          const pts = [];
          const from = side < 0 ? -4 : a, to = side < 0 ? -a : 4;
          for (let t = from; t <= to + 1e-9; t += 0.05) pts.push(`${X(t)},${Y(t)}`);
          pts.push(`${X(to)},${baseY}`, `${X(from)},${baseY}`);
          svg.appendChild(S.el("polygon", { points: pts.join(" "), fill: "var(--c-gold)", opacity: 0.55 }));
        }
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
        "H₀: μ = " + MU0 + "، σ = " + SIGMA + "، n = " + N + " فـ SE = " + M.round(SE, 2) + ". متوسط العينة " + xbar.toFixed(1) + " بيدي z = " + z.toFixed(2) + " و p = " + (p < 0.0001 ? "< 0.0001" : p.toFixed(4)) + "، وده " + (reject ? "أصغر" : "أكبر") + " من α = " + ALPHA + "، يعني " + (reject ? "بنرفض H₀." : "مش بنرفض H₀."),
        "H₀: μ = " + MU0 + ", σ = " + SIGMA + ", n = " + N + ", so SE = " + M.round(SE, 2) + ". A sample mean of " + xbar.toFixed(1) + " gives z = " + z.toFixed(2) + " and p = " + (p < 0.0001 ? "< 0.0001" : p.toFixed(4)) + ", which is " + (reject ? "below" : "above") + " α = " + ALPHA + ", so we " + (reject ? "reject H₀." : "do not reject H₀.")
      );
    }
    draw();
    return { start() {}, pause() {}, reset() { xbar = 106; input.value = 106; outv.textContent = "106.0"; draw(); }, destroy() { figWrap.innerHTML = ""; } };
  });
})();
