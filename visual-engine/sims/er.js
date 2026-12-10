/* Sim: entity–relationship model with keys and cardinality. */
(function () {
  "use strict";
  const S = window.VL.svg, E = window.VL.engine;

  const ENTITIES = [
    { id: "students", title: "STUDENTS", attrs: [["student_id", "PK"], ["name", ""], ["email", ""]] },
    { id: "classes", title: "CLASSES", attrs: [["class_id", "PK"], ["teacher", ""], ["room", ""]] },
    { id: "enroll", title: "ENROLLMENTS", attrs: [["student_id", "PK,FK"], ["class_id", "PK,FK"], ["term", "PK"], ["grade", ""]] },
  ];

  /* sample rows, so a key can be tried instead of only pointed at. One student
     in one class in one term is one enrollment row, and its primary key is the
     three columns together. */
  const ROWS = {
    students: [{ id: 1, name: "Mona", email: "mona@ntss.sch" }, { id: 2, name: "Ali", email: "ali@ntss.sch" }, { id: 3, name: "Sara", email: "sara@ntss.sch" }],
    classes: [{ id: 10, teacher: "Ms. Heba", room: "A2" }, { id: 11, teacher: "Mr. Tarek", room: "B1" }, { id: 12, teacher: "Ms. Dalia", room: "C3" }],
    enrollments: [
      { sid: 1, cid: 10, term: 1 }, { sid: 1, cid: 11, term: 1 },
      { sid: 2, cid: 10, term: 1 }, { sid: 3, cid: 12, term: 1 },
    ],
  };

  E.register("er", function (host, api) {
    const W = 760, H = 460;
    let focus = "all";
    const root = document.createElement("div");
    root.style.cssText = "width:100%;display:grid;gap:14px";
    const chips = document.createElement("div");
    chips.className = "vl-chips";
    chips.style.justifyContent = "center";
    const L = (ar, en) => (api.lang === "ar" ? ar : en);
    chips.innerHTML = [
      ["all", L("الكل", "All")], ["pk", L("المفتاح الأساسي", "Primary key")], ["fk", L("المفتاح الخارجي", "Foreign key")], ["card", L("العلاقة", "Cardinality")],
    ].map(([k, l]) => '<button class="vl-chip" data-focus="' + k + '" aria-pressed="' + (k === "all") + '">' + l + "</button>").join("");
    const figWrap = document.createElement("div");
    figWrap.style.cssText = "display:flex;justify-content:center";
    const panel = document.createElement("div");
    panel.style.cssText = "display:grid;gap:8px;max-width:520px;margin:0 auto;width:100%";
    const listWrap = document.createElement("div");
    const form = document.createElement("div");
    form.className = "vl-controls";
    form.style.cssText = "grid-template-columns:1fr 1fr 1fr auto;gap:8px;max-width:none";
    form.innerHTML =
      '<div class="vl-field"><div class="vl-field__top"><label for="er-sid">student_id</label></div><input class="er-in" id="er-sid" type="text" style="width:100%;padding:6px 8px;border:1px solid var(--c-line);border-radius:8px;font:inherit;font-family:var(--font-mono)" inputmode="numeric" value="1"></div>' +
      '<div class="vl-field"><div class="vl-field__top"><label for="er-cid">class_id</label></div><input class="er-in" id="er-cid" type="text" style="width:100%;padding:6px 8px;border:1px solid var(--c-line);border-radius:8px;font:inherit;font-family:var(--font-mono)" inputmode="numeric" value="10"></div>' +
      '<div class="vl-field"><div class="vl-field__top"><label for="er-term">term</label></div><input class="er-in" id="er-term" type="text" style="width:100%;padding:6px 8px;border:1px solid var(--c-line);border-radius:8px;font:inherit;font-family:var(--font-mono)" inputmode="numeric" value="1"></div>' +
      '<button class="vl-btn vl-btn--sm vl-btn--primary" id="er-add" type="button" style="align-self:end">' + L("جرّب تضيف", "try to insert") + "</button>";
    const verdict = document.createElement("p");
    verdict.className = "vl-note";
    verdict.style.cssText = "font-weight:700;min-height:2.6em";
    panel.append(listWrap, form, verdict);
    root.append(chips, figWrap, panel);
    host.appendChild(root);

    /* every rejected row gets exactly one reason: the checks run in a fixed
       order and stop at the first failure, so the student never has to guess
       which rule fired */
    function check(sidRaw, cidRaw, termRaw) {
      const rows = ROWS.enrollments;
      if (String(sidRaw).trim() === "") {
        return { ok: false, reason: L("مرفوض: المفتاح الأساسي مينفعش NULL — student_id فاضي.", "Rejected: a primary key cannot be NULL, and student_id is empty.") };
      }
      const sid = Number(sidRaw), cid = Number(cidRaw), term = Number(termRaw);
      if (!ROWS.students.some((r) => r.id === sid)) {
        return { ok: false, reason: L("مرفوض: student_id " + sid + " مش موجود في STUDENTS، فالمفتاح الخارجي مكسور.", "Rejected: student_id " + sid + " is not in STUDENTS, so the foreign key is broken.") };
      }
      if (!ROWS.classes.some((r) => r.id === cid)) {
        return { ok: false, reason: L("مرفوض: class_id " + cid + " مش موجود في CLASSES، فالمفتاح الخارجي مكسور.", "Rejected: class_id " + cid + " is not in CLASSES, so the foreign key is broken.") };
      }
      if (rows.some((r) => r.sid === sid && r.cid === cid && r.term === term)) {
        return { ok: false, reason: L("مرفوض: المفتاح (" + sid + ", " + cid + ", " + term + ") موجود بالفعل، والمفتاح الأساسي لازم يكون فريد.", "Rejected: the key (" + sid + ", " + cid + ", " + term + ") already exists, and a primary key has to be unique.") };
      }
      return { ok: true, reason: L("اتقبل: الطالب " + sid + " والفصل " + cid + " موجودين، والمفتاح جديد. الصفوف من " + rows.length + " لـ" + (rows.length + 1) + ".", "Accepted: student " + sid + " and class " + cid + " both exist and the key is new. Rows " + rows.length + " → " + (rows.length + 1) + ".") };
    }

    function drawPanel() {
      listWrap.innerHTML = "";
      const t = document.createElement("table");
      t.className = "vl-table vl-table--sm";
      t.setAttribute("dir", "ltr");
      t.innerHTML = "<caption>ENROLLMENTS</caption><thead><tr><th>student_id</th><th>class_id</th><th>term</th></tr></thead>";
      const tb = document.createElement("tbody");
      ROWS.enrollments.forEach((r) => {
        const tr = document.createElement("tr");
        [r.sid, r.cid, r.term].forEach((v) => { const td = document.createElement("td"); td.textContent = v; td.className = "num"; tr.appendChild(td); });
        tb.appendChild(tr);
      });
      t.appendChild(tb);
      const w = document.createElement("div");
      w.className = "vl-table-wrap";
      w.appendChild(t);
      const cnt = document.createElement("p");
      cnt.className = "vl-note";
      cnt.id = "er-count";
      cnt.style.marginTop = "10px";
      cnt.textContent = L("صفوف ENROLLMENTS: " + ROWS.enrollments.length, "ENROLLMENTS rows: " + ROWS.enrollments.length);
      listWrap.append(w, cnt);
    }

    form.querySelector("#er-add").addEventListener("click", () => {
      const sid = form.querySelector("#er-sid").value;
      const cid = form.querySelector("#er-cid").value;
      const term = form.querySelector("#er-term").value;
      const res = check(sid, cid, term);
      verdict.textContent = res.reason;
      verdict.style.color = res.ok ? "var(--c-teal)" : "var(--c-critical)";
      if (res.ok) { ROWS.enrollments.push({ sid: Number(sid), cid: Number(cid), term: Number(term) }); drawPanel(); }
    });
    drawPanel();
    chips.addEventListener("click", (e) => {
      const b = e.target.closest("[data-focus]"); if (!b) return;
      focus = b.dataset.focus;
      [...chips.querySelectorAll("[data-focus]")].forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.focus === focus)));
      draw();
    });

    /* Two canvases, because one cannot serve both. On a 760-unit canvas the host
       is 262px wide on a phone, so a 12-unit label renders at 4.1px; enlarging it
       to 18 units there would collide, because the same canvas has to hold three
       boxes side by side. The wide canvas carries the full model at 18 units; the
       compact one stacks the junction above its two parents, keeps fewer
       attributes, and sets every label at 16 units, which is 12.3px at 262. */
    const VARIANTS = {
      wide: {
        W: 760, H: 480, head: 44, rows: 30, title: 20, attr: 18, badge: 18, card: 18,
        boxes: { students: { x: 40, y: 36, w: 250 }, classes: { x: 470, y: 36, w: 250 }, enroll: { x: 255, y: 280, w: 250 } },
        attrs: { students: ["student_id", "name", "email"], classes: ["class_id", "teacher", "room"], enroll: ["student_id", "class_id", "term", "grade"] },
      },
      compact: {
        W: 340, H: 306, head: 34, rows: 26, title: 17, attr: 16, badge: 16, card: 16,
        boxes: { enroll: { x: 14, y: 24, w: 312 }, students: { x: 14, y: 190, w: 160 }, classes: { x: 180, y: 190, w: 160 } },
        attrs: { students: ["student_id", "name"], classes: ["class_id", "teacher"], enroll: ["student_id", "class_id", "term"] },
      },
    };
    const roleOf = (en, name) => (en.attrs.find((a) => a[0] === name) || [name, ""])[1];
    let mode = host.clientWidth > 0 && host.clientWidth < 380;

    function draw() {
      const compact = host.clientWidth > 0 && host.clientWidth < 380;
      mode = compact;
      const V = compact ? VARIANTS.compact : VARIANTS.wide;
      const W = V.W, H = V.H;
      const svg = S.svg({ viewBox: `0 0 ${W} ${H}`, label: "entity relationship diagram" });
      svg.classList.add("vl-figure");
      svg.appendChild(S.defs({ ink: "var(--c-ink-3)", teal: "var(--c-teal)" }));

      const pos = {};
      const order = compact ? ["enroll", "students", "classes"] : ["students", "classes", "enroll"];
      order.forEach((id) => {
        const en = ENTITIES.find((x) => x.id === id);
        const names = V.attrs[id];
        const b = V.boxes[id];
        const h = V.head + names.length * V.rows + 10;
        pos[id] = { x: b.x, y: b.y, w: b.w, h };
        const dim = focus === "pk" || focus === "fk";
        svg.appendChild(S.rect(b.x, b.y, b.w, h, { rx: 14, fill: "var(--c-surface)", stroke: dim ? "var(--c-line)" : "var(--c-turquoise)", "stroke-width": dim ? 1.5 : 2 }));
        svg.appendChild(S.rect(b.x, b.y, b.w, V.head - 8, { rx: 14, fill: "var(--c-teal)" }));
        svg.appendChild(S.rect(b.x, b.y + V.head - 20, b.w, 12, { fill: "var(--c-teal)" }));
        svg.appendChild(S.text(en.title, { x: b.x + 16, y: b.y + V.head - 14, "font-size": V.title, "font-weight": 900, fill: "#fff", "letter-spacing": 0.6, "font-family": "var(--font-mono)" }));

        names.forEach((name, i) => {
          const role = roleOf(en, name);
          const y = b.y + V.head + V.rows * 0.55 + i * V.rows;
          const isPK = role.includes("PK"), isFK = role.includes("FK");
          const show = focus === "all" || (focus === "pk" && isPK) || (focus === "fk" && (isFK || (isPK && en.id !== "enroll")));
          const op = show ? 1 : 0.28;
          svg.appendChild(S.text(name, { x: b.x + 16, y, "font-size": V.attr, fill: "var(--c-ink)", opacity: op, "font-family": "var(--font-mono)", "font-weight": isPK ? 800 : 500 }));
          if (role) {
            const fill = isPK ? "var(--c-gold)" : "var(--c-turquoise-100)";
            const ink = isPK ? "var(--c-ink)" : "var(--c-teal)";
            const w = role.length * V.badge * 0.62 + 12;
            svg.appendChild(S.rect(b.x + b.w - 14 - w, y - V.badge * 0.82, w, V.badge + 5, { rx: 8, fill, opacity: op }));
            svg.appendChild(S.text(role, { x: b.x + b.w - 14 - w / 2, y, "text-anchor": "middle", "font-size": V.badge, "font-weight": 900, fill: ink, opacity: op, "font-family": "var(--font-mono)" }));
          }
          if (isPK) svg.appendChild(S.line(b.x + 16, y + V.attr * 0.3, b.x + 16 + name.length * V.attr * 0.6, y + V.attr * 0.3, { stroke: "var(--c-gold-600)", "stroke-width": 1.5, opacity: op }));
        });
      });

      const s = pos.students, c = pos.classes, e = pos.enroll;
      const showCard = focus === "all" || focus === "card";
      const card = (x, y, dir, op) => {
        [0, 1, 2].forEach((k) => {
          svg.appendChild(S.line(x, y, x - dir * 13, y - 9 + k * 9, { stroke: "var(--c-teal)", "stroke-width": 1.6, opacity: op }));
        });
      };
      const pill = (cx, cy, op) => {
        const w = 5 * V.card * 0.62 + 16, h = V.card + 8;
        svg.appendChild(S.rect(cx - w / 2, cy - h / 2, w, h, { rx: h / 2, fill: "var(--c-surface-3)", stroke: "var(--c-line)", opacity: showCard ? 1 : 0.3 }));
        svg.appendChild(S.text("1 : N", { x: cx, y: cy + V.card * 0.35, "text-anchor": "middle", "font-size": V.card, "font-weight": 800, fill: "var(--c-ink-2)", "font-family": "var(--font-mono)", opacity: showCard ? 1 : 0.3 }));
      };
      if (compact) {
        const ax = s.x + 46, bx = c.x + c.w - 46, midY = (e.y + e.h + s.y) / 2;
        svg.appendChild(S.arrow(ax, e.y + e.h, ax, s.y - 6, { stroke: "var(--c-teal)", width: 2, bow: 0 }));
        card(ax, e.y + e.h + 2, 1, showCard ? 1 : 0.25);
        pill(ax + 42, midY, showCard);
        svg.appendChild(S.arrow(bx, e.y + e.h, bx, c.y - 6, { stroke: "var(--c-teal)", width: 2, bow: 0 }));
        card(bx, e.y + e.h + 2, 1, showCard ? 1 : 0.25);
        pill(bx - 42, midY, showCard);
      } else {
        svg.appendChild(S.arrow(e.x + 70, e.y, s.x + 70, s.y + s.h, { stroke: "var(--c-teal)", width: 2, bow: 0 }));
        card(e.x + 70, e.y - 1, 1, showCard ? 1 : 0.25);
        pill(e.x + 70, e.y - 30, showCard);
        svg.appendChild(S.arrow(e.x + 180, e.y, c.x + 180, c.y + c.h, { stroke: "var(--c-teal)", width: 2, bow: 0 }));
        card(e.x + 180, e.y - 1, 1, showCard ? 1 : 0.25);
        pill(e.x + 180, e.y - 30, showCard);
      }

      figWrap.innerHTML = ""; figWrap.appendChild(svg);

      const caps = {
        all: ["كل جدول ليه مفتاح أساسي، والعلاقة بتتعمل بمفتاح خارجي بيشاور على المفتاح الأساسي في الجدول التاني.",
              "Every table has a primary key, and a relationship is built with a foreign key pointing at another table's primary key."],
        pk: ["المفتاح الأساسي بيميّز كل صف بشكل فريد. في ENROLLMENTS المفتاح مركّب من (student_id, class_id, term).",
             "The primary key uniquely identifies each row. In ENROLLMENTS it is composite: (student_id, class_id, term)."],
        fk: ["المفتاح الخارجي هو اللي بيخلّي العلاقة موجودة فعلًا: ENROLLMENTS.student_id بيشاور على STUDENTS.student_id، وENROLLMENTS.class_id بيشاور على CLASSES.class_id — وده اللي بيرسم العلاقتين اللي على الشاشة.",
             "The foreign key is what makes the relationship real: ENROLLMENTS.student_id points at STUDENTS.student_id, and ENROLLMENTS.class_id points at CLASSES.class_id, which is what draws the two lines on screen."],
        card: ["علاقة متعدد-لمتعدد (many-to-many) بين الطلاب والفصول بتتحل بجدول ربط ENROLLMENTS، وكل علاقة فيه 1:N.",
               "The many-to-many relationship between students and classes is resolved by the ENROLLMENTS junction table, and each side is 1:N."],
      }[focus];
      api.caption(caps[0], caps[1]);
    }
    /* crossing the breakpoint swaps canvases, so a rotation or a window drag
       lands on the variant that fits */
    const ro = new ResizeObserver(() => {
      const now = host.clientWidth > 0 && host.clientWidth < 380;
      if (now !== mode) draw();
    });
    ro.observe(host);

    draw();
    return { start() {}, pause() {}, reset() { focus = "all"; [...chips.querySelectorAll("[data-focus]")].forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.focus === "all"))); draw(); }, destroy() { ro.disconnect(); figWrap.innerHTML = ""; } };
  });
})();
