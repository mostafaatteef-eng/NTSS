/* EBDA Visual Engine — scene runtime.
 *
 * Responsibilities (and nothing else):
 *   - register interactive simulators by id
 *   - mount exactly one scene at a time, lazily, and destroy the previous one
 *   - pause anything animated when the scene leaves the viewport or the tab hides
 *   - honour prefers-reduced-motion
 *   - give every sim one consistent contract: {start, pause, reset, step, destroy}
 *
 * Performance rules enforced here:
 *   - a sim's factory only runs when its scene is actually shown
 *   - every sim must return destroy(); timers and observers are cleared there
 *   - no rAF loop runs while hidden or off-screen
 */
(function (global) {
  "use strict";
  const sims = new Map();
  const reduced = () => !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function register(id, factory) {
    if (typeof factory !== "function") throw new Error("sim factory must be a function: " + id);
    sims.set(id, factory);
  }
  function has(id) { return sims.has(id); }
  function list() { return [...sims.keys()]; }

  /* Clock helper: a sim asks for ticks; the clock stops when told to. */
  function createClock(fn, ms) {
    let h = null, running = false;
    return {
      start() { if (running || reduced()) { fn(); return; } running = true; h = setInterval(fn, ms || 700); },
      pause() { running = false; if (h) { clearInterval(h); h = null; } },
      get running() { return running; },
      stop() { this.pause(); },
    };
  }

  const instance = { current: null, host: null, scene: null };

  function mount(host, scene, ctx) {
    unmount();
    if (!host || !scene) return null;
    const factory = sims.get(scene.sim);
    if (!factory) {
      host.innerHTML = "";
      const p = document.createElement("p");
      p.className = "vl-empty";
      p.textContent = "Visual not available: " + scene.sim;
      host.appendChild(p);
      return null;
    }
    const api = {
      lang: ctx.lang || "ar",
      reduced: reduced(),
      scene,
      /* a sim reports the sentence that belongs to the current step */
      caption(textAr, textEn) { if (ctx.onCaption) ctx.onCaption(textAr, textEn); },
      /* a sim highlights a region of the explanation while narrating */
      highlight(selector) { if (ctx.onHighlight) ctx.onHighlight(selector); },
      announce(msg) { if (ctx.onAnnounce) ctx.onAnnounce(msg); },
      cleanup(fn) { cleanups.push(fn); },
    };
    const cleanups = [];
    let inst;
    try { inst = factory(host, api) || {}; }
    catch (err) {
      host.innerHTML = "";
      const p = document.createElement("p");
      p.className = "vl-empty";
      p.textContent = "This visual could not start. " + (err && err.message ? err.message : "");
      return null;
    }
    instance.current = inst; instance.host = host; instance.scene = scene;

    const io = ("IntersectionObserver" in global) ? new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting && inst.start) inst.start();
        else if (inst.pause) inst.pause();
      }
    }, { threshold: 0.15 }) : null;
    if (io) io.observe(host);
    else if (inst.start) inst.start();

    const onVis = () => { if (document.hidden && inst.pause) inst.pause(); else if (!document.hidden && inst.start) inst.start(); };
    document.addEventListener("visibilitychange", onVis);

    instance.destroy = () => {
      document.removeEventListener("visibilitychange", onVis);
      if (io) io.disconnect();
      for (const fn of cleanups) { try { fn(); } catch (_) {} }
      if (inst.destroy) { try { inst.destroy(); } catch (_) {} }
    };
    return inst;
  }

  function unmount() {
    if (instance.destroy) instance.destroy();
    instance.current = null; instance.host = null; instance.scene = null; instance.destroy = null;
    if (global.VL && global.VL.narration) global.VL.narration.stop();
  }

  global.VL = global.VL || {};
  global.VL.engine = { register, has, list, mount, unmount, createClock, reduced, get current() { return instance.current; } };
})(window);
