/* Sim: visual SQL. The result table is produced by really running the shown
 * clauses (a small, documented SQL subset) against the sample tables, so the rows
 * a student sees are the rows those clauses return. */
(function () {
  "use strict";
  const S = window.VL.svg, E = window.VL.engine, M = window.VL.math;

  const TABLES = {
    students: {
      columns: ["id", "name", "class_id", "score"],
      rows: [
        { id: 1, name: "Mona", class_id: 10, score: 88 },
        { id: 2, name: "Ali", class_id: 10, score: 72 },
        { id: 3, name: "Sara", class_id: 11, score: 94 },
        { id: 4, name: "Omar", class_id: 11, score: 61 },
        { id: 5, name: "Nour", class_id: 10, score: 79 },
        { id: 6, name: "Hana", class_id: 12, score: 83 },
      ],
    },
    classes: {
      columns: ["id", "teacher", "room"],
      rows: [
        { id: 10, teacher: "Ms. Heba", room: "A2" },
        { id: 11, teacher: "Mr. Tarek", room: "B1" },
        { id: 12, teacher: "Ms. Dalia", room: "C3" },
      ],
    },
  };
  TABLES.students.rows.forEach((r) => { r.__from = "students"; });
  TABLES.classes.rows.forEach((r) => { r.__from = "classes"; });

  const STEPS = [
    { clause: "SELECT * FROM students", spec: { from: "students" }, label: "كل صفوف students", labelEn: "all rows of students" },
    { clause: "WHERE score >= 80", spec: { from: "students", where: { field: "score", op: ">=", value: 80 } }, label: "الصفوف اللي جايبين 80 أو أكتر", labelEn: "rows scoring 80 or more" },
    { clause: "JOIN classes ON students.class_id = classes.id", spec: { from: "students", where: { field: "score", op: ">=", value: 80 }, join: { table: "classes", on: ["class_id", "id"] } }, label: "نضيف اسم المدرس من classes", labelEn: "bring the teacher name in from classes" },
    { clause: "GROUP BY class_id", spec: { from: "students", join: { table: "classes", on: ["class_id", "id"] }, groupBy: "class_id", select: [{ fn: "count", as: "students" }, { fn: "avg", field: "score", as: "avg_score" }] }, label: "صف واحد لكل فصل", labelEn: "one row per class" },
    { clause: "ORDER BY avg_score DESC", spec: { from: "students", join: { table: "classes", on: ["class_id", "id"] }, groupBy: "class_id", select: [{ fn: "count", as: "students" }, { fn: "avg", field: "score", as: "avg_score" }], orderBy: { field: "avg_score", dir: "desc" } }, label: "الأعلى متوسطًا أولًا", labelEn: "highest average first" },
  ];

  E.register("sql", function (host, api) {
    let k = 0;
    const root = document.createElement("div");
    root.style.cssText = "width:100%;display:grid;gap:12px";
    const query = document.createElement("div");
    query.className = "vl-code";
    query.style.maxHeight = "none";
    const grid = document.createElement("div");
    grid.style.cssText = "display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start";
    const src = document.createElement("div");
    src.style.cssText = "display:grid;gap:8px";
    const res = document.createElement("div");
    res.style.cssText = "display:grid;gap:8px";
    grid.append(src, res);
    const note = document.createElement("p");
    note.className = "vl-note";
    root.append(query, grid, note);
    host.appendChild(root);
    if (window.matchMedia("(max-width:720px)").matches) grid.style.gridTemplateColumns = "1fr";

    function table(caption, schema, rows, opts) {
      const o = opts || {};
      const wrap = document.createElement("div");
      wrap.className = "vl-table-wrap";
      const t = document.createElement("table");
      t.className = "vl-table vl-table--sm";
      t.setAttribute("dir", "ltr");
      const cap = document.createElement("caption");
      cap.textContent = caption;
      t.appendChild(cap);
      const thead = document.createElement("thead");
      const htr = document.createElement("tr");
      schema.forEach((c) => { const th = document.createElement("th"); th.textContent = c; htr.appendChild(th); });
      thead.appendChild(htr); t.appendChild(thead);
      const tb = document.createElement("tbody");
      rows.forEach((r) => {
        const tr = document.createElement("tr");
        if (o.hit && o.hit(r)) tr.dataset.hit = "1";
        if (o.drop && o.drop(r)) tr.dataset.drop = "1";
        schema.forEach((c) => {
          const td = document.createElement("td");
          td.textContent = r[c] === undefined ? "" : String(r[c]);
          if (typeof r[c] === "number") td.className = "num";
          tr.appendChild(td);
        });
        tb.appendChild(tr);
      });
      t.appendChild(tb); wrap.appendChild(t);
      return wrap;
    }

    function draw() {
      const st = STEPS[k];
      /* query panel with the active clause highlighted */
      query.innerHTML = "";
      const all = ["SELECT " + (st.spec.groupBy ? "class_id, COUNT(*), AVG(score)" : "*"), "FROM students"];
      if (st.clause.includes("WHERE") || k >= 1) all.push("WHERE score >= 80");
      if (k >= 2) all.push("JOIN classes ON students.class_id = classes.id");
      if (k >= 3) all.push("GROUP BY class_id");
      if (k >= 4) all.push("ORDER BY avg_score DESC");
      all.forEach((ln, i) => {
        const d = document.createElement("div");
        d.className = "vl-code__line";
        const activeIdx = all.length - 1;
        if (i === activeIdx) d.dataset.active = "1";
        d.innerHTML = '<span class="vl-code__n">' + (i + 1) + '</span><span class="vl-code__t"></span>';
        d.querySelector(".vl-code__t").textContent = ln;
        query.appendChild(d);
      });

      /* source tables */
      src.innerHTML = "";
      const hit = st.spec.where ? (r) => r.score >= st.spec.where.value : null;
      src.appendChild(table("students", TABLES.students.columns, TABLES.students.rows, { hit, drop: hit ? (r) => !hit(r) : null }));
      if (k >= 2) src.appendChild(table("classes", TABLES.classes.columns, TABLES.classes.rows, {}));

      /* result */
      const out = M.runQuery(TABLES, st.spec);
      const schema = st.spec.groupBy ? out.schema : (k >= 2 ? ["id", "name", "class_id", "score", "teacher", "room"] : TABLES.students.columns);
      res.innerHTML = "";
      const label = document.createElement("div");
      label.className = "vl-eyebrow";
      label.textContent = "result";
      res.appendChild(label);
      res.appendChild(table(st.clause, schema, out.rows.map((r) => {
        const o = {}; schema.forEach((c) => { o[c] = r[c]; }); return o;
      }), { join: k >= 2 }));
      const cnt = document.createElement("p");
      cnt.className = "vl-note";
      cnt.textContent = out.rows.length + " " + (out.rows.length === 1 ? "row" : "rows");
      res.appendChild(cnt);

      const L = (ar, en) => (api.lang === "ar" ? ar : en);
      note.textContent = L(
        "الاستعلام بيتنفّذ فعليًا على الجدولين (نسخة مصغّرة من دلالات SQL). " + st.label + " — " + st.clause,
        "The query really runs on the two tables (a small, documented subset of SQL). " + st.labelEn + " — " + st.clause
      );
      api.caption(
        "الخطوة " + (k + 1) + " من " + STEPS.length + ": " + st.label + ". الناتج " + out.rows.length + " صف.",
        "Step " + (k + 1) + " of " + STEPS.length + ": " + st.labelEn + ". The result has " + out.rows.length + " row(s)."
      );
    }
    draw();
    return {
      start() {}, pause() {},
      step() { if (k < STEPS.length - 1) { k++; draw(); } },
      back() { if (k > 0) { k--; draw(); } },
      reset() { k = 0; draw(); },
      get canStep() { return k < STEPS.length - 1; },
      get canBack() { return k > 0; },
      destroy() { root.innerHTML = ""; },
    };
  });
})();
