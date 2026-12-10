/* Sim: vectors in the plane — addition, dot product, angle, projection.
 * Geometry and numbers come from visual-engine/math.js. */
(function () {
  "use strict";
  const S = window.VL.svg, E = window.VL.engine, M = window.VL.math;

  E.register("vectors", function (host, api) {
    const W = 560, H = 460, ox = 280, oy = 240, unit = 34;
    let a = [3, 1], b = [1, 3], mode = "add";
    /* rotation mode: one annotation box 160x120 px centred on the origin.
       Its corners travel on a circle of radius hypot(80,60)=100 px, so the
       sides cannot change; only the axis-aligned box around it does. */
    const BW = 160, BH = 120, BDIAG = Math.hypot(BW / 2, BH / 2);
    let theta = 0;
    /* Steps of the addition picture, revealed one at a time by the motion
       layer: 0 axes only, 1 + a, 2 + b, 3 + parallelogram, 4 + the sum.
       A scene that is not being played shows everything at once. */
    const LAST = 4;
    /* Where each step starts in the spoken caption, in speech order. The
       motion layer moves to the step whose word is being spoken. */
    const MARKS = [{ at: "a", step: 1 }, { at: "b", step: 2 }, { at: "متوازي", step: 3 }, { at: "الأضلاع", step: 4 }];
    let step = LAST, motion = null;

    const root = document.createElement("div");
    root.style.cssText = "width:100%;display:grid;gap:12px";
    const chips = document.createElement("div");
    chips.className = "vl-chips"; chips.style.justifyContent = "center";
    const L = (ar, en) => (api.lang === "ar" ? ar : en);
    /* A pair of numbers in an Arabic line is reordered by the bidi algorithm
       ("(4 ,4)"): the comma and the space swap sides. An LTR isolate keeps the
       pair written the way the cards and the caption say it. */
    const pair = (v) => "\u2066(" + v.join(", ") + ")\u2069";
    /* Whole expressions, not just their numbers: in an Arabic sentence the
       bidi algorithm turns "a + b = (4, 4)" into "b = (4, 4) ,a". */
    const ltr = (t) => "\u2066" + t + "\u2069";
    chips.innerHTML = [["add", L("جمع a + b", "a + b")], ["dot", L("الضرب النقطي", "dot product")], ["angle", L("الزاوية", "angle")], ["rotate", L("الدوران", "rotation")]]
      .map(([k, l]) => '<button class="vl-chip" data-mode="' + k + '" aria-pressed="' + (k === mode) + '">' + l + "</button>").join("");
    const figWrap = document.createElement("div");
    figWrap.style.cssText = "display:flex;justify-content:center";
    const ctrls = document.createElement("div");
    ctrls.className = "vl-controls";
    ctrls.style.cssText = "max-width:460px;margin:0 auto;grid-template-columns:1fr 1fr;gap:10px";
    /* Each slider, its name and its value are one card: the value sits next to
       its own label, on the same side of the slider, so no value can be read
       against the neighbouring slider. */
    const field = (id, label, val) =>
      '<div class="vl-field" style="gap:6px;padding:8px 10px;border:1px solid var(--c-line);border-radius:10px;background:var(--c-surface-3)">' +
      '<div class="vl-field__top" style="justify-content:flex-start;gap:6px"><label for="v-' + id + '" style="font-family:var(--font-mono)">' + label + ' =</label><output id="v-' + id + 'o">' + val + "</output></div>" +
      '<input class="vl-range" id="v-' + id + '" type="range" min="-5" max="5" step="1" value="' + val + '"></div>';
    ctrls.innerHTML = field("ax", "a_x", 3) + field("ay", "a_y", 1) + field("bx", "b_x", 1) + field("by", "b_y", 3);
    const readouts = document.createElement("div");
    readouts.className = "vl-readouts"; readouts.style.justifyContent = "center";
    const thetaField = document.createElement("div");
    thetaField.className = "vl-field";
    thetaField.style.cssText = "grid-column:1 / -1";
    thetaField.innerHTML =
      '<div class="vl-field__top"><label for="v-theta">θ</label><output id="v-thetao">0°</output></div>' +
      '<input class="vl-range" id="v-theta" type="range" min="0" max="360" step="1" value="0" list="v-theta-ticks">' +
      '<datalist id="v-theta-ticks"><option value="0"></option><option value="90"></option><option value="180"></option><option value="270"></option><option value="360"></option></datalist>' +
      '<div style="display:flex;justify-content:space-between;font-size:11px;color:var(--c-ink-3);margin-top:2px;font-family:var(--font-mono)"><span>0</span><span>90</span><span>180</span><span>270</span><span>360</span></div>';
    thetaField.style.display = "none";
    ctrls.appendChild(thetaField);
    thetaField.querySelector("#v-theta").addEventListener("input", (e) => {
      theta = Number(e.target.value);
      thetaField.querySelector("#v-thetao").textContent = theta + "°";
      draw();
    });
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

    /* one source for the numbers: w, h and the ratio, so the caption, the
       readouts and the drawing cannot disagree */
    const bwAt = (deg) => { const r = (deg * Math.PI) / 180; return BW * Math.abs(Math.cos(r)) + BH * Math.abs(Math.sin(r)); };
    const bhAt = (deg) => { const r = (deg * Math.PI) / 180; return BW * Math.abs(Math.sin(r)) + BH * Math.abs(Math.cos(r)); };
    const ratio = (deg) => (bwAt(deg) * bhAt(deg)) / (BW * BH);

    /* Two canvases without redrawing the diagram twice: on a phone the same
       geometry is drawn inside a scaled group, so every label grows with the
       frame instead of shrinking to 5px at a 262px host. */
    let ro = null;
    function draw() {
      const compact = host.clientWidth > 0 && host.clientWidth < 380;
      /* The phone gets a smaller frame and a smaller unit, not a zoom: scaling
         the wide frame up cropped the vectors and their labels. Type is set
         1.25x on the phone and 1.35x on the wide frame, which the stylesheet
         caps at 360px tall (a 13-unit label came out at 10.2px there). */
      const W = compact ? 350 : 560, H = compact ? 300 : 460;
      const ox = W / 2, oy = H / 2, unit = compact ? 22 : 34;
      const fs = (n) => n * (compact ? 1.25 : 1.35);
      const svg = S.svg({ viewBox: `0 0 ${W} ${H}`, label: "vectors in the plane" });
      svg.classList.add("vl-figure");
      const layer = S.el("g", {});
      /* children go into the layer, which carries the compact scale */
      svg.appendChild(layer);
      layer.appendChild(S.defs({ ink: "var(--c-ink-3)", teal: "var(--c-teal)", blue: "var(--v-2)", gold: "var(--c-gold-600)", violet: "var(--v-4)" }));

      thetaField.style.display = mode === "rotate" ? "" : "none";
      ["ax", "ay", "bx", "by"].forEach((id) => { ctrls.querySelector("#v-" + id).disabled = mode === "rotate"; });

      /* grid */
      for (let i = -6; i <= 6; i++) {
        layer.appendChild(S.line(ox + i * unit, 20, ox + i * unit, H - 20, { stroke: i === 0 ? "var(--v-axis)" : "var(--v-grid)", "stroke-width": i === 0 ? 1.5 : 1 }));
        layer.appendChild(S.line(20, oy + i * unit, W - 20, oy + i * unit, { stroke: i === 0 ? "var(--v-axis)" : "var(--v-grid)", "stroke-width": i === 0 ? 1.5 : 1 }));
      }
      /* The grid is a unit grid; say so, or the squares are decoration. */
      /* The text box runs left to right and the Arabic words inside it keep
         their right-to-left order, so anchoring at x=16 puts the note in the
         empty bottom-left corner and leaves the corner stamp alone. */
      layer.appendChild(S.text(L("كل مربع = 1", "each square = 1"), { x: 16, y: H - 14, "font-size": fs(13), fill: "var(--c-ink-3)", "font-family": "var(--font-ui)" }));
      const P = (v) => [ox + v[0] * unit, oy - v[1] * unit];
      const drawVec = (v, color, label, dash) => {
        const [x, y] = P(v);
        layer.appendChild(S.line(ox, oy, x, y, { stroke: color, "stroke-width": 3.5, "stroke-linecap": "round", "stroke-dasharray": dash || null, "marker-end": "url(#vl-arrow-teal)" }));
        if (label) layer.appendChild(S.text(label, { x: x + (v[0] >= 0 ? 10 : -10), y: y + (v[1] >= 0 ? -10 : 16), "text-anchor": v[0] >= 0 ? "start" : "end", "font-size": fs(13), "font-weight": 900, fill: color, "font-family": "var(--font-mono)" }));
      };

      const sum = M.vAdd(a, b);
      const dot = M.vDot(a, b);
      const ang = M.vAngle(a, b);
      const proj = M.vProject(a, b);

      if (mode === "add") {
        if (step >= 1) drawVec(a, "var(--c-teal)", "a");
        if (step >= 2) drawVec(b, "var(--v-2)", "b");
        /* parallelogram */
        const [ax, ay] = P(a), [bx, by] = P(b), [sx, sy] = P(sum);
        if (step >= 3) {
          layer.appendChild(S.line(ax, ay, sx, sy, { stroke: "var(--v-2)", "stroke-width": 2, "stroke-dasharray": "6 5", opacity: .8 }));
          layer.appendChild(S.line(bx, by, sx, sy, { stroke: "var(--c-teal)", "stroke-width": 2, "stroke-dasharray": "6 5", opacity: .8 }));
        }
        if (step >= 4) {
          layer.appendChild(S.line(ox, oy, sx, sy, { stroke: "var(--v-3)", "stroke-width": 4, "stroke-linecap": "round", "marker-end": "url(#vl-arrow-gold)" }));
          layer.appendChild(S.text("a + b", { x: sx + 10, y: sy - 10, "font-size": fs(13), "font-weight": 900, fill: "var(--v-3)", "font-family": "var(--font-mono)" }));
        }
      } else if (mode === "dot") {
        drawVec(a, "var(--c-teal)", "a");
        drawVec(b, "var(--v-2)", "b");
        /* projection of a on b */
        const [px, py] = P(proj);
        layer.appendChild(S.line(px, py, P(a)[0], P(a)[1], { stroke: "var(--v-4)", "stroke-width": 1.5, "stroke-dasharray": "4 4" }));
        layer.appendChild(S.circle(px, py, 5, { fill: "var(--v-4)" }));
        layer.appendChild(S.text("proj", { x: px + 8, y: py + 16, "font-size": fs(11), "font-weight": 800, fill: "var(--v-4)", "font-family": "var(--font-mono)" }));
        layer.appendChild(S.rect(16, 16, 176, 30, { rx: 8, fill: "var(--c-surface-3)", stroke: "var(--c-line)" }));
        layer.appendChild(S.text("a·b = " + M.round(dot, 2), { x: 26, y: 36, "font-size": fs(13), "font-weight": 900, fill: "var(--c-ink)", "font-family": "var(--font-mono)" }));
      } else if (mode === "rotate") {
        const th = (theta * Math.PI) / 180, c = Math.cos(th), sn = Math.sin(th);
        const hw = BW / 2, hh = BH / 2;
        const corners = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => [x * c - y * sn, x * sn + y * c]);
        const scr = (v) => [ox + v[0], oy - v[1]];
        const bw = BW * Math.abs(c) + BH * Math.abs(sn);
        const bh = BW * Math.abs(sn) + BH * Math.abs(c);
        layer.appendChild(S.circle(ox, oy, BDIAG, { fill: "none", stroke: "var(--v-grid)", "stroke-width": 1.5, "stroke-dasharray": "3 5" }));
        layer.appendChild(S.text(L("مسار الركنة", "a corner's path"), { x: ox + BDIAG * 0.72, y: oy - BDIAG * 0.72 - 6, "font-size": fs(11), fill: "var(--c-ink-3)", "text-anchor": "middle" }));
        /* the box at theta = 0, faint, so the growth is a comparison */
        layer.appendChild(S.rect(ox - hw, oy - hh, BW, BH, { fill: "none", stroke: "var(--c-ink-3)", "stroke-width": 1, opacity: .35, "stroke-dasharray": "2 4" }));
        layer.appendChild(S.text(BW + " × " + BH, { x: ox - hw + 2, y: oy + hh + 15, "font-size": fs(11), fill: "var(--c-ink-3)", opacity: .75, "font-family": "var(--font-mono)" }));
        layer.appendChild(S.rect(ox - bw / 2, oy - bh / 2, bw, bh, { fill: "none", stroke: "var(--c-gold-600)", "stroke-width": 2, "stroke-dasharray": "6 5" }));
        layer.appendChild(S.text(M.round(bw, 0) + " × " + M.round(bh, 0), { x: ox + bw / 2 + 6, y: oy - bh / 2 - 6, "font-size": fs(11), "font-weight": 800, fill: "var(--c-gold-600)", "font-family": "var(--font-mono)" }));
        const poly = corners.map((v) => scr(v));
        layer.appendChild(S.path("M" + poly.map((q) => q[0] + "," + q[1]).join(" L") + " Z", { fill: "color-mix(in srgb, var(--c-teal) 12%, transparent)", stroke: "var(--c-teal)", "stroke-width": 3 }));
        layer.appendChild(S.circle(poly[1][0], poly[1][1], 5, { fill: "var(--v-4)" }));
        const t = 14, u1 = [c, -sn], u2 = [sn, c], p0 = poly[1];
        layer.appendChild(S.path("M" + (p0[0] - u1[0] * t) + "," + (p0[1] - u1[1] * t) + " L" + (p0[0] - u1[0] * t - u2[0] * t) + "," + (p0[1] - u1[1] * t - u2[1] * t) + " L" + (p0[0] - u2[0] * t) + "," + (p0[1] - u2[1] * t), { fill: "none", stroke: "var(--c-teal)", "stroke-width": 1.5, opacity: .8 }));
        /* area = WH + (W²+H²)/2 · sin 2θ, so the peak is at 45 and 135 for any W,H */
        const maxRatio = 1 + (BW * BW + BH * BH) / (2 * BW * BH);
        const isMax = Math.abs(theta - 45) < 1 || Math.abs(theta - 135) < 1;
        layer.appendChild(S.text(L("أقصى صندوق عند 45° و135°: " + M.round(maxRatio, 2) + "×", "widest box at 45° and 135°: " + M.round(maxRatio, 2) + "×"), { x: 16, y: 26, "font-size": fs(12), "font-weight": isMax ? 900 : 400, fill: isMax ? "var(--c-gold-600)" : "var(--c-ink-3)" }));
      } else {
        drawVec(a, "var(--c-teal)", "a");
        drawVec(b, "var(--v-2)", "b");
        const [ax, ay] = P(a), [bx, by] = P(b);
        const ra = Math.hypot(ax - ox, ay - oy), rb = Math.hypot(bx - ox, by - oy);
        const r = Math.min(ra, rb) * 0.42;
        const a1 = Math.atan2(ay - oy, ax - ox), a2 = Math.atan2(by - oy, bx - ox);
        const large = Math.abs(a1 - a2) > Math.PI ? 1 : 0;
        const sweep = a2 > a1 ? 1 : 0;
        layer.appendChild(S.path(`M${ox + r * Math.cos(a1)},${oy + r * Math.sin(a1)} A${r},${r} 0 ${large} ${sweep} ${ox + r * Math.cos(a2)},${oy + r * Math.sin(a2)}`,
          { fill: "none", stroke: "var(--c-gold-600)", "stroke-width": 3 }));
        layer.appendChild(S.text(isFinite(ang) ? M.round(ang, 1) + "°" : "—", { x: ox + r * 1.35, y: oy - r * 1.35, "font-size": fs(14), "font-weight": 900, fill: "var(--c-ink)", "font-family": "var(--font-mono)" }));
      }

      figWrap.innerHTML = ""; figWrap.appendChild(svg);

      /* One player per mounted sim: created on the first draw, kept across
         redraws, removed when the sim is destroyed or the mode changes. */
      const wantMotion = mode === "add";
      if (wantMotion && !motion && window.VL && window.VL.motion) {
        const holder = document.createElement("div");
        root.appendChild(holder);
        motion = window.VL.motion.player(holder, {
          lang: api.lang, count: LAST + 1, start: step,
          onStep: (i) => { step = i; draw(); },
        });
      } else if (!wantMotion && motion) {
        motion.destroy(); motion = null; step = LAST;
      }

      readouts.innerHTML = "";
      const add = (l, v) => { const d = document.createElement("div"); d.className = "vl-readout"; d.innerHTML = "<small>" + l + "</small><b>" + v + "</b>"; readouts.appendChild(d); };
      if (mode === "rotate") {
        const th = (theta * Math.PI) / 180;
        const bw = BW * Math.abs(Math.cos(th)) + BH * Math.abs(Math.sin(th));
        const bh = BW * Math.abs(Math.sin(th)) + BH * Math.abs(Math.cos(th));
        add("θ", theta + "°");
        add(L("العرض × الارتفاع", "w × h"), M.round(bw, 0) + " × " + M.round(bh, 0));
        add(L("المساحة", "area"), M.round(bw * bh, 0));
        add(L("× مقارنة بـ θ=0", "× vs θ=0"), M.round((bw * bh) / (BW * BH), 2));
        const line = document.createElement("p");
        line.className = "vl-note";
        line.style.gridColumn = "1 / -1";
        line.textContent = L("الطول ثابت والمساحة بتتغيّر: الدوران مش تحجيم.", "The sides stay the same; the box around it changes. Rotation is not a resize.");
        readouts.appendChild(line);
      } else {
      add("a", pair(a));
      add("b", pair(b));
      add("a + b", pair(sum));
      add("a · b", String(dot));
      add("|a|", M.round(M.vLen(a), 2));
      add(L("الزاوية", "angle"), isFinite(ang) ? M.round(ang, 1) + "°" : "—");
      }

      const capRotate = [
        "عند " + ltr("θ = " + theta + "°") + " الصندوق الموازي بقى " + ltr(M.round(bwAt(theta), 0) + " × " + M.round(bhAt(theta), 0)) + "، أي " + ltr(ratio(theta).toFixed(2) + "×") + " من مساحته الأصلية. الأضلاع نفسها ما اتغيّرتش.",
        "At θ = " + theta + "° the axis-aligned box is " + M.round(bwAt(theta), 0) + " × " + M.round(bhAt(theta), 0) + ", " + ratio(theta).toFixed(2) + "× of its original area. The sides themselves did not change.",
      ];
      const cap = mode === "rotate" ? capRotate : {
        add: ["جمع المتجهين: من طرف a نرسم b، والناتج هو القطر في متوازي الأضلاع. " + ltr("a + b = (" + sum.join(", ") + ")") + ".",
              "Vector addition: lay b at the tip of a; the sum is the diagonal of the parallelogram. a + b = (" + sum.join(", ") + ")."],
        dot: ["الضرب النقطي " + ltr("a·b = " + dot) + ". لو موجب فالمتجهان بينهم زاوية حادة، ولو صفر فمتعامدان، ولو سالب فالزاوية منفرجة.",
              "The dot product a·b = " + dot + ". Positive means an acute angle, zero means perpendicular, negative means obtuse."],
        angle: ["الزاوية بين المتجهين " + (isFinite(ang) ? ltr(M.round(ang, 1) + "°") : "غير معرّفة") + "، محسوبة من " + ltr("cos θ = (a·b) / (|a||b|)") + ".",
                "The angle between the vectors is " + (isFinite(ang) ? M.round(ang, 1) + "°" : "undefined") + ", computed from cos θ = (a·b) / (|a||b|)."],
      }[mode];
      api.caption(cap[0], cap[1]);
      /* Highlight follows the running narration when there is one; the timer
         stays the fallback for browsers with no speech. */
      if (motion && mode === "add") { motion.setSpeech(cap[0], MARKS); motion.follow(); }
    }
    draw();
    return { start() {}, pause() {}, reset() { a = [3, 1]; b = [1, 3]; mode = "add"; theta = 0; const ti = ctrls.querySelector("#v-theta"); if (ti) { ti.value = "0"; ctrls.querySelector("#v-thetao").textContent = "0°"; } draw(); }, destroy() { if (motion) { motion.destroy(); motion = null; } figWrap.innerHTML = ""; } };
  });
})();
