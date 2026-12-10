/* EBDA Visual Lessons — scene shell.
 *
 * One scene is on screen at a time. The shell owns: language, scene navigation,
 * the narration button, the step controls of the active visual, and the diagram
 * loader. The visual itself is owned by a registered sim or by a static SVG.
 */
(function () {
  "use strict";
  const D = window.VL_LESSONS;
  const params = new URLSearchParams(location.search);
  const state = {
    lessonId: params.get("lesson") || "",
    sceneIndex: Number(params.get("scene") || 1) - 1,
    lang: params.get("lang") || D.defaultLang || "en",
    sim: null,
    clock: null,
    playing: false,
    resume: false,
  };
  const $ = (s, r) => (r || document).querySelector(s);

  /* ---------- language ---------- */
  function applyLang() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
    document.body.classList.toggle("is-ar", state.lang === "ar");
    document.querySelectorAll("[data-lang]").forEach((n) => {
      n.style.display = n.dataset.lang === state.lang ? "" : "none";
    });
    document.querySelectorAll("[data-lang-btn]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.langBtn === state.lang)));
  }
  const t = (obj) => (obj && (obj[state.lang] || obj.en || obj.ar)) || "";
  /* Arabic copy next to Latin digits reorders in bidi; isolate every number. */
  /* Arabic scene counter is written in words: mixed Arabic+digits reorders in bidi
     (the "٤ من ١" bug), words have no direction ambiguity at all. */
  const ORD = ["الأول", "التاني", "التالت", "الرابع", "الخامس", "السادس", "السابع", "الثامن"];
  const CNT = ["واحد", "اتنين", "تلاتة", "أربعة", "خمسة", "ستة", "سبعة", "تمانية"];
  /* i is 1-based (the scene the reader is on), the word lists are 0-based. */
  const sceneLabel = (i, total) => state.lang === "ar"
    ? "المشهد " + (ORD[i - 1] || i.toLocaleString("ar-EG")) + " من " + (CNT[total - 1] || total.toLocaleString("ar-EG"))
    : "Scene " + i + " of " + total;
  const footer = '<footer class="vl-lesson" style="padding-top:0"><p class="vl-note">' +
    t({ en: "EBDA Learning · visual learning system.",
        ar: "EBDA Learning · نظام التعلّم البصري." }) +
    "</p></footer>";

  /* ---------- gallery ---------- */
  function renderGallery() {
    const app = $("#app");
    /* The count is read from the lesson data, never typed by hand, so the title
       stays right as lessons are added. Arabic counts 3-10 with a plural and
       11+ with a singular, and writes the number in Arabic-Indic digits. */
    const total = D.lessons.length;
    const arTotal = total.toLocaleString("ar-EG");
    const titleEn = total + " lessons, one visual language";
    const titleAr = (total <= 10 ? arTotal + " دروس بلغة بصرية واحدة" : arTotal + " درس بلغة بصرية واحدة");
    app.innerHTML =
      '<header class="vl-lesson__head"><div><span class="vl-eyebrow" data-lang="en">Visual learning system · lessons</span>' +
      '<span class="vl-eyebrow" data-lang="ar">نظام التعلّم البصري · دروس</span>' +
      '<h1 class="vl-title" data-lang="en">' + titleEn + '</h1>' +
      '<h1 class="vl-title" data-lang="ar">' + titleAr + '</h1>' +
      '<p class="vl-subtitle" data-lang="en">Each lesson explains one idea per scene: a large correct visual, a short explanation, one interaction, then the next scene.</p>' +
      '<p class="vl-subtitle" data-lang="ar">كل درس بيشرح فكرة واحدة في كل مشهد: رسم كبير صحيح، شرح قصير، تفاعل واحد، وبعدها المشهد اللي بعده.</p></div></header>' +
      '<div class="vl-gallery">' +
      D.lessons.map((l) =>
        '<a class="vl-tile" href="?lesson=' + encodeURIComponent(l.id) + "&lang=" + state.lang + '">' +
          '<div class="vl-tile__art"><b>' + (l.mark || "∑") + "</b></div>" +
          "<div><h3>" + t(l.title) + "</h3><p>" + t(l.subtitle) + "</p></div>" +
          '<div class="vl-tile__meta"><span class="vl-tag" dir="ltr">' + l.scenes.length + (state.lang === "ar" ? " مشاهد" : " scenes") + "</span>" +
          '<span class="vl-tag">' + t(l.domain) + "</span></div></a>"
      ).join("") +
      "</div>" + footer;
    applyLang();
  }

  /* Which figures have a 300-unit variant is the manifest's business, not a
     list kept here by hand: a hand list silently went stale and left 36 mobile
     files on disk that no page ever asked for. */
  const MANIFEST_URL = "../assets/diagrams/manifest.json";
  /* The build writes the ratio table (visual-lessons/box.js) from the same
     manifest, so the box a scene reserves is the box the drawing will fill.
     Without it the shell paints, the figure lands two frames later and pushes
     the stage foot down: 0.35 of layout shift on a phone. */
  const BOX = (typeof window !== "undefined" && window.NTSS_BOX) || {};
  const DIAGRAMS = new Map();
  const manifestReady = fetch(MANIFEST_URL)
    .then((r) => (r.ok ? r.json() : { diagrams: [] }))
    .then((m) => { for (const d of m.diagrams || []) if (d && d.id) DIAGRAMS.set(d.id, d); return DIAGRAMS; })
    .catch(() => DIAGRAMS);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  /* aspect-ratio of the file this width will actually load */
  function reserveRatio(id) {
    const b = id && BOX[id];
    if (!b) return "";
    const parts = String(b).split("|");
    const narrow = window.matchMedia("(max-width: 720px)").matches;
    const vb = String((narrow ? parts[1] || parts[0] : parts[0] || parts[1]) || "").split("/").map(Number);
    if (!vb[0] || !vb[1]) return "";
    return vb[0] + " / " + vb[1];
  }
  function reserveStyle(id) {
    const r = reserveRatio(id);
    return r ? ' style="aspect-ratio:' + r + '"' : "";
  }
  function notesReserve(id) {
    const b = id && BOX[id];
    const n = b ? Number(String(b).split("|")[2] || 0) : 0;
    return n ? ' style="min-height:calc(' + n + ' * 1.7em)"' : "";
  }
  /* notes are page text and already in the manifest: written with the shell so
     they cannot arrive late and move the page */
  function notesMarkup(id) {
    const d = id && DIAGRAMS.get(id);
    if (!d || !Array.isArray(d.notes) || !d.notes.length) return "";
    return (
      '<div class="vl-figure__notes"' + notesReserve(id) + ">" +
      d.notes.map((n) => {
        const ar = (n && n.ar) || "", en = (n && n.en) || "";
        if (!ar && !en) return "";
        const dir = /[\u0600-\u06FF]/.test(ar) ? "" : ' dir="ltr"';
        return '<p class="vl-figure__note"><span data-lang="ar"' + dir + ">" + esc(ar) + '</span><span data-lang="en">' + esc(en) + "</span></p>";
      }).join("") +
      "</div>"
    );
  }
  const mobileIds = fetch(MANIFEST_URL)
    .then((r) => (r.ok ? r.json() : { diagrams: [] }))
    .then((m) => new Set((m.diagrams || []).filter((d) => d.mobileFile).map((d) => d.id)))
    .catch(() => new Set());
  /* ---------- diagrams ---------- */
  async function loadDiagram(host, id, opts) {
    /* the notes can belong to a sibling box: a drawing and its notes must not
       share one reserved aspect-ratio box, or the notes are pushed outside it */
    const noteHost = (opts && opts.notesHost) || host;
    try {
      /* narrow screens get the 300-unit variant: same figure, larger text */
      const narrow = window.matchMedia("(max-width: 720px)").matches;
      /* a figure the manifest gives a mobileFile is fetched as that file on a
         narrow screen; anything else keeps the desktop drawing */
      const withMobile = await mobileIds;
      let res = narrow && withMobile.has(id) ? await fetch("../assets/diagrams/" + id + ".mobile.svg") : null;
      const wanted = res ? id + ".mobile.svg" : id + ".svg";
      if (!res || !res.ok) res = await fetch("../assets/diagrams/" + id + ".svg");
      if (!res.ok) throw new Error(res.status);
      const text = await res.text();
      const doc = new DOMParser().parseFromString(text, "image/svg+xml");
      const svg = doc.documentElement;
      svg.removeAttribute("width");
      svg.removeAttribute("height");
      svg.classList.add("vl-figure");
      /* which file actually rendered: a page-level check reads this instead of
         trusting that the variant it expected is the one on screen */
      svg.setAttribute("data-file", wanted);
      /* the drawing keeps numbers and short labels; the sentence that explains
         it lives in the page so it stays readable when the figure shrinks */
      /* notes travel as JSON so each one stays its own paragraph: XML
         attribute normalisation would turn a newline separator into a space
         and glue two sentences together */
      let notes = [];
      try { notes = JSON.parse(svg.getAttribute("data-notes") || "[]"); } catch (e) { notes = []; }
      svg.removeAttribute("data-notes");
      svg.removeAttribute("data-note-ar");
      svg.removeAttribute("data-note-en");
      const svgEl = document.importNode(svg, true);
      const preNotes = noteHost.querySelector(".vl-figure__notes");
      if (preNotes) {
        /* same box: the drawing goes above its notes, exactly as before; split
           boxes: the notes are already in their own box below the drawing */
        if (noteHost === host) host.insertBefore(svgEl, preNotes); else host.appendChild(svgEl);
        applyLang();
        return;
      }
      host.innerHTML = "";
      host.appendChild(svgEl);
      const arLines = notes.map((n) => n.ar || "");
      const enLines = notes.map((n) => n.en || "");
      const lines = Math.max(arLines.length, enLines.length);
      for (let i = 0; i < lines; i++) {
        if (!arLines[i] && !enLines[i]) continue;
        const p = document.createElement("p");
        p.className = "vl-figure__note";
        const a = document.createElement("span"); a.setAttribute("data-lang", "ar"); a.textContent = arLines[i] || "";
        /* a note with no Arabic in it is a formula or an English sentence: keep
           it left-to-right so the RTL paragraph does not reverse its order */
        if (!/[\u0600-\u06FF]/.test(a.textContent)) a.setAttribute("dir", "ltr");
        const e = document.createElement("span"); e.setAttribute("data-lang", "en"); e.textContent = enLines[i] || "";
        p.appendChild(a); p.appendChild(e);
        noteHost.appendChild(p);
      }
      applyLang();
    } catch (e) {
      host.innerHTML = '<p class="vl-empty">Diagram unavailable: ' + id + "</p>";
    }
  }

  /* ---------- lesson ---------- */
  function renderLesson() {
    const lesson = D.lessons.find((l) => l.id === state.lessonId);
    if (!lesson) { renderGallery(); return; }
    const scene = lesson.scenes[state.sceneIndex];
    if (!scene) { state.sceneIndex = 0; renderLesson(); return; }

    const app = $("#app");
    app.innerHTML =
      '<div class="vl-progress" role="progressbar" aria-label="' + t({ en: "Lesson progress", ar: "تقدم الدرس" }) + '" aria-valuemin="1" aria-valuemax="' + lesson.scenes.length + '" aria-valuenow="' + (state.sceneIndex + 1) + '">' +
      lesson.scenes.map((_, i) => '<span class="vl-progress__seg" data-state="' + (i < state.sceneIndex ? "done" : i === state.sceneIndex ? "on" : "") + '"></span>').join("") +
      "</div>" +
      '<header class="vl-lesson__head">' +
        '<div style="min-width:0"><span class="vl-eyebrow">' + t(lesson.domain) + " · " + t(lesson.grade) + "</span>" +
        '<h1 class="vl-title">' + t(lesson.title) + "</h1></div>" +
      "</header>" +
      '<div class="vl-body">' +
        '<section class="vl-stage" aria-live="polite">' +
          '<div class="vl-stage__bar"><span class="vl-stage__label">' + t(scene.stageLabel || { en: "Visual", ar: "الرسم" }) + "</span>" +
            '<span class="vl-steps" id="scene-steps"></span></div>' +
          '<div class="vl-stage__canvas" id="scene-canvas"' + reserveStyle(scene.diagram) + ">" + notesMarkup(scene.diagram) + "</div>" +
          '<div class="vl-stage__foot" id="scene-foot"></div>' +
        "</section>" +
        '<aside class="vl-rail">' +
          '<div class="vl-card vl-card--tint">' +
            '<span class="vl-card__label">' + sceneLabel(state.sceneIndex + 1, lesson.scenes.length) + "</span>" +
            '<h2 class="vl-scene-title" id="scene-title">' + t(scene.title) + "</h2>" +
            '<p class="vl-explain" id="scene-caption">' + t(scene.caption || scene.lead) + "</p>" +
            '<div class="vl-listen" style="margin-top:12px">' +
              '<button class="vl-btn vl-btn--sm" id="listen" type="button"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 8a5 5 0 0 1 0 8"/></svg>' + t({ en: "Listen", ar: "استماع" }) + "</button>" +
              '<span class="vl-listen__note" id="listen-note">' + t({ en: "Browser voice, word highlight follows the speech.", ar: "صوت المتصفح، والتظليل بيتحرك مع النطق." }) + "</span>" +
            "</div>" +
          "</div>" +
          '<div class="vl-card">' +
            '<span class="vl-card__label">' + t({ en: "What to notice", ar: "خد بالك من إيه" }) + "</span>" +
            '<div class="vl-explain" id="scene-body">' + scene.body.map((p) => "<p>" + t(p) + "</p>").join("") + "</div>" +
            (scene.keyline ? '<div class="vl-keyline" style="margin-top:14px"><svg viewBox="0 0 24 24"><path d="M12 2v20M2 12h20"/></svg><span>' + t(scene.keyline) + "</span></div>" : "") +
          "</div>" +
          (scene.source ? '<div class="vl-card vl-card--flat"><span class="vl-card__label">' + t({ en: "Source", ar: "المصدر" }) + '</span><p class="vl-note" dir="ltr" style="text-align:start">' + scene.source + "</p></div>" : "") +
        "</aside>" +
      "</div>" +
      '<nav class="vl-nav">' +
        '<button class="vl-btn" id="prev-scene" type="button">' + t({ en: "Back", ar: "رجوع" }) + "</button>" +
        '<span class="vl-nav__pos" dir="ltr">' + (state.sceneIndex + 1) + " / " + lesson.scenes.length + "</span>" +
        '<span class="vl-nav__spacer"></span>' +
        '<a class="vl-btn vl-btn--ghost" href="?lang=' + state.lang + '">' + t({ en: "All lessons", ar: "كل الدروس" }) + "</a>" +
        (state.sceneIndex >= lesson.scenes.length - 1
          ? '<a class="vl-btn vl-btn--primary" id="finish-lesson" href="?lang=' + state.lang + '">' + t({ en: "Finish lesson", ar: "خلصت الدرس" }) + "</a>"
          : '<button class="vl-btn vl-btn--primary" id="next-scene" type="button">' + t({ en: "Next scene", ar: "المشهد التالي" }) + "</button>") +
      "</nav>" +
      footer +
      '<div class="vl-source"><span>' + t({ en: "Lesson", ar: "الدرس" }) + ": " + t(lesson.title) + " · " + t(lesson.grade) + "</span>" +
      "<span>" + t({ en: "Curriculum reference", ar: "المرجع في المنهج" }) + ": " + t(lesson.curriculum) + "</span>" +
      "<span>" + t({ en: "Visuals in this lesson", ar: "الرسومات في الدرس" }) + ": " + lesson.scenes.filter((s) => s.sim || s.diagram).length + "</span></div>";

    applyLang();
    mountScene(lesson, scene);

    $("#prev-scene").onclick = () => go(state.sceneIndex - 1);
    const nextBtn = $("#next-scene");
    if (nextBtn) nextBtn.onclick = () => go(state.sceneIndex + 1);
    $("#listen").onclick = () => listen(scene);
    document.onkeydown = (e) => {
      if (e.target.matches("input, select, textarea")) return;
      if (e.key === "ArrowRight" && state.lang === "en") go(state.sceneIndex + 1);
      if (e.key === "ArrowLeft" && state.lang === "en") go(state.sceneIndex - 1);
    };
    const url = new URL(location.href);
    url.searchParams.set("lesson", lesson.id);
    url.searchParams.set("scene", String(state.sceneIndex + 1));
    url.searchParams.set("lang", state.lang);
    history.replaceState(null, "", url);
  }

  function go(i) {
    const lesson = D.lessons.find((l) => l.id === state.lessonId);
    if (!lesson) return;
    if (i < 0 || i >= lesson.scenes.length) return;
    stopPlay();
    stopClock();
    window.VL.engine.unmount();
    window.VL.narration.stop();
    state.sceneIndex = i;
    renderLesson();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function stopClock() { if (state.clock) { state.clock.pause(); state.clock = null; } }
  /* The player is one control over two kinds of motion: a sim that exposes
     step() is advanced by the clock, and a sim that only exposes start/pause
     plays its own animation. Both stop through stopPlay so the label, the
     aria state and the motion never disagree. */
  function stopPlay() {
    if (state.playing && state.sim && typeof state.sim.pause === "function") state.sim.pause();
    state.playing = false;
    setPlay(false);
  }
  function setPlay(on) {
    const b = $("#sim-play");
    if (!b) return;
    b.textContent = on ? t({ en: "Pause", ar: "إيقاف" }) : t({ en: "Play", ar: "تشغيل" });
    b.setAttribute("aria-pressed", String(!!on));
  }

  function mountScene(lesson, scene) {
    const canvas = $("#scene-canvas");
    const foot = $("#scene-foot");
    const stepsEl = $("#scene-steps");
    foot.innerHTML = "";
    stepsEl.innerHTML = "";

    if (scene.custom && window.VL_CUSTOM && window.VL_CUSTOM[scene.custom]) {
      canvas.classList.add("vl-stage__canvas--plain", "vl-stage__canvas--figure");
      canvas.innerHTML = window.VL_CUSTOM[scene.custom](state.lang);
      applyLang();
      return;
    }
    if (scene.diagram && scene.sim) {
      mountFigureAndSim(canvas, scene);
      return;
    }
    if (scene.diagram && !scene.sim) {
      canvas.classList.add("vl-stage__canvas--plain", "vl-stage__canvas--figure");
      loadDiagram(canvas, scene.diagram);
      return;
    }
    canvas.classList.remove("vl-stage__canvas--plain", "vl-stage__canvas--figure");
    const host = document.createElement("div");
    host.className = "vl-sim-host";
    host.style.cssText = "width:100%;display:grid;place-items:center";
    canvas.innerHTML = "";
    canvas.appendChild(host);
    mountSim(host, scene);
  }

  /* A scene can carry a drawing and a simulator at once. The drawing keeps the
     box the shell reserved for it, and its notes; the simulator gets a host of
     its own, outside that aspect ratio. Left inside the drawing's box the sim is
     squeezed into a shape that is not its own, and it spills out of the stage. */
  function mountFigureAndSim(canvas, scene) {
    const ratio = reserveRatio(scene.diagram);
    const notes = canvas.querySelector(".vl-figure__notes");
    /* the reserved box holds the drawing and nothing else: notes inside it would
       be pushed past its aspect ratio and land on top of the simulator */
    const figure = document.createElement("div");
    figure.className = "vl-stage__canvas--plain vl-stage__canvas--figure vl-figure-host";
    figure.style.cssText = "width:100%;padding:0" + (ratio ? ";aspect-ratio:" + ratio : "");
    const notesBox = document.createElement("div");
    notesBox.className = "vl-figure-notes-host";
    if (notes) notesBox.appendChild(notes);
    canvas.removeAttribute("style");
    canvas.innerHTML = "";
    canvas.appendChild(figure);
    canvas.appendChild(notesBox);
    const simHost = document.createElement("div");
    simHost.className = "vl-sim-host";
    simHost.style.cssText = "width:100%;display:grid;place-items:center;margin-top:16px";
    canvas.appendChild(simHost);
    loadDiagram(figure, scene.diagram, { notesHost: notesBox });
    mountSim(simHost, scene);
  }

  function mountSim(host, scene) {
    const foot = $("#scene-foot");
    const stepsEl = $("#scene-steps");
    state.sim = window.VL.engine.mount(host, { sim: scene.sim }, {
      lang: state.lang,
      onCaption: (ar, en) => {
        const el = $("#scene-caption");
        if (el) el.textContent = state.lang === "ar" ? ar : en;
      },
      onAnnounce: () => {},
    });

    if (!state.sim) return;
    /* Play is mounted only for a sim that can actually advance. The interactive
       sims (a slider, a set of chips, a redraw on input) have no steps: their
       start() is a stub, so a Play button next to them would be a control that
       does nothing, which is worse than no control. Those keep Reset, and their
       own controls live inside the canvas. */
    const canStep = typeof state.sim.step === "function";
    if (!canStep && typeof state.sim.reset !== "function") return;

    foot.innerHTML =
      (canStep ? '<button class="vl-btn vl-btn--sm" id="sim-back" type="button">' + t({ en: "Step back", ar: "خطوة للخلف" }) + "</button>" +
        '<button class="vl-btn vl-btn--sm vl-btn--primary" id="sim-step" type="button">' + t({ en: "Step", ar: "خطوة" }) + "</button>" +
        '<button class="vl-btn vl-btn--sm" id="sim-play" type="button" aria-pressed="false">' + t({ en: "Play", ar: "تشغيل" }) + "</button>" : "") +
      '<button class="vl-btn vl-btn--sm vl-btn--ghost" id="sim-reset" type="button">' + t({ en: "Reset", ar: "إعادة" }) + "</button>";

    const sync = () => {
      const b = $("#sim-back"), s = $("#sim-step");
      if (b) b.disabled = state.sim.canBack === false;
      if (s) s.disabled = state.sim.canStep === false;
    };
    if (canStep) {
      $("#sim-back").onclick = () => { stopPlay(); stopClock(); state.sim.back && state.sim.back(); sync(); };
      $("#sim-step").onclick = () => { stopPlay(); stopClock(); state.sim.step(); sync(); };
    }
    $("#sim-reset").onclick = () => { stopPlay(); stopClock(); state.sim.reset && state.sim.reset(); sync(); };
    /* Only a sim that can advance has a Play button. Assigning the handler
       unconditionally threw on the six sims that cannot, and the throw took the
       rest of the boot with it: the Back, Next and Listen handlers are attached
       after this call, so navigation died on every scene whose sim has no
       step(). */
    if (canStep) {
      $("#sim-play").onclick = () => {
        if (state.clock && state.clock.running) { stopClock(); setPlay(false); return; }
        if (state.playing) { stopPlay(); return; }
        state.clock = window.VL.engine.createClock(() => {
          if (!state.sim || state.sim.canStep === false) { stopClock(); setPlay(false); return; }
          state.sim.step(); sync();
        }, 900);
        setPlay(true);
        state.clock.start();
      };
    }
    sync();
  }

  /* ---------- narration ---------- */
  /* narration reads the sentence, not the markup: strip inline tags and
     entities so the speech and the word highlight show plain text */
  function plain(html) {
    return String(html == null ? "" : html)
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/\s+/g, " ").trim();
  }

  function listen(scene) {
    const btn = $("#listen");
    const note = $("#listen-note");
    if (window.VL.narration.speaking) { window.VL.narration.stop(); btn.setAttribute("aria-pressed", "false"); return; }
    if (!window.VL.narration.supported()) { note.textContent = t({ en: "This browser has no speech voice.", ar: "المتصفح ده مفيش فيه صوت نطق." }); return; }
    const text = plain(t(scene.caption || scene.lead)) + " " + scene.body.map((p) => plain(t(p))).join(" ");
    const el = $("#scene-caption");
    const words = text.split(/\s+/).filter(Boolean);
    el.innerHTML = words.map((w) => '<span class="w">' + w.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])) + "</span>").join(" ");
    const spans = el.querySelectorAll(".w");
    btn.setAttribute("aria-pressed", "true");
    window.VL.narration.speak(text, {
      lang: state.lang,
      onWord: (i) => {
        spans.forEach((s, k) => { s.dataset.speak = k === i ? "1" : "0"; });
      },
      onEnd: () => {
        btn.setAttribute("aria-pressed", "false");
        spans.forEach((s) => { s.dataset.speak = "0"; });
        el.innerHTML = t(scene.caption || scene.lead);
      },
    });
  }

  /* ---------- boot ---------- */
  function boot() {
    document.querySelectorAll("[data-lang-btn]").forEach((b) => {
      b.onclick = () => {
        state.lang = b.dataset.langBtn;
        window.VL.narration.stop();
        window.VL.engine.unmount();
        if (state.lessonId) renderLesson(); else renderGallery();
      };
    });
    if (state.lessonId) renderLesson(); else renderGallery();
    applyLang();
    /* a hidden tab or a student who left the page must not keep animating:
       the shell's clock and the sim's own animation both stop here. What was
       playing is remembered so coming back resumes the same motion once,
       instead of starting a second loop on top of the first. */
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        state.resume = !!(state.playing || (state.clock && state.clock.running));
        stopPlay(); stopClock();
        if (state.sim && typeof state.sim.pause === "function") state.sim.pause();
        return;
      }
      if (!state.resume) return;
      state.resume = false;
      const play = $("#sim-play");
      if (play) play.click();
    });
    window.addEventListener("pagehide", () => {
      state.resume = false;
      stopPlay(); stopClock();
      if (state.sim && typeof state.sim.pause === "function") state.sim.pause();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
