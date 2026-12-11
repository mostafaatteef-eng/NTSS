/* EBDA Visual Engine — narration.
 *
 * Uses the browser's own speech synthesis. That is a real audio source, so the
 * word highlight follows actual speech boundary events instead of guessed timings.
 * When the device has no voice for the language, the button is hidden and the
 * written explanation stands alone — the lesson never claims audio it cannot play.
 */
(function (global) {
  "use strict";
  const synth = global.speechSynthesis;
  let current = null;

  function voiceFor(lang) {
    if (!synth) return null;
    const want = lang === "ar" ? /^ar/i : /^en/i;
    const list = synth.getVoices ? synth.getVoices() : [];
    return list.find((v) => want.test(v.lang)) || null;
  }
  const supported = () => !!(synth && typeof global.SpeechSynthesisUtterance === "function");

  function stop() {
    if (synth) { try { synth.cancel(); } catch (_) {} }
    current = null;
  }

  /* Anything that needs to follow the running narration (the motion layer
     highlights the part being spoken) subscribes here instead of guessing a
     timeline. Subscribers get the real boundary events, word by word. */
  const subs = new Set();
  function subscribe(fn) {
    subs.add(fn);
    return () => subs.delete(fn);
  }
  const notify = (index, word, text) => { subs.forEach((fn) => { try { fn(index, word, text); } catch (_) {} }); };

  /* speak(text, {lang, onWord(index, word), onEnd}) */
  function speak(text, opts) {
    const o = opts || {};
    if (!supported()) { if (o.onEnd) o.onEnd("unsupported"); return false; }
    stop();
    const u = new global.SpeechSynthesisUtterance(text);
    const voice = voiceFor(o.lang || "ar");
    u.lang = o.lang === "en" ? "en-US" : "ar-EG";
    if (voice) u.voice = voice;
    u.rate = o.rate || 0.95;
    u.pitch = 1;
    let chars = 0;
    u.onboundary = (e) => {
      if (e.name && e.name !== "word") return;
      const upto = text.slice(0, e.charIndex + (e.charLength || 0));
      const words = upto.trim().split(/\s+/);
      const idx = words.length - 1;
      if (o.onWord) o.onWord(idx, words[idx]);
      notify(idx, words[idx], text);
    };
    u.onend = () => { current = null; if (o.onEnd) o.onEnd("end"); };
    u.onerror = (e) => { current = null; if (o.onEnd) o.onEnd(e && e.error ? e.error : "error"); };
    current = u;
    try { synth.speak(u); } catch (_) { if (o.onEnd) o.onEnd("error"); return false; }
    return true;
  }

  global.VL = global.VL || {};
  global.VL.narration = { supported, voiceFor, speak, stop, subscribe, get speaking() { return !!current; } };
})(window);
