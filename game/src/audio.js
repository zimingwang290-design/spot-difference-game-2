"use strict";
/* Tiny WebAudio chimes — synthesized, no audio files. */
const SoundBox = (() => {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, type, gain) {
    if (!enabled || !ensure()) return;
    const t = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain || 0.12, t + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  return {
    get enabled() { return enabled; },
    toggle() { enabled = !enabled; if (enabled) tone(880, 0, 0.12); return enabled; },
    found(combo) {
      const base = 660 + Math.min(combo, 6) * 60;
      tone(base, 0, 0.16, "sine", 0.14);
      tone(base * 1.5, 0.07, 0.2, "sine", 0.12);
    },
    wrong() { tone(196, 0, 0.22, "triangle", 0.14); tone(147, 0.05, 0.26, "triangle", 0.1); },
    hint() { tone(1175, 0, 0.14, "sine", 0.1); tone(1568, 0.09, 0.18, "sine", 0.09); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, "sine", 0.13)); },
    lose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.3, "triangle", 0.12)); },
  };
})();
