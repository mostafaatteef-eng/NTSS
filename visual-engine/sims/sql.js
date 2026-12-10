/* Sim: visual SQL. The result table is produced by really running the shown
 * clauses (a small, documented SQL subset) against the sample tables, so the rows
 * a student sees are the rows those clauses return.
 *
 * Two datasets, because two lessons ask different questions of it. The
 * students/classes story is the one the SQL lesson teaches. The hourly story is
 * the one the monitoring lesson needs: the caption there says "count the
 * requests per hour, then compare that table with the latency table for the same
 * hours", and a students table cannot answer it. */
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
    /* one row per hour of a day of traffic: the same numbers the lesson's
       figure draws, so the table and the picture agree */
    hourly: {
      columns: ["hour", "requests", "p95_ms"],
      rows: [
        { hour: 0, requests: 120, p95_ms: 260 },
        { hour: 1, requests: 90, p95_ms: 255 },
        { hour: 2, requests: 70, p95_ms: 250 },
        { hour: 3, requests: 60, p95_ms: 250 },
        { hour: 4, requests: 65, p95_ms: 255 },
        { hour: 5, requests: 90, p95_ms: 260 },
        { hour: 6, requests: 180, p95_ms: 270 },
        { hour: 7, requests: 420, p95_ms: 290 },
        { hour: 8, requests: 760, p95_ms: 320 },
        { hour: 9, requests: 980, p95_ms: 340 },
        { hour: 10, requests: 1100, p95_ms: 360 },
        { hour: 11, requests: 1250, p95_ms: 370 },
        { hour: 12, requests: 1180, p95_ms: 365 },
        { hour: 13, requests: 1120, p95_ms: 360 },
        { hour: 14, requests: 1300, p95_ms: 380 },
        { hour: 15, requests: 1420, p95_ms: 395 },
        { hour: 16, requests: 1560, p95_ms: 410 },
        { hour: 17, requests: 1720, p95_ms: 425 },
        { hour: 18, requests: 1900, p95_ms: 440 },
        { hour: 19, requests: 2100, p95_ms: 455 },
        { hour: 20, requests: 2280, p95_ms: 470 },
        { hour: 21, requests: 2400, p95_ms: 480 },
        { hour: 22, requests: 1900, p95_ms: 430 },
        { hour: 23, requests: 760, p95_ms: 300 },
      ],
    },
  };
  TABLES.students.rows.forEach((r) => { r.__from = "students"; });
  TABLES.classes.rows.forEach((r) => { r.__from = "classes"; });
  TABLES.hourly.rows.forEach((r) => { r.__from = "hourly"; });

  const STEPS = {
    students: [
      { clause: "SELECT * FROM students", spec: { from: "students" }, label: "كل صفوف students", labelEn: "all rows of students", schema: ["id", "name", "class_id", "score"] },
      { clause: "WHERE score >= 80", spec: { from: "students", where: { field: "score", op: ">=", value: 80 } }, label: "الصفوف اللي جايبين 80 أو أكتر", labelEn: "rows scoring 80 or more", schema: ["id", "name", "class_id", "score"] },
      { clause: "JOIN classes ON students.class_id = classes.id", spec: { from: "students", where: { field: "score", op: ">=", value: 80 }, join: { table: "classes", on: ["class_id", "id"] } }, label: "نضيف اسم المدرس من classes", labelEn: "bring the teacher name in from classes", schema: ["id", "name", "class_id", "score", "teacher", "room"] },
      { clause: "GROUP BY class_id", spec: { from: "students", join: { table: "classes", on: ["class_id", "id"] }, groupBy: "class_id", select: [{ fn: "count", as: "students" }, { fn: "avg", field: "score", as: "avg_score" }] }, label: "صف واحد لكل فصل", labelEn: "one row per class" },
      { clause: "ORDER BY avg_score DESC", spec: { from: "students", join: { table: "classes", on: ["class_id", "id"] }, groupBy: "class_id", select: [{ fn: "count", as: "students" }, { fn: "avg", field: "score", as: "avg_score" }], orderBy: { field: "avg_score", dir: "desc" } }, label: "الأعلى متوسطًا أولًا", labelEn: "highest average first" },
    ],
    /* the monitoring lesson: find the peak hour, then look at what happened
       beside it. Every step below is a real clause against the same table. */
    hourly: [
      { clause: "SELECT * FROM hourly", spec: { from: "hourly" }, label: "كل ساعات اليوم", labelEn: "every hour of the day", schema: ["hour", "requests", "p95_ms"] },
      { clause: "ORDER BY requests DESC", spec: { from: "hourly", orderBy: { field: "requests", dir: "desc" } }, label: "الساعة الأزحم الأول", labelEn: "the busiest hour first", schema: ["hour", "requests", "p95_ms"] },
      { clause: "WHERE requests >= 1000", spec: { from: "hourly", where: { field: "requests", op: ">=", value: 1000 } }, label: "الساعات اللي 1000 طلب أو أكتر", labelEn: "hours at 1000 requests or more", schema: ["hour", "requests", "p95_ms"] },
      { clause: "ORDER BY p95_ms DESC", spec: { from: "hourly", orderBy: { field: "p95_ms", dir: "desc" } }, label: "أبطأ الساعات الأول", labelEn: "the slowest hours first", schema: ["hour", "requests", "p95_ms"] },
    ],
  };

  E.register("sql", function (host, api) {
    let mode = "students";
    let k = 0;
    const L = (ar, en) => (api.lang === "ar" ? ar : en);
    const root = document.createElement("div");
    root.style.cssText = "width:100%;display:grid;gap:12px";
    /* which table the student is working on. The default is the one the SQL
       lesson opens with, so nothing changes for that lesson. */
    const chips = document.createElement("div");
    chips.style.cssText = "display:flex;gap:8px;flex-wrap:wrap";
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
    root.append(chips, query, grid, note);
    host.appendChild(root);
    /* design/components.css caps .vl-table--sm at --fs-2xs, which lands on 11px
       at a 320px host: exactly the floor, with no margin. The sim raises its own
       tables one step instead of touching the shared stylesheet. */
    root.classList.add("vl-sql-tbl");
    const sizeFix = document.createElement("style");
    sizeFix.textContent = ".vl-sql-tbl .vl-table--sm,.vl-sql-tbl .vl-table--sm td,.vl-sql-tbl .vl-table--sm th,.vl-sql-tbl .vl-table--sm caption,.vl-sql-tbl .vl-note,.vl-sql-tbl small,.vl-sql-tbl p{font-size:12px}";
    root.appendChild(sizeFix);
    if (window.matchMedia("(max-width:720px)").matches) grid.style.gridTemplateColumns = "1fr";

    function chip(label, value) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "vl-btn vl-btn--sm";
      b.textContent = label;
      b.dataset.mode = value;
      b.addEventListener("click", () => { if (mode !== value) { mode = value; k = 0; draw(); } });
      return b;
    }
    chips.append(chip(L("طلاب وفصول", "students + classes"), "students"), chip(L("طلبات بالساعة", "requests per hour"), "hourly"));

    function table(caption, schema, rows, opts) {
      const o = opts || {};
      const wrap = document.createElement("div");
      wrap.className = "vl-table-wrap";
      /* an RTL page scrolls an overflowing box from the right, which hides the
         first column; the table and its scroll box both run left to right */
      wrap.setAttribute("dir", "ltr");
      const t = document.createElement("table");
      t.className = "vl-table vl-table--sm";
      t.setAttribute("dir", "ltr");
      if (o.compact) { t.style.fontSize = "11px"; t.style.setProperty("--cell-pad", "4px"); }
      const cap = document.createElement("caption");
      cap.textContent = caption;
      t.appendChild(cap);
      const thead = document.createElement("thead");
      const htr = document.createElement("tr");
      schema.forEach((c) => {
        const th = document.createElement("th");
        th.textContent = c;
        if (o.computed && /†/.test(c)) { th.style.fontStyle = "italic"; th.style.opacity = ".85"; }
        htr.appendChild(th);
      });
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
      t.appendChild(tb); wrap.appendChild(t); return wrap;
    }

    function draw() {
      const steps = STEPS[mode];
      const st = steps[k];
      [...chips.children].forEach((b) => { if (b.dataset.mode === mode) b.dataset.active = "1"; else delete b.dataset.active; });
      /* query panel: the clauses of the current step, the newest one active */
      query.innerHTML = "";
      const all = mode === "hourly"
        ? ["SELECT *", "FROM hourly"].concat(st.clause === "SELECT * FROM hourly" ? [] : [st.clause])
        : (() => {
            const lines = ["SELECT " + (st.spec.groupBy ? "class_id, COUNT(*), AVG(score)" : "*"), "FROM students"];
            if (st.clause.includes("WHERE") || k >= 1) lines.push("WHERE score >= 80");
            if (k >= 2) lines.push("JOIN classes ON students.class_id = classes.id");
            if (k >= 3) lines.push("GROUP BY class_id");
            if (k >= 4) lines.push("ORDER BY avg_score DESC");
            return lines;
          })();
      all.forEach((ln, i) => {
        const d = document.createElement("div");
        d.className = "vl-code__line";
        if (i === all.length - 1) d.dataset.active = "1";
        d.innerHTML = '<span class="vl-code__n">' + (i + 1) + '</span><span class="vl-code__t"></span>';
        d.querySelector(".vl-code__t").textContent = ln;
        query.appendChild(d);
      });

      /* source tables, with the rows the WHERE clause keeps highlighted */
      src.innerHTML = "";
      if (mode === "hourly") {
        const hit = st.spec.where ? (r) => r[st.spec.where.field] >= st.spec.where.value : null;
        src.appendChild(table("hourly", TABLES.hourly.columns, TABLES.hourly.rows, { hit, drop: hit ? (r) => !hit(r) : null }));
      } else {
        const hit = st.spec.where ? (r) => r.score >= st.spec.where.value : null;
        src.appendChild(table("students", TABLES.students.columns, TABLES.students.rows, { hit, drop: hit ? (r) => !hit(r) : null }));
        if (k >= 2) src.appendChild(table("classes", TABLES.classes.columns, TABLES.classes.rows, {}));
      }

      /* result */
      const out = M.runQuery(TABLES, st.spec);
      const schema = out.schema || st.schema || TABLES.students.columns;
      res.innerHTML = "";
      const label = document.createElement("div");
      label.className = "vl-eyebrow";
      label.textContent = "result";
      res.appendChild(label);
      /* the monitoring lesson's last step: the same hours come out in the same
         order under either sort, so show both ranks side by side instead of
         asking the student to remember the previous table */
      const rankStep = mode === "hourly" && k === 3;
      const byReq = [...TABLES.hourly.rows].sort((x, y) => y.requests - x.requests);
      const byP95 = [...TABLES.hourly.rows].sort((x, y) => y.p95_ms - x.p95_ms);
      const rankReq = new Map(byReq.map((r, i) => [r.hour, i + 1]));
      const rankP95 = new Map(byP95.map((r, i) => [r.hour, i + 1]));
      /* below 360 the two rank columns cannot fit beside the data, and they are
         the payload of the step, so they merge into one cell there. The dagger
         says the ranks are the panel's own count over these rows, not the
         output of the clause printed above them. */
      const mergeRanks = rankStep && window.matchMedia("(max-width: 360px)").matches;
      const schemaOut = !rankStep ? schema
        : mergeRanks ? schema.concat(["ranks †"])
        : schema.concat(["rank_req †", "rank_p95 †"]);
      res.appendChild(table(st.clause, schemaOut, out.rows.map((r) => {
        const o = {}; schema.forEach((c) => { o[c] = r[c]; });
        if (rankStep) {
          const a = rankReq.get(r.hour), b = rankP95.get(r.hour);
          if (mergeRanks) o["ranks †"] = a + " · " + b;
          else { o["rank_req †"] = a; o["rank_p95 †"] = b; }
        }
        return o;
      }), { join: mode === "students" && k >= 2, compact: rankStep, computed: rankStep }));
      const cnt = document.createElement("p");
      cnt.className = "vl-note";
      cnt.textContent = out.rows.length + " " + (out.rows.length === 1 ? "row" : "rows");
      res.appendChild(cnt);
      if (rankStep) {
        const src = document.createElement("p");
        src.className = "vl-note";
        src.style.opacity = ".8";
        src.textContent = L("الأعمدة المعلّمة بـ † محسوبة في اللوحة على نفس الصفوف، مش ناتج الجملة المعروضة.",
          "Columns marked † are the panel's own count over these rows, not output of the clause shown.");
        res.appendChild(src);
        const top5r = byReq.slice(0, 5).map((r) => r.hour);
        const top5p = byP95.slice(0, 5).map((r) => r.hour);
        const same = top5r.join(",") === top5p.join(",");
        const find = document.createElement("p");
        find.className = "vl-note";
        find.style.fontWeight = "700";
        find.textContent = same
          ? L("أعلى 5 ساعات هي نفس الساعات وبنفس الترتيب في العمودين: " + top5r.join("، ") + ". الترتيبين بيتّفقوا، وده ارتباط: بيقولك فين تبص، مش إيه اللي سبب إيه.",
              "The top five hours are the same hours in the same order under both columns: " + top5r.join(", ") + ". The two sorts agree, and that is a correlation: it says where to look, not what caused what.")
          : L("الترتيبين اختلفوا في أول 5 ساعات: " + top5r.join("، ") + " مقابل " + top5p.join("، ") + ".",
              "The two sorts disagree in the top five: " + top5r.join(", ") + " against " + top5p.join(", ") + ".");
        res.appendChild(find);
      }

      note.textContent = mode === "hourly"
        ? L(
            "الاستعلام بيتنفّذ فعليًا على جدول hourly (24 صف، ساعة في كل صف). " + st.label + " — " + st.clause,
            "The query really runs on the hourly table (24 rows, one per hour). " + st.labelEn + " — " + st.clause
          )
        : L(
            "الاستعلام بيتنفّذ فعليًا على الجدولين (نسخة مصغّرة من دلالات SQL). " + st.label + " — " + st.clause,
            "The query really runs on the two tables (a small, documented subset of SQL). " + st.labelEn + " — " + st.clause
          );
      api.caption(
        "الخطوة " + (k + 1) + " من " + steps.length + ": " + st.label + ". الناتج " + out.rows.length + " صف.",
        "Step " + (k + 1) + " of " + steps.length + ": " + st.labelEn + ". The result has " + out.rows.length + " row(s)."
      );
    }
    draw();
    return {
      start() {}, pause() {},
      step() { if (k < STEPS[mode].length - 1) { k++; draw(); } },
      back() { if (k > 0) { k--; draw(); } },
      reset() { k = 0; draw(); },
      get canStep() { return k < STEPS[mode].length - 1; },
      get canBack() { return k > 0; },
      destroy() { root.innerHTML = ""; },
    };
  });
})();
