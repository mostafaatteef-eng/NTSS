/* Sim: entity–relationship model with keys and cardinality. */
(function () {
  "use strict";
  const S = window.VL.svg, E = window.VL.engine;

  const ENTITIES = [
    {
      id: "students", title: "STUDENTS", x: 40, y: 60,
      attrs: [["student_id", "PK"], ["name", ""], ["email", ""], ["class_id", "FK"]],
    },
    {
      id: "classes", title: "CLASSES", x: 470, y: 60,
      attrs: [["class_id", "PK"], ["teacher", ""], ["room", ""]],
    },
    {
      id: "enroll", title: "ENROLLMENTS", x: 255, y: 268,
      attrs: [["student_id", "PK,FK"], ["class_id", "PK,FK"], ["term", "PK"], ["grade", ""]],
    },
  ];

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
    root.append(chips, figWrap);
    host.appendChild(root);
    chips.addEventListener("click", (e) => {
      const b = e.target.closest("[data-focus]"); if (!b) return;
      focus = b.dataset.focus;
      [...chips.querySelectorAll("[data-focus]")].forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.focus === focus)));
      draw();
    });

    function draw() {
      const svg = S.svg({ viewBox: `0 0 ${W} ${H}`, label: "entity relationship diagram" });
      svg.classList.add("vl-figure");
      svg.appendChild(S.defs({ ink: "var(--c-ink-3)", teal: "var(--c-teal)" }));

      const boxH = (n) => 44 + n * 26 + 10;
      const pos = {};
      ENTITIES.forEach((en) => {
        const h = boxH(en.attrs.length);
        pos[en.id] = { x: en.x, y: en.y, w: 250, h };
        const dim = focus === "pk" || focus === "fk";
        svg.appendChild(S.rect(en.x, en.y, 250, h, { rx: 14, fill: "var(--c-surface)", stroke: dim ? "var(--c-line)" : "var(--c-turquoise)", "stroke-width": dim ? 1.5 : 2 }));
        svg.appendChild(S.rect(en.x, en.y, 250, 36, { rx: 14, fill: "var(--c-teal)" }));
        svg.appendChild(S.rect(en.x, en.y + 24, 250, 12, { fill: "var(--c-teal)" }));
        svg.appendChild(S.text(en.title, { x: en.x + 16, y: en.y + 24, "font-size": 12.5, "font-weight": 900, fill: "#fff", "letter-spacing": 0.6, "font-family": "var(--font-mono)" }));

        en.attrs.forEach((a, i) => {
          const y = en.y + 60 + i * 26;
          const isPK = a[1].includes("PK"), isFK = a[1].includes("FK");
          const show = focus === "all" || (focus === "pk" && isPK) || (focus === "fk" && isFK);
          const op = show ? 1 : 0.28;
          svg.appendChild(S.text(a[0], { x: en.x + 16, y, "font-size": 12, fill: "var(--c-ink)", opacity: op, "font-family": "var(--font-mono)", "font-weight": isPK ? 800 : 500 }));
          if (a[1]) {
            const fill = isPK ? "var(--c-gold)" : "var(--c-turquoise-100)";
            const ink = isPK ? "var(--c-ink)" : "var(--c-teal)";
            const w = a[1].length * 7 + 12;
            svg.appendChild(S.rect(en.x + 226 - w, y - 12, w, 17, { rx: 8, fill, opacity: op }));
            svg.appendChild(S.text(a[1], { x: en.x + 226 - w / 2, y, "text-anchor": "middle", "font-size": 8.5, "font-weight": 900, fill: ink, opacity: op, "font-family": "var(--font-mono)" }));
          }
          if (isPK) svg.appendChild(S.line(en.x + 16, y + 5, en.x + 16 + a[0].length * 7.2, y + 5, { stroke: "var(--c-gold-600)", "stroke-width": 1.5, opacity: op }));
        });
      });

      /* relationships with crow's feet */
      const s = pos.students, c = pos.classes, e = pos.enroll;
      const showCard = focus === "all" || focus === "card";
      const card = (x, y, dir, op) => {
        /* crow's foot pointing left (dir=-1) or right (dir=1) */
        const d = dir;
        [0, 1, 2].forEach((k) => {
          svg.appendChild(S.line(x, y, x - d * 13, y - 9 + k * 9, { stroke: "var(--c-teal)", "stroke-width": 1.6, opacity: op }));
        });
      };
      /* students 1 --- * enrollments */
      svg.appendChild(S.arrow(e.x + 70, e.y, s.x + 70, s.y + s.h, { stroke: "var(--c-teal)", width: 2, bow: 0 }));
      card(e.x + 70, e.y - 1, 1, showCard ? 1 : 0.25);
      svg.appendChild(S.rect(e.x + 40, e.y - 34, 60, 22, { rx: 11, fill: "var(--c-surface-3)", stroke: "var(--c-line)", opacity: showCard ? 1 : 0.3 }));
      svg.appendChild(S.text("1 : N", { x: e.x + 70, y: e.y - 19, "text-anchor": "middle", "font-size": 10, "font-weight": 800, fill: "var(--c-ink-2)", "font-family": "var(--font-mono)", opacity: showCard ? 1 : 0.3 }));
      /* classes 1 --- * enrollments */
      svg.appendChild(S.arrow(e.x + 180, e.y, c.x + 180, c.y + c.h, { stroke: "var(--c-teal)", width: 2, bow: 0 }));
      card(e.x + 180, e.y - 1, 1, showCard ? 1 : 0.25);
      svg.appendChild(S.rect(e.x + 150, e.y - 34, 60, 22, { rx: 11, fill: "var(--c-surface-3)", stroke: "var(--c-line)", opacity: showCard ? 1 : 0.3 }));
      svg.appendChild(S.text("1 : N", { x: e.x + 180, y: e.y - 19, "text-anchor": "middle", "font-size": 10, "font-weight": 800, fill: "var(--c-ink-2)", "font-family": "var(--font-mono)", opacity: showCard ? 1 : 0.3 }));

      figWrap.innerHTML = ""; figWrap.appendChild(svg);

      const caps = {
        all: ["كل جدول ليه مفتاح أساسي، والعلاقة بتتعمل بمفتاح خارجي بيشاور على المفتاح الأساسي في الجدول التاني.",
              "Every table has a primary key, and a relationship is built with a foreign key pointing at another table's primary key."],
        pk: ["المفتاح الأساسي بيميّز كل صف بشكل فريد. في ENROLLMENTS المفتاح مركّب من (student_id, class_id, term).",
             "The primary key uniquely identifies each row. In ENROLLMENTS it is composite: (student_id, class_id, term)."],
        fk: ["المفتاح الخارجي هو اللي بيخلّي العلاقة موجودة فعلًا: class_id في STUDENTS بيشاور على CLASSES.class_id.",
             "The foreign key is what makes the relationship real: class_id in STUDENTS points at CLASSES.class_id."],
        card: ["علاقة متعدد-لمتعدد (many-to-many) بين الطلاب والفصول بتتحل بجدول ربط ENROLLMENTS، وكل علاقة فيه 1:N.",
               "The many-to-many relationship between students and classes is resolved by the ENROLLMENTS junction table, and each side is 1:N."],
      }[focus];
      api.caption(caps[0], caps[1]);
    }
    draw();
    return { start() {}, pause() {}, reset() { focus = "all"; [...chips.querySelectorAll("[data-focus]")].forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.focus === "all"))); draw(); }, destroy() { figWrap.innerHTML = ""; } };
  });
})();
