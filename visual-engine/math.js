/* EBDA Visual Engine — pure numeric core.
 *
 * Everything here is deterministic and unit-tested in scripts/visual-engine-tests.cjs.
 * Keeping the maths out of the DOM is what lets the accuracy claims be checked:
 * the same functions run in the browser and in Node.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.VL = root.VL || {}; root.VL.math = api; }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const round = (v, d) => { const p = Math.pow(10, d || 0); return Math.round(v * p) / p; };

  /* ---------- Normal distribution ---------- */
  /* Abramowitz & Stegun 7.1.26 — max abs error 1.5e-7, far below what a lesson needs. */
  function erf(x) {
    const sign = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
    return sign * y;
  }
  const normalCdf = (x, mu, sigma) => 0.5 * (1 + erf(((x - (mu || 0)) / (sigma || 1)) / Math.SQRT2));
  const normalPdf = (x, mu, sigma) => {
    const s = sigma || 1, m = mu || 0;
    return Math.exp(-0.5 * Math.pow((x - m) / s, 2)) / (s * Math.sqrt(2 * Math.PI));
  };
  const twoTailedP = (z) => 2 * (1 - normalCdf(Math.abs(z)));
  const oneTailedP = (z) => 1 - normalCdf(z);

  /* ---------- Descriptive statistics ---------- */
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  const mean = (a) => (a.length ? sum(a) / a.length : NaN);
  function median(a) {
    if (!a.length) return NaN;
    const s = [...a].sort((x, y) => x - y), m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  function mode(a) {
    const c = new Map();
    for (const v of a) c.set(v, (c.get(v) || 0) + 1);
    let best = null, n = 0, ties = 0;
    for (const [v, k] of c) { if (k > n) { n = k; best = v; ties = 1; } else if (k === n) ties++; }
    return ties > 1 ? null : best; /* null = no single mode */
  }
  /* Sample variance (n-1). Stated in the UI so students never guess which one. */
  const variance = (a) => { const m = mean(a); return a.length > 1 ? sum(a.map((v) => (v - m) * (v - m))) / (a.length - 1) : NaN; };
  const sd = (a) => Math.sqrt(variance(a));

  /* ---------- Vectors ---------- */
  const vAdd = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const vSub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const vScale = (a, k) => [a[0] * k, a[1] * k];
  const vDot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const vLen = (a) => Math.hypot(a[0], a[1]);
  /* Angle in degrees between two vectors; NaN when one is the zero vector. */
  function vAngle(a, b) {
    const la = vLen(a), lb = vLen(b);
    if (!la || !lb) return NaN;
    return (Math.acos(clamp(vDot(a, b) / (la * lb), -1, 1)) * 180) / Math.PI;
  }
  /* Projection of a onto b (the vector), and its signed length. */
  const vProject = (a, b) => { const d = vDot(b, b); return d ? vScale(b, vDot(a, b) / d) : [0, 0]; };

  /* ---------- Gradient descent on f(w) = (w - target)^2 ---------- */
  /* Closed-form-free, honest Euler steps: w <- w - lr * f'(w), f'(w) = 2(w - target). */
  function gradientDescent(opts) {
    const o = Object.assign({ w0: -2, target: 3, lr: 0.1, steps: 24 }, opts || {});
    const rows = [];
    let w = o.w0;
    for (let k = 0; k <= o.steps; k++) {
      const grad = 2 * (w - o.target);
      const loss = (w - o.target) * (w - o.target);
      rows.push({ k, w, grad, loss });
      w = w - o.lr * grad;
      if (!isFinite(w) || Math.abs(w) > 1e6) break;
    }
    const last = rows[rows.length - 1];
    /* Verdict from the numbers, not from the learning-rate value:
     * compare how far the last few steps sit from the minimum with the few before. */
    const dev = (r) => Math.abs(r.w - o.target);
    const tail = rows.slice(-5), prev = rows.slice(-10, -5);
    const maxTail = Math.max.apply(null, tail.map(dev));
    const maxPrev = prev.length ? Math.max.apply(null, prev.map(dev)) : maxTail;
    let verdict = "converging";
    if (!isFinite(last.w) || maxTail > 1e3) verdict = "diverging";
    else if (maxTail > maxPrev * 1.0001 && maxTail > 0.5) verdict = "diverging";
    else if (maxTail > 0.02 && maxTail >= maxPrev * 0.999) verdict = "oscillating";
    return { rows, verdict, lr: o.lr, target: o.target, w0: o.w0 };
  }

  /* ---------- A deliberately small SQL subset ---------- */
  /* Supports exactly what the lesson query shows: one JOIN, optional WHERE on a
   * numeric/equality predicate, optional GROUP BY with COUNT/SUM/AVG, optional
   * ORDER BY. Anything outside the subset throws instead of guessing. */
  function runQuery(tables, spec) {
    const s = spec || {};
    const fromTbl = tables[s.from];
    if (!fromTbl) throw new Error("unknown table " + s.from);
    const left = Array.isArray(fromTbl) ? fromTbl : fromTbl.rows;
    let rows = left.map((r) => Object.assign({}, r, { __from: s.from }));
    let schema = (fromTbl.columns || Object.keys(left[0] || {})).slice();

    if (s.join) {
      const rightTbl = tables[s.join.table];
      if (!rightTbl) throw new Error("unknown table " + s.join.table);
      const right = Array.isArray(rightTbl) ? rightTbl : rightTbl.rows;
      const out = [];
      for (const l of rows) {
        for (const r of right) {
          if (l[s.join.on[0]] === r[s.join.on[1]]) out.push(Object.assign({}, l, r, { __join: true }));
        }
      }
      rows = out;
      schema = schema.concat(rightTbl.columns || Object.keys(right[0] || {}));
    }
    if (s.where) {
      const w = s.where;
      rows = rows.filter((r) => compare(r[w.field], w.op, w.value));
    }
    if (s.groupBy) {
      const key = s.groupBy;
      const groups = new Map();
      for (const r of rows) {
        const k = r[key];
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(r);
      }
      const agg = s.select || [];
      rows = [...groups.entries()].map(([k, g]) => {
        const o = { [key]: k };
        for (const a of agg) {
          if (a.fn === "count") o[a.as] = g.length;
          else if (a.fn === "sum") o[a.as] = sum(g.map((r) => Number(r[a.field]) || 0));
          else if (a.fn === "avg") o[a.as] = round(mean(g.map((r) => Number(r[a.field]) || 0)), 2);
        }
        return o;
      });
      schema = [key].concat(agg.map((a) => a.as));
    }
    if (s.orderBy) {
      const { field, dir } = s.orderBy;
      rows = rows.slice().sort((a, b) => {
        const x = a[field], y = b[field];
        const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
        return dir === "desc" ? -c : c;
      });
    }
    return { rows, schema };
  }
  function compare(v, op, target) {
    switch (op) {
      case "=": return v === target;
      case ">": return Number(v) > Number(target);
      case ">=": return Number(v) >= Number(target);
      case "<": return Number(v) < Number(target);
      case "<=": return Number(v) <= Number(target);
      case "<>": return v !== target;
      default: throw new Error("unsupported operator " + op);
    }
  }


  /* ---------- Industrial monitoring model (stated assumptions) ---------- */
  /* A deliberately small, documented model used by the factory scene. It is a
   * teaching model, not a real cluster: every formula is printed in the UI. */
  function monitorModel(o) {
    const load = clamp((o && o.load) || 0, 0, 1);
    const leak = clamp((o && o.leakMinutes) || 0, 0, 30);
    const cpu = clamp(25 + 55 * load, 0, 100);
    const mem = clamp(35 + 20 * load + 2.2 * leak, 0, 100);
    const latency = Math.round(80 + 260 * load * load + 11 * leak);
    const errorRate = clamp((mem - 85) * 1.2 + Math.max(0, load - 0.8) * 30, 0, 40);
    let cause = "none";
    if (latency > 260 && cpu < 70) cause = "memory";
    else if (cpu > 80) cause = "cpu";
    else if (latency > 260) cause = "load";
    return { cpu: round(cpu, 1), mem: round(mem, 1), latency, errorRate: round(errorRate, 1), cause };
  }

  return {
    clamp, round, erf, normalCdf, normalPdf, twoTailedP, oneTailedP,
    sum, mean, median, mode, variance, sd,
    vAdd, vSub, vScale, vDot, vLen, vAngle, vProject,
    gradientDescent, runQuery, monitorModel,
  };
});
