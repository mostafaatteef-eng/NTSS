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

  /* Latin digits and a slash in an Arabic row get reordered by the bidi
     algorithm, so the counter is wrapped in an LTR isolate. */
  const counter = (i, n) => "\u2066" + (i + 1) + " / " + n + "\u2069";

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
    wrap.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;gap:8px;justify-content:center;margin:10px auto 0;max-width:460px";

    const btn = (key, onClick) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "vl-chip";
      b.style.cssText = "font-size:12px;min-height:34px;padding:6px 12px";
      b.textContent = L(lang, key);
      b.addEventListener("click", onClick);
      return b;
    };

    const out = document.createElement("span");
    out.style.cssText = "font-family:var(--font-mono);font-size:12px;font-weight:700;color:var(--c-ink-2);min-width:56px;text-align:center";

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
      playBtn.textContent = L(lang, playing ? "pause" : "play");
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

    function onVisibility() {
      if (document.hidden) pause();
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
      destroy() {
        destroyed = true;
        playing = false;
        if (timer) { clearTimeout(timer); timer = null; }
        document.removeEventListener("visibilitychange", onVisibility);
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
        if (note.parentNode) note.parentNode.removeChild(note);
      },
    };
  }

  window.VL = window.VL || {};
  window.VL.motion = { player };
})();
