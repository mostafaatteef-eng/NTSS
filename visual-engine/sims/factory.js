/* Sim: an industrial AI line — sensors, quality inspection, monitoring.
 * The monitoring numbers come from VL.math.monitorModel, whose formulas are
 * printed under the panel. It is a teaching model with stated assumptions,
 * not a real cluster or a real factory. */
(function () {
  "use strict";
  const S = window.VL.svg, E = window.VL.engine, M = window.VL.math;

  E.register("factory", function (host, api) {
    const L = (ar, en) => (api.lang === "ar" ? ar : en);
    const W = 760, H = 440;
    let load = 0.45, leak = 0;

    const root = document.createElement("div");
    root.style.cssText = "width:100%;display:grid;gap:12px";
    const figWrap = document.createElement("div");
    figWrap.style.cssText = "display:flex;justify-content:center";
    const ctrls = document.createElement("div");
    ctrls.className = "vl-controls";
    ctrls.style.cssText = "max-width:520px;margin:0 auto;grid-template-columns:1fr 1fr;gap:12px;align-items:end";
    ctrls.innerHTML =
      '<div class="vl-field"><div class="vl-field__top"><label for="fx-load">' + L("حمل الطلبات (load)", "request load") + '</label><output id="fx-lo">45%</output></div><input class="vl-range" id="fx-load" type="range" min="0" max="100" step="1" value="45"></div>' +
      '<div class="vl-field"><label>' + L("ذاكرة بتتسرب", "memory leak") + '</label><div class="vl-chips" id="fx-leak"><button class="vl-chip" data-leak="0" aria-pressed="true">' + L("مفيش", "none") + '</button><button class="vl-chip" data-leak="20" aria-pressed="false">' + L("٢٠ دقيقة", "20 minutes") + '</button></div></div>';
    const note = document.createElement("p");
    note.className = "vl-formula";
    note.textContent = L(
      "نموذج تعليمي بافتراضات مكتوبة: CPU = 25 + 55×load، الذاكرة = 35 + 20×load + 2.2×دقائق التسريب، زمن الاستجابة = 80 + 260×load² + 11×دقائق التسريب مللي ثانية، ونسبة الأخطاء بتبدأ لما الذاكرة تعدّي 85%.",
      "Teaching model with stated assumptions: CPU = 25 + 55×load, memory = 35 + 20×load + 2.2×leak minutes, latency = 80 + 260×load² + 11×leak minutes ms, and the error rate starts once memory passes 85%."
    );
    /* Phase 06 asks for the data to be labelled for what it is: synthetic
       training numbers for the model, never measurements off a real plant. */
    const dataNote = document.createElement("p");
    dataNote.className = "vl-note";
    dataNote.textContent = L(
      "الأرقام دي بيانات تدريبية اصطناعية للنموذج، مش قياسات من مصنع حقيقي.",
      "These numbers are synthetic training data for the model, not measurements from a real factory."
    );
    root.append(figWrap, ctrls, dataNote, note);
    host.appendChild(root);

    ctrls.querySelector("#fx-load").addEventListener("input", (e) => {
      load = Number(e.target.value) / 100;
      ctrls.querySelector("#fx-lo").textContent = e.target.value + "%";
      draw();
    });
    ctrls.querySelector("#fx-leak").addEventListener("click", (e) => {
      const b = e.target.closest("[data-leak]"); if (!b) return;
      leak = Number(b.dataset.leak);
      [...ctrls.querySelectorAll("[data-leak]")].forEach((x) => x.setAttribute("aria-pressed", String(Number(x.dataset.leak) === leak)));
      draw();
    });

    function bar(svg, x, y, w, label, value, max, unit, color) {
      svg.appendChild(S.text(label, { x, y: y - 6, "font-size": 10, "font-weight": 800, fill: "var(--c-ink-3)", "font-family": "var(--font-mono)" }));
      svg.appendChild(S.rect(x, y, w, 9, { rx: 5, fill: "var(--c-surface-3)" }));
      const frac = Math.max(0.02, Math.min(1, value / max));
      svg.appendChild(S.rect(x, y, w * frac, 9, { rx: 5, fill: color }));
      svg.appendChild(S.text(value + unit, { x: x + w + 6, y: y + 8, "font-size": 10, "font-weight": 800, fill: "var(--c-ink-2)", "font-family": "var(--font-mono)" }));
    }

    /* Two canvases. At 262px the old 760-unit canvas turned a 9-unit label into
       3.1px, and the panel, the line and the pipeline all competed for the same
       row. The wide canvas keeps the line but sets every label at 18 units; the
       compact one drops the illustration and stacks the readings, the box and
       the pipeline, which lets every label be 16-17 units. */
    const VARIANTS = {
      wide: { W: 760, H: 434, f: { title: 18, label: 18, value: 18, card: 18 }, panel: { x: 380, w: 360 }, rows: [84, 124, 164, 204], box: { x: 380, y: 270, w: 360, h: 140 } },
      compact: { W: 340, H: 470, f: { title: 17, label: 16, value: 17, card: 16 }, panel: { x: 14, w: 312 }, rows: [70, 110, 150, 190], box: { x: 14, y: 228, w: 312, h: 130 } },
    };

    function draw() {
      const compact = host.clientWidth > 0 && host.clientWidth < 380;
      mode = compact;
      const V = compact ? VARIANTS.compact : VARIANTS.wide;
      const F = V.f, W = V.W, H = V.H;
      const m = M.monitorModel({ load, leakMinutes: leak });
      const svg = S.svg({ viewBox: `0 0 ${W} ${H}`, label: "production line with inspection and monitoring" });
      svg.classList.add("vl-figure");
      const mono = "var(--font-mono)";
      /* the mono face is for numbers and identifiers; Arabic words in it break
         their joins, so every Arabic label takes the UI face */
      const face = api.lang === "ar" ? "var(--font-ui)" : mono;

      const rowY = { cpu: V.rows[0], memory: V.rows[1], latency: V.rows[2], errors: V.rows[3] };
      const metrics = [
        ["cpu", "CPU %", m.cpu, 100, "%", m.cpu > 80],
        ["memory", L("الذاكرة %", "memory %"), m.mem, 100, "%", m.mem > 85],
        ["latency", L("الزمن ms", "latency ms"), m.latency, 600, "", m.latency > 260],
        ["errors", L("الأخطاء %", "error rate %"), m.errorRate, 40, "%", m.errorRate > 0],
      ];

      if (!compact) {
        svg.appendChild(S.rect(20, 150, 330, 16, { rx: 8, fill: "var(--c-beige)" }));
        for (let i = 0; i < 10; i++) svg.appendChild(S.line(36 + i * 33, 150, 48 + i * 33, 166, { stroke: "var(--c-surface)", "stroke-width": 2, opacity: .7 }));
        [0, 1, 2, 3].forEach((i) => {
          const x = 30 + i * 80, defect = i === 2;
          svg.appendChild(S.rect(x, 110, 64, 40, { rx: 6, fill: defect ? "var(--c-critical-100)" : "var(--c-surface)", stroke: defect ? "var(--c-critical)" : "var(--c-line-strong)", "stroke-width": defect ? 2.5 : 1.5 }));
          svg.appendChild(S.rect(x + 10, 122, 44, 18, { rx: 4, fill: defect ? "var(--c-critical)" : "var(--c-turquoise)", opacity: .85 }));
        });
        svg.appendChild(S.rect(140, 40, 84, 44, { rx: 8, fill: "var(--c-teal)" }));
        svg.appendChild(S.text("camera", { x: 182, y: 68, "text-anchor": "middle", "font-size": F.label, "font-weight": 800, fill: "#fff", "font-family": mono }));
        svg.appendChild(S.path("M182,84 L132,110 L232,110 Z", { fill: "var(--c-turquoise)", opacity: .18 }));
        svg.appendChild(S.text(L("فحص الجودة", "quality inspection"), { x: 182, y: 26, "text-anchor": "middle", "font-size": F.label, "font-weight": 800, fill: "var(--c-ink-3)" }));
        svg.appendChild(S.circle(300, 138, 9, { fill: "var(--c-gold)" }));
        svg.appendChild(S.text(L("حساس", "sensor"), { x: 30, y: 190, "font-size": F.label, "font-weight": 800, fill: "var(--c-ink-3)", "font-family": face }));
        svg.appendChild(S.text("temp 68.4°C", { x: 30, y: 216, "font-size": F.label, "font-weight": 800, fill: "var(--c-ink-2)", "font-family": mono }));
      }

      svg.appendChild(S.rect(V.panel.x, compact ? 16 : 24, V.panel.w, compact ? 204 : 240, { rx: 16, fill: "var(--c-surface-2)", stroke: "var(--c-line)" }));
      svg.appendChild(S.text(L("لوحة المراقبة", "monitoring"), { x: V.panel.x + (compact ? 14 : 18), y: compact ? 46 : 56, "font-size": F.title, "font-weight": 900, fill: "var(--c-teal)", "font-family": face }));

      const barX = V.panel.x + (compact ? 18 : 32), barW = compact ? 186 : 210, valX = barX + barW + 10;
      metrics.forEach(([key, label, value, max, unit, hot]) => {
        const y = rowY[key];
        svg.appendChild(S.text(label, { x: barX, y: y - 4, "font-size": F.label, "font-weight": 800, fill: "var(--c-ink-3)", "font-family": face }));
        svg.appendChild(S.rect(barX, y + 4, barW, 10, { rx: 5, fill: "var(--c-surface-3)" }));
        svg.appendChild(S.rect(barX, y + 4, barW * Math.max(0.02, Math.min(1, value / max)), 10, { rx: 5, fill: hot ? (key === "latency" ? "var(--c-caution)" : "var(--c-critical)") : "var(--c-turquoise)" }));
        svg.appendChild(S.text(value + unit, { x: valX, y: y + 14, "font-size": F.value, "font-weight": 800, fill: "var(--c-ink-2)", "font-family": mono }));
      });

      const outOfBand = [];
      if (m.errorRate > 0) outOfBand.push(["errors", m.errorRate + "%"]);
      if (m.latency > 260) outOfBand.push(["latency", m.latency + " ms"]);
      if (m.mem > 85) outOfBand.push(["memory", m.mem + "%"]);
      if (m.cpu > 80) outOfBand.push(["cpu", m.cpu + "%"]);
      const symptom = outOfBand.length ? outOfBand[0] : null;
      const causeKey = m.cause === "memory" ? "memory" : m.cause === "cpu" ? "cpu" : m.cause === "load" ? "latency" : null;
      const mx = compact ? 4 : 382;
      if (symptom) svg.appendChild(S.path("M" + (mx + 3) + "," + (rowY[symptom[0]] - 4) + " l3,8 h-6 z", { fill: "var(--c-ink)" }));
      if (causeKey) svg.appendChild(S.rect(mx + 12, rowY[causeKey] - 4, 8, 8, { rx: 0, fill: "var(--c-ink)" }));

      const causeAr = { none: "مفيش مشكلة", memory: "السبب الجذري: تسريب ذاكرة", cpu: "السبب الجذري: ضغط على المعالج", load: "السبب الجذري: حمل عالي" }[m.cause];
      const causeEn = { none: "no fault", memory: "root cause: memory leak", cpu: "root cause: CPU saturation", load: "root cause: high load" }[m.cause];
      const B = V.box;
      svg.appendChild(S.rect(B.x, B.y, B.w, B.h, { rx: 12, fill: m.cause === "none" ? "var(--c-positive-100)" : "var(--c-caution-100)", stroke: m.cause === "none" ? "var(--c-positive)" : "var(--c-caution)" }));
      const bx = B.x + 16;
      svg.appendChild(S.text(L("العَرَض", "symptom"), { x: bx, y: B.y + 28, "font-size": F.label, "font-weight": 900, fill: "var(--c-ink-3)", "font-family": face }));
      svg.appendChild(S.text(symptom ? "▲ " + symptom[1] : L("مفيش عَرَض ظاهر", "no symptom yet"), { x: bx, y: B.y + 58, "font-size": F.value, "font-weight": 800, fill: "var(--c-ink)", "font-family": symptom ? mono : face }));
      svg.appendChild(S.text(L("السبب", "cause"), { x: bx, y: B.y + 90, "font-size": F.label, "font-weight": 900, fill: "var(--c-ink-3)", "font-family": face }));
      const causeShort = L(
        { none: "مفيش عطل", memory: "تسريب ذاكرة", cpu: "المعالج مشغول", load: "حمل عالي" }[m.cause],
        { none: "no fault", memory: "memory leak", cpu: "CPU saturation", load: "high load" }[m.cause]
      );
      svg.appendChild(S.text(causeShort, { x: bx, y: B.y + 120, "font-size": F.value, "font-weight": 800, fill: m.cause === "none" ? "var(--c-positive)" : "var(--c-caution)", "font-family": face }));

      const steps = [["sensor", L("قراءة", "sensor")], ["collect", L("تجميع", "collect")], ["model", L("موديل", "model")], ["alert", L("تنبيه", "alert")]];
      const order = api.lang === "ar" ? steps.slice().reverse() : steps;
      if (compact) {
        /* two chained rows instead of a 2x2 grid: a grid loses the direction the
           pipeline is supposed to teach */
        const arrow = api.lang === "ar" ? " ← " : " → ";
        svg.appendChild(S.rect(14, 372, 312, 88, { rx: 10, fill: "var(--c-surface)", stroke: "var(--c-line-strong)" }));
        [steps[0][1] + arrow + steps[1][1], steps[2][1] + arrow + steps[3][1]].forEach((line, i) => {
          svg.appendChild(S.text(line, { x: 170, y: 406 + i * 32, "text-anchor": "middle", "font-size": F.card, "font-weight": 800, fill: "var(--c-ink-2)", "font-family": face }));
        });
      } else {
        /* a 6-unit gap drew a tick, not an arrow; the gap carries a glyph instead */
        const cw = 72, gap = 12;
        order.forEach((pair, i) => {
          const cx = 20 + i * (cw + gap);
          svg.appendChild(S.rect(cx, 260, cw, 52, { rx: 10, fill: "var(--c-surface)", stroke: "var(--c-line-strong)" }));
          svg.appendChild(S.text(pair[1], { x: cx + cw / 2, y: 292, "text-anchor": "middle", "font-size": F.card, "font-weight": 800, fill: "var(--c-ink-2)", "font-family": face }));
          if (i < order.length - 1) {
            svg.appendChild(S.text(api.lang === "ar" ? "←" : "→", { x: cx + cw + gap / 2, y: 292, "text-anchor": "middle", "font-size": F.card, "font-weight": 900, fill: "var(--c-ink-3)", "font-family": face }));
          }
        });
      }

      figWrap.innerHTML = ""; figWrap.appendChild(svg);
      api.caption(
        "الحمل " + Math.round(load * 100) + "%، " + (leak ? "وفيه تسريب ذاكرة شغّال من ٢٠ دقيقة" : "ومفيش تسريب ذاكرة") + ". زمن الاستجابة " + m.latency + " مللي، والمعالج " + m.cpu + "%. " + causeAr + ".",
        "Load " + Math.round(load * 100) + "%, " + (leak ? "with a memory leak running for 20 minutes" : "with no memory leak") + ". Latency " + m.latency + " ms, CPU " + m.cpu + "%. " + causeEn + "."
      );
    }
    let mode = host.clientWidth > 0 && host.clientWidth < 380;
    const ro = new ResizeObserver(() => {
      const now = host.clientWidth > 0 && host.clientWidth < 380;
      if (now !== mode) draw();
    });
    ro.observe(host);

    draw();
    return {
      start() {}, pause() {},
      reset() { load = 0.45; leak = 0; ctrls.querySelector("#fx-load").value = 45; ctrls.querySelector("#fx-lo").textContent = "45%"; [...ctrls.querySelectorAll("[data-leak]")].forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.leak === "0"))); draw(); },
      destroy() { ro.disconnect(); figWrap.innerHTML = ""; },
    };
  });
})();
