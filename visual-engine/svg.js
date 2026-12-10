/* EBDA Visual Engine — SVG helpers.
 * Tiny, dependency-free builders. Every visual in the engine is native SVG so it
 * scales, prints, respects the design tokens and costs no extra bytes at runtime.
 */
(function (global) {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const uid = (() => { let n = 0; return (p) => (p || "u") + (++n); })();

  function el(name, attrs, children) {
    const node = document.createElementNS(NS, name);
    if (attrs) for (const k in attrs) {
      if (attrs[k] === null || attrs[k] === undefined || attrs[k] === false) continue;
      if (k === "text") node.textContent = attrs[k];
      else node.setAttribute(k, attrs[k]);
    }
    if (children) for (const c of [].concat(children)) if (c) node.appendChild(c);
    return node;
  }

  function svg(opts) {
    const o = opts || {};
    const node = el("svg", {
      viewBox: o.viewBox || "0 0 800 520",
      role: "img",
      "aria-label": o.label || "",
      class: o.class || "vl-figure",
      preserveAspectRatio: o.par || "xMidYMid meet",
    });
    if (o.label) { node.setAttribute("aria-labelledby", ""); }
    return node;
  }

  /* Bilingual label: one text node per language, shown by [data-lang] on <html>. */
  function text(str, attrs) {
    const a = Object.assign({ "font-size": 14, "font-weight": 600, fill: "currentColor", direction: "ltr" }, attrs || {});
    const node = el("text", a, [document.createTextNode(str)]);
    return node;
  }
  function biText(ar, en, attrs) {
    const g = el("g", null);
    /* direction stays ltr so a label always grows rightwards from x in both languages;
       bidi still shapes and orders the Arabic run correctly inside the element. */
    const a = text(ar, Object.assign({ "data-lang": "ar", direction: "ltr" }, attrs || {}));
    const e = text(en, Object.assign({ "data-lang": "en", direction: "ltr" }, attrs || {}));
    /* the language pass that hides one of the two runs after the page loads does
       not run again when a sim redraws itself, so every label a slider moved
       printed both languages on top of each other. The hidden run is set here,
       where the node is made; the page's language pass still overrides it. */
    const lang = (document.documentElement.getAttribute("lang") || "ar").slice(0, 2);
    if (lang === "ar") e.setAttribute("display", "none");
    else a.setAttribute("display", "none");
    g.appendChild(a);
    g.appendChild(e);
    return g;
  }

  function rect(x, y, w, h, attrs) {
    return el("rect", Object.assign({ x, y, width: w, height: h, rx: 10 }, attrs || {}));
  }
  function circle(cx, cy, r, attrs) { return el("circle", Object.assign({ cx, cy, r }, attrs || {})); }
  function line(x1, y1, x2, y2, attrs) { return el("line", Object.assign({ x1, y1, x2, y2 }, attrs || {})); }
  function path(d, attrs) { return el("path", Object.assign({ d }, attrs || {})); }

  /* Arrow marker definitions, one per colour role. */
  function defs(colors) {
    const d = el("defs", null);
    for (const key in colors) {
      const m = el("marker", {
        id: "vl-arrow-" + key, viewBox: "0 0 10 10", refX: 9, refY: 5,
        markerWidth: 6, markerHeight: 6, orient: "auto-start-reverse",
      });
      m.appendChild(el("path", { d: "M0,1 L9,5 L0,9 z", fill: colors[key] }));
      d.appendChild(m);
    }
    return d;
  }

  /* Cubic arrow between two points with a gentle curve; used for flows and ER links. */
  function arrow(x1, y1, x2, y2, opts) {
    const o = opts || {};
    const bow = o.bow === undefined ? 0 : o.bow;
    const mx = (x1 + x2) / 2 + (y2 - y1) * bow;
    const my = (y1 + y2) / 2 - (x2 - x1) * bow;
    return path(`M${x1},${y1} Q${mx},${my} ${x2},${y2}`, {
      fill: "none", stroke: o.stroke || "currentColor", "stroke-width": o.width || 2,
      "marker-end": "url(#vl-arrow-" + (o.arrow || "ink") + ")",
      "stroke-dasharray": o.dash || null, "stroke-linecap": "round",
      class: o.class || null,
    });
  }

  /* Path-draw animation, disabled under prefers-reduced-motion. */
  function drawIn(node, delay) {
    if (global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches) return node;
    const len = node.getTotalLength ? node.getTotalLength() : 0;
    if (!len) return node;
    node.style.strokeDasharray = len;
    node.style.strokeDashoffset = len;
    node.style.transition = "stroke-dashoffset var(--d-draw) var(--ease-out) " + (delay || 0) + "ms";
    requestAnimationFrame(() => { node.style.strokeDashoffset = 0; });
    return node;
  }

  function fadeIn(node, delay) {
    if (global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches) return node;
    node.style.opacity = 0;
    node.style.transform = "translateY(6px)";
    node.style.transition = "opacity var(--d-slow) var(--ease-out) " + (delay || 0) + "ms, transform var(--d-slow) var(--ease-out) " + (delay || 0) + "ms";
    requestAnimationFrame(() => { node.style.opacity = 1; node.style.transform = "none"; });
    return node;
  }

  global.VL = global.VL || {};
  global.VL.svg = { NS, uid, el, svg, text, biText, rect, circle, line, path, defs, arrow, drawIn, fadeIn };
})(window);
