/* EBDA Visual Lessons — the three scenes that are a small table rather than a
 * live drawing. Every number is computed here from visual-engine/math.js. */
(function () {
  "use strict";
  const M = window.VL.math;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const T = (ar, en) => '<span data-lang="ar">' + ar + '</span><span data-lang="en">' + en + "</span>";

  function table(caption, head, rows, opts) {
    const o = opts || {};
    return '<div class="vl-table-wrap"><table class="vl-table" dir="ltr"' + (o.small ? ' style="font-size:var(--fs-2xs)"' : "") + ">" +
      "<caption>" + caption + "</caption><thead><tr>" +
      head.map((h) => "<th>" + h + "</th>").join("") + "</tr></thead><tbody>" +
      rows.map((r) => "<tr" + (r.state ? ' data-' + (r.state === "bad" ? "hit" : "join") + '="1"' : "") + ">" +
        r.cells.map((c, i) => "<td" + (i ? ' class="num"' : "") + ">" + c + "</td>").join("") + "</tr>").join("") +
      "</tbody></table></div>";
  }

  const CUSTOM = {
    /* ---- statistics: the decision rule applied to three sample means ---- */
    "stats-decision": function () {
      const SE = 3, MU0 = 100, ALPHA = 0.05;
      const samples = [106, 102, 100.5];
      const rows = samples.map((x) => {
        const z = (x - MU0) / SE;
        const p = M.twoTailedP(z);
        const reject = p < ALPHA;
        return {
          state: reject ? "bad" : "",
          cells: [
            x.toFixed(1),
            z.toFixed(2),
            p < 0.0001 ? "< 0.0001" : p.toFixed(4),
            reject ? "reject H₀" : "do not reject H₀",
          ],
        };
      });
      return '<div style="display:grid;gap:14px;width:100%">' +
        '<div class="vl-readouts">' +
          '<div class="vl-readout"><small>H₀</small><b>μ = 100</b></div>' +
          '<div class="vl-readout"><small>SE = σ/√n</small><b>' + SE + "</b></div>" +
          '<div class="vl-readout"><small>α</small><b>0.05</b></div>' +
          '<div class="vl-readout"><small>z critical</small><b>±1.96</b></div>' +
        "</div>" +
        table("one-sample z-test · n = 25, σ = 15", ["x̄", "z", "p (two-tailed)", "decision at α = 0.05"], rows) +
        '<p class="vl-note">' + T("الأرقام محسوبة بنفس دالة التوزيع الطبيعي المستخدمة في الرسم.", "Computed with the same normal-distribution function the visual uses.") + "</p>" +
        "</div>";
    },

    /* ---- databases: normalisation before / after ---- */
    "db-normal": function () {
      const before = [
        ["1", "Mona", "10", "Ms. Heba"],
        ["2", "Ali", "10", "Ms. Heba"],
        ["3", "Sara", "11", "Mr. Tarek"],
      ];
      const students = [["1", "Mona", "10"], ["2", "Ali", "10"], ["3", "Sara", "11"]];
      const classes = [["10", "Ms. Heba"], ["11", "Mr. Tarek"]];
      return '<div style="display:grid;gap:12px;width:100%">' +
        '<div class="vl-eyebrow">' + T("قبل: اعتماد متعدٍّ", "before: a transitive dependency") + "</div>" +
        table("STUDENTS_ALL", ["student_id", "name", "class_id", "teacher"], before.map((r) => ({ cells: r }))) +
        '<div class="vl-keyline" style="margin:4px 0">' + T(
          "اسم المدرس بيعتمد على class_id، وclass_id مش مفتاح أساسي هنا — فده اعتماد متعدٍّ بيكسر الصيغة الثالثة.",
          "teacher depends on class_id, and class_id is not a key here — that is a transitive dependency, which breaks 3NF."
        ) + "</div>" +
        '<div class="vl-eyebrow">' + T("بعد: جدولين، اعتمادية واحدة لكل جدول", "after: two tables, one dependency each") + "</div>" +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
          table("STUDENTS", ["student_id", "name", "class_id"], students.map((r) => ({ cells: r })), { small: true }) +
          table("CLASSES", ["class_id", "teacher"], classes.map((r) => ({ cells: r })), { small: true }) +
        "</div>" +
        '<p class="vl-note">' + T(
          "التقسيم لوحده مش دليل تطبيع: الدليل إن كل عمود غير مفتاح بيعتمد على المفتاح، وخلاص.",
          "Splitting alone is not proof: the proof is that every non-key column now depends on the key, and nothing else."
        ) + "</p></div>";
    },

    /* ---- mathematics: five learning rates, measured ---- */
    "math-rates": function () {
      const rates = [0.05, 0.1, 0.9, 1.0, 1.05];
      const rows = rates.map((lr) => {
        const r = M.gradientDescent({ w0: -2, target: 3, lr, steps: 24 });
        const last = r.rows[r.rows.length - 1];
        const verdict = { converging: "converging", oscillating: "oscillating (period 2)", diverging: "diverging" }[r.verdict];
        return {
          state: r.verdict === "converging" ? "" : "bad",
          cells: [lr.toFixed(2), String(last.k), M.round(last.w, 4).toFixed(4), M.round(last.loss, 4).toFixed(4), verdict],
        };
      });
      return '<div style="display:grid;gap:14px;width:100%">' +
        table("f(w) = (w − 3)² · 24 steps from w = −2", ["lr", "steps", "w", "f(w)", "behaviour"], rows) +
        '<div class="vl-readouts">' +
          '<div class="vl-readout"><small>' + T("شرط التقارب", "convergence rule") + '</small><b dir="ltr">0 &lt; lr &lt; 1</b></div>' +
          '<div class="vl-readout" data-state="bad"><small>lr = 1.00</small><b>' + T("تذبذب دائم", "never settles") + "</b></div>" +
        "</div>" +
        '<p class="vl-note">' + T(
          "التحديث بيضرب الخطأ في (1 − 2×lr)، فالمعدل 1 بيقلب الإشارة كل خطوة، وأي معدل أكبر من 1 بيكبّر الخطأ.",
          "The update multiplies the error by (1 − 2·lr), so lr = 1 flips the sign every step and anything above 1 grows the error."
        ) + "</p></div>";
    },
  };

  window.VL_CUSTOM = CUSTOM;
})();
