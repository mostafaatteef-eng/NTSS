/* Motion layer: step-by-step playback of a scene's own parts.
 *
 * Stage 5 of the master prompt (§14 Professional Motion Graphics, §15
 * Audio-Visual Synchronization). There is no video file and no external
 * service: a scene registers its parts, the player reveals them one at a time
 * and can be paused, restarted and stepped.
 *
 * Rules the player enforces, because they are the ones that break in practice:
 *   - nothing animates while paused: the timer is cleared, not ignored;
 *   - prefers-reduced-motion turns auto-advance off, manual steps still work;
 *   - a hidden tab and a destroyed scene both stop playback;
 *   - no requestAnimationFrame loop: one setTimeout per advance.
 */
(function () {
  "use strict";

  const E = window.VL && window.VL.engine;

  /* One source for the words, so Arabic and English cannot drift apart. */
  const T = {
    play: { ar: "شغّل", en: "Play" },
    pause: { ar: "إيقاف", en: "Pause" },
    restart: { ar: "من الأول", en: "Restart" },
    prev: { ar: "السابق", en: "Back" },
    next: { ar: "التالي", en: "Next" },
    step: { ar: "خطوة", en: "Step" },
    reduced: { ar: "الحركة التلقائية متوقفة حسب إعداد جهازك.", en: "Auto-play is off because your device asks for reduced motion." },
  };
  const L = (lang, k) => (lang === "ar" ? T[k].ar : T[k].en);
  /* Four words plus a counter do not fit on one 262px row, and wrapping the
     transport controls onto two lines is worse than a symbol: the compact row
     keeps the glyph and carries the word as aria-label and title. */
  /* The arrows follow the reading direction, not the Latin convention: in a
     right-to-left row "next" is the left arrow. Play and pause never flip. */
  /* U+2039/U+203A are bidi-mirrored: in a right-to-left run the browser draws
     "›" as "‹" on its own, which silently flipped the arrows. Each glyph is
     wrapped in an LTR isolate so the character that is written is the
     character that is drawn. */
  const iso = (g) => "\u2066" + g + "\u2069";
  const glyphs = (lang) => ({
    play: iso("\u25B6"),
    pause: iso("\u23F8"),
    restart: iso("\u21BA"),
    prev: iso(lang === "ar" ? "\u203A" : "\u2039"),
    next: iso(lang === "ar" ? "\u2039" : "\u203A"),
  });

  /* Latin digits and a slash in an Arabic row get reordered by the bidi
     algorithm, so the counter is wrapped in an LTR isolate. */
  const counter = (i, n) => "\u2066" + (i + 1) + " / " + n + "\u2069";

  /* marks: [{ at: "<word that starts this step>", step: n }] in speech order.
     The caption is split on whitespace exactly the way the boundary handler
     counts words, so a word index from the browser lands on the same token. */
  function wordIndex(text, needle) {
    const words = String(text || "").trim().split(/\s+/);
    const target = String(needle).trim();
    for (let i = 0; i < words.length; i++) if (words[i].indexOf(target) >= 0) return i;
    return -1;
  }
  function stepForWord(marks, index) {
    let step = marks.length ? marks[0].step : 0;
    for (const m of marks) if (m.wordIndex >= 0 && index >= m.wordIndex) step = m.step;
    return step;
  }

  function player(host, opts) {
    const lang = opts.lang === "ar" ? "ar" : "en";
    const count = Math.max(1, opts.count | 0);
    const interval = Math.max(600, opts.interval || 2200);
    const reduced = !!(E && E.reduced && E.reduced());
    let index = opts.start == null ? 0 : opts.start;
    let timer = null;
    let playing = false;
    let destroyed = false;

    const wrap = document.createElement("div");
    wrap.className = "vl-motion";
    wrap.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    wrap.style.cssText = "display:flex;flex-wrap:nowrap;align-items:center;gap:6px;justify-content:center;margin:10px auto 0;max-width:460px";

    const compact = opts.compact != null ? !!opts.compact : (host.clientWidth > 0 && host.clientWidth < 380);
    const GLYPH = glyphs(lang);
    const btn = (key, onClick) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "vl-chip";
      /* 44px targets, the same as .vl-chip: the row fits because the gaps and
         the counter shrank, not because the buttons did. */
      b.style.cssText = "font-size:12px;min-height:44px;padding:8px " + (compact ? "8px" : "12px") + ";min-width:44px";
      b.dataset.key = key;
      b.setAttribute("aria-label", L(lang, key));
      b.title = L(lang, key);
      b.textContent = compact ? GLYPH[key] : L(lang, key);
      b.addEventListener("click", onClick);
      return b;
    };

    const out = document.createElement("span");
    out.style.cssText = "font-family:var(--font-mono);font-size:12px;font-weight:700;color:var(--c-ink-2);min-width:44px;text-align:center";

    const playBtn = btn("play", () => (playing ? pause() : play()));
    const restartBtn = btn("restart", () => { go(0); play(); });
    const prevBtn = btn("prev", () => { pause(); go(index - 1); });
    const nextBtn = btn("next", () => { pause(); go(index + 1); });

    wrap.append(restartBtn, prevBtn, playBtn, nextBtn, out);

    const note = document.createElement("p");
    note.className = "vl-note";
    note.style.cssText = "font-size:12px;margin:4px 0 0;text-align:center;color:var(--c-ink-3);display:none";
    note.textContent = L(lang, "reduced");
    if (reduced) note.style.display = "";

    function paint() {
      out.textContent = counter(index, count);
      prevBtn.disabled = index <= 0;
      nextBtn.disabled = index >= count - 1;
      const pk = playing ? "pause" : "play";
      playBtn.textContent = compact ? GLYPH[pk] : L(lang, pk);
      playBtn.setAttribute("aria-label", L(lang, pk));
      playBtn.title = L(lang, pk);
      playBtn.setAttribute("aria-pressed", String(playing));
    }

    function go(i) {
      if (destroyed) return;
      const next = Math.min(count - 1, Math.max(0, i));
      if (next === index) { paint(); return; }
      index = next;
      opts.onStep(index);
      paint();
    }

    function tick() {
      timer = null;
      if (!playing || destroyed) return;
      if (index >= count - 1) { pause(); return; }
      go(index + 1);
      if (playing) timer = setTimeout(tick, interval);
    }

    function play() {
      if (destroyed || reduced) return;
      playing = true;
      if (index >= count - 1) go(0);
      if (timer) clearTimeout(timer);
      timer = setTimeout(tick, interval);
      paint();
    }

    function pause() {
      playing = false;
      if (timer) { clearTimeout(timer); timer = null; }
      paint();
    }

    /* Follow the running narration instead of a clock: the step changes when
       the word that introduces it is actually spoken, and the timer stays off. */
    let unsub = null;
    let marks = [];
    function setSpeech(caption, given) {
      /* Declared in speech order, and kept that way: sorting by index would
         reorder steps the author deliberately placed out of sentence order. */
      marks = (given || []).map((m) => ({ step: m.step, wordIndex: wordIndex(caption, m.at) }));
      return marks;
    }
    function follow() {
      if (unsub || !(window.VL && window.VL.narration && window.VL.narration.subscribe)) return false;
      unsub = window.VL.narration.subscribe((index) => {
        if (destroyed || !marks.length) return;
        const want = stepForWord(marks, index);
        if (timer) { clearTimeout(timer); timer = null; }
        playing = false;
        go(want);
      });
      return true;
    }

    /* A hidden tab stops the advance; coming back resumes the same playback
       once. The timer is cleared before play() starts a new one, so returning
       can never leave two timers advancing the same scene. */
    let wasPlaying = false;
    function onVisibility() {
      if (document.hidden) { wasPlaying = playing; pause(); return; }
      if (wasPlaying) { wasPlaying = false; play(); }
    }
    document.addEventListener("visibilitychange", onVisibility);

    paint();
    if (opts.mount !== false) host.appendChild(wrap);
    if (reduced) host.appendChild(note);

    return {
      element: wrap,
      play,
      pause,
      restart: () => { go(0); play(); },
      next: () => { pause(); go(index + 1); },
      prev: () => { pause(); go(index - 1); },
      get index() { return index; },
      get playing() { return playing; },
      get reduced() { return reduced; },
      get marks() { return marks; },
      setSpeech,
      follow,
      destroy() {
        destroyed = true;
        playing = false;
        if (timer) { clearTimeout(timer); timer = null; }
        document.removeEventListener("visibilitychange", onVisibility);
        if (unsub) { unsub(); unsub = null; }
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
        if (note.parentNode) note.parentNode.removeChild(note);
      },
    };
  }

  window.VL = window.VL || {};
  window.VL.motion = { player, wordIndex, stepForWord };
})();
