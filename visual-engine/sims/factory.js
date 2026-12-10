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
    root.append(figWrap, ctrls, note);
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

    function draw() {
      const m = M.monitorModel({ load, leakMinutes: leak });
      const svg = S.svg({ viewBox: `0 0 ${W} ${H}`, label: "production line with inspection and monitoring" });
      svg.classList.add("vl-figure");

      /* --- line --- */
      svg.appendChild(S.rect(20, 150, 430, 16, { rx: 8, fill: "var(--c-beige)" }));
      for (let i = 0; i < 12; i++) svg.appendChild(S.line(36 + i * 36, 150, 48 + i * 36, 166, { stroke: "var(--c-surface)", "stroke-width": 2, opacity: .7 }));
      const parts = [0, 1, 2, 3];
      parts.forEach((i) => {
        const x = 46 + i * 104, defect = i === 2;
        svg.appendChild(S.rect(x, 112, 62, 38, { rx: 6, fill: defect ? "var(--c-critical-100)" : "var(--c-surface)", stroke: defect ? "var(--c-critical)" : "var(--c-line-strong)", "stroke-width": defect ? 2.5 : 1.5 }));
        svg.appendChild(S.rect(x + 10, 122, 42, 18, { rx: 4, fill: defect ? "var(--c-critical)" : "var(--c-turquoise)", opacity: .85 }));
        if (defect) {
          svg.appendChild(S.rect(x - 4, 108, 70, 46, { rx: 4, fill: "none", stroke: "var(--c-critical)", "stroke-width": 2, "stroke-dasharray": "6 4" }));
          svg.appendChild(S.rect(x - 4, 88, 96, 18, { rx: 9, fill: "var(--c-critical)" }));
          svg.appendChild(S.text("defect 0.94", { x: x + 44, y: 101, "text-anchor": "middle", "font-size": 9.5, "font-weight": 900, fill: "#fff", "font-family": "var(--font-mono)" }));
        }
      });
      /* camera */
      svg.appendChild(S.rect(200, 30, 76, 40, { rx: 8, fill: "var(--c-teal)" }));
      svg.appendChild(S.text("camera", { x: 238, y: 55, "text-anchor": "middle", "font-size": 10, "font-weight": 800, fill: "#fff", "font-family": "var(--font-mono)" }));
      svg.appendChild(S.path("M238,70 L196,112 L280,112 Z", { fill: "var(--c-turquoise)", opacity: .18 }));
      svg.appendChild(S.biText("فحص الجودة", "quality inspection", { x: 238, y: 20, "text-anchor": "middle", "font-size": 10, "font-weight": 800, fill: "var(--c-ink-3)" }));

      /* sensors */
      svg.appendChild(S.circle(392, 138, 8, { fill: "var(--c-gold)" }));
      svg.appendChild(S.text("sensor", { x: 392, y: 196, "text-anchor": "middle", "font-size": 9.5, "font-weight": 800, fill: "var(--c-ink-3)", "font-family": "var(--font-mono)" }));
      svg.appendChild(S.text("temp 68.4°C", { x: 392, y: 210, "text-anchor": "middle", "font-size": 9.5, "font-weight": 800, fill: "var(--c-ink-2)", "font-family": "var(--font-mono)" }));

      /* --- monitoring panel --- */
      svg.appendChild(S.rect(470, 24, 272, 392, { rx: 16, fill: "var(--c-surface-2)", stroke: "var(--c-line)" }));
      svg.appendChild(S.biText("لوحة المراقبة", "monitoring", { x: 490, y: 50, "font-size": 11, "font-weight": 900, fill: "var(--c-teal)", "letter-spacing": .6 }));

      bar(svg, 500, 78, 190, "CPU %", m.cpu, 100, "%", m.cpu > 80 ? "var(--c-critical)" : "var(--c-turquoise)");
      bar(svg, 500, 116, 190, "memory %", m.mem, 100, "%", m.mem > 85 ? "var(--c-critical)" : "var(--c-turquoise)");
      bar(svg, 500, 154, 190, "latency ms", m.latency, 600, "", m.latency > 260 ? "var(--c-caution)" : "var(--c-turquoise)");
      bar(svg, 500, 192, 190, "error rate %", m.errorRate, 40, "%", m.errorRate > 0 ? "var(--c-critical)" : "var(--c-turquoise)");

      /* the symptom is read off the readings, not assumed: the first metric that
         leaves its healthy band, in a fixed order. The marker is a shape plus a
         word, so it does not depend on colour. */
      const rowY = { cpu: 78, memory: 116, latency: 154, errors: 192 };
      const outOfBand = [];
      if (m.errorRate > 0) outOfBand.push(["errors", m.errorRate + "%"]);
      if (m.latency > 260) outOfBand.push(["latency", m.latency + " ms"]);
      if (m.mem > 85) outOfBand.push(["memory", m.mem + "%"]);
      if (m.cpu > 80) outOfBand.push(["cpu", m.cpu + "%"]);
      const symptom = outOfBand.length ? outOfBand[0] : null;
      const causeKey = m.cause === "memory" ? "memory" : m.cause === "cpu" ? "cpu" : m.cause === "load" ? "latency" : null;
      /* two columns inside the panel (470..742): the triangle at 472-478 and the
         square at 484-492, six units apart, so a row that is both symptom and
         cause reads as two marks. They overlapped at x 472-484 before, and the
         gutter position put the triangle on the conveyor. */
      if (symptom) svg.appendChild(S.path("M475," + (rowY[symptom[0]] - 4) + " l3,8 h-6 z", { fill: "var(--c-ink)" }));
      /* rx: 0 is load-bearing: S.rect defaults to rx 10, and on an 8×8 box that
         rounds a square into a dot, which erases the shape distinction. */
      if (causeKey) svg.appendChild(S.rect(484, rowY[causeKey] - 4, 8, 8, { rx: 0, fill: "var(--c-ink)" }));

      /* symptom vs root cause */
      const causeAr = { none: "مفيش مشكلة", memory: "السبب الجذري: تسريب ذاكرة", cpu: "السبب الجذري: ضغط على المعالج", load: "السبب الجذري: حمل عالي" }[m.cause];
      const causeEn = { none: "no fault", memory: "root cause: memory leak", cpu: "root cause: CPU saturation", load: "root cause: high load" }[m.cause];
      const boxY = 236;
      svg.appendChild(S.rect(486, boxY, 240, 86, { rx: 12, fill: m.cause === "none" ? "var(--c-positive-100)" : "var(--c-caution-100)", stroke: m.cause === "none" ? "var(--c-positive)" : "var(--c-caution)" }));
      svg.appendChild(S.biText("العَرَض", "symptom", { x: 500, y: boxY + 22, "font-size": 9.5, "font-weight": 900, fill: "var(--c-ink-3)", "letter-spacing": .5 }));
      svg.appendChild(S.text(symptom ? "▲ " + symptom[1] : L("مفيش عَرَض ظاهر", "no symptom yet"), { x: 500, y: boxY + 40, "font-size": 11, "font-weight": 800, fill: "var(--c-ink)", "font-family": "var(--font-mono)" }));
      svg.appendChild(S.biText("السبب", "cause", { x: 500, y: boxY + 60, "font-size": 9.5, "font-weight": 900, fill: "var(--c-ink-3)", "letter-spacing": .5 }));
      const causeShort = L(
        { none: "مفيش عطل", memory: "تسريب ذاكرة", cpu: "المعالج مشغول", load: "حمل عالي" }[m.cause],
        { none: "no fault", memory: "memory leak", cpu: "CPU saturation", load: "high load" }[m.cause]
      );
      svg.appendChild(S.text(causeShort, { x: 500, y: boxY + 76, "font-size": 11, "font-weight": 800, fill: m.cause === "none" ? "var(--c-positive)" : "var(--c-caution)", "font-family": "var(--font-mono)" }));

      /* pipeline of the AI system: each card carries its own word, and in
         Arabic the flow runs right to left so the reading order matches the
         cards. A single caption line under four cards could not line up with
         them in both directions. */
      const steps = [["sensor", "قراءة"], ["collect", "تجميع"], ["model", "موديل"], ["alert", "تنبيه"]];
      const rtl = api.lang === "ar";
      const order = rtl ? steps.slice().reverse() : steps;
      order.forEach((pair, i) => {
        const x = 490 + i * 60;
        svg.appendChild(S.rect(x, 330, 54, 30, { rx: 8, fill: "var(--c-surface)", stroke: "var(--c-line-strong)" }));
        svg.appendChild(S.text(rtl ? pair[1] : pair[0], { x: x + 27, y: 350, "text-anchor": "middle", "font-size": 9, "font-weight": 800, fill: "var(--c-ink-2)", "font-family": rtl ? "var(--font-ui)" : "var(--font-mono)" }));
        if (i < order.length - 1) {
          const from = rtl ? x : x + 54, to = rtl ? x - 6 : x + 60;
          svg.appendChild(S.line(from, 345, to, 345, { stroke: "var(--c-line-strong)", "stroke-width": 2 }));
        }
      });

      figWrap.innerHTML = ""; figWrap.appendChild(svg);
      api.caption(
        "الحمل " + Math.round(load * 100) + "%، " + (leak ? "وفيه تسريب ذاكرة شغّال من ٢٠ دقيقة" : "ومفيش تسريب ذاكرة") + ". زمن الاستجابة " + m.latency + " مللي، والمعالج " + m.cpu + "%. " + causeAr + ".",
        "Load " + Math.round(load * 100) + "%, " + (leak ? "with a memory leak running for 20 minutes" : "with no memory leak") + ". Latency " + m.latency + " ms, CPU " + m.cpu + "%. " + causeEn + "."
      );
    }
    draw();
    return {
      start() {}, pause() {},
      reset() { load = 0.45; leak = 0; ctrls.querySelector("#fx-load").value = 45; ctrls.querySelector("#fx-lo").textContent = "45%"; [...ctrls.querySelectorAll("[data-leak]")].forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.leak === "0"))); draw(); },
      destroy() { figWrap.innerHTML = ""; },
    };
  });
})();
