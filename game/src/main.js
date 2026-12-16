"use strict";
/* Snowglobe Market — game logic.
   Two canvases show the same procedural scene; the TWIN is painted with
   every difference flag set. Clicking near an unfound difference in either
   picture rings it on both. Shot mode (?shot=cover|rink|greenhouse|win)
   stages a mid-game state for screenshots. */

const $ = (id) => document.getElementById(id);
const canvasA = $("canvas-a"), canvasB = $("canvas-b");
const ctxA = canvasA.getContext("2d"), ctxB = canvasB.getContext("2d");

const state = {
  sceneIndex: 0,
  found: new Set(),
  completed: new Set(),
  score: 0,
  combo: 1,
  mistakes: 0,
  hints: 3,
  timeLeft: 0,
  timerId: null,
  playing: false,
  hintPulse: null, // {x, y, until}
  marks: [],       // {x, y, born} ripple animations
  totalTime: 0,
};

function scene() { return SCENES[state.sceneIndex]; }
function variantOriginal() { return {}; }
function variantTwin() {
  const v = {};
  scene().diffs.forEach((d) => { v[d.id] = true; });
  return v;
}

/* ---------- painting ---------- */
function paint() {
  const s = scene();
  ctxA.clearRect(0, 0, W, H);
  ctxB.clearRect(0, 0, W, H);
  s.paint(ctxA, variantOriginal());
  s.paint(ctxB, variantTwin());
  drawMarks(ctxA);
  drawMarks(ctxB);
  if (state.hintPulse && performance.now() < state.hintPulse.until) {
    drawHint(ctxA); drawHint(ctxB);
  }
}

function drawMarks(c) {
  const now = performance.now();
  s_diffsFound().forEach((d) => {
    c.strokeStyle = "#ff4757"; c.lineWidth = 4;
    c.beginPath(); c.arc(d.x, d.y, Math.min(d.r, 34), 0, Math.PI * 2); c.stroke();
    c.strokeStyle = "rgba(255,255,255,0.9)"; c.lineWidth = 1.6;
    c.beginPath(); c.arc(d.x, d.y, Math.min(d.r, 34) + 3.5, 0, Math.PI * 2); c.stroke();
    // little check badge
    const bx = d.x + Math.min(d.r, 34) * 0.72, by = d.y - Math.min(d.r, 34) * 0.72;
    circ(c, bx, by, 10, "#2fbf71");
    c.strokeStyle = "#ffffff"; c.lineWidth = 2.6; c.lineCap = "round";
    c.beginPath(); c.moveTo(bx - 4.5, by); c.lineTo(bx - 1, by + 4); c.lineTo(bx + 5, by - 4.5); c.stroke();
    c.lineCap = "butt";
  });
  // expanding ripples for the most recent find
  state.marks = state.marks.filter((m) => now - m.born < 650);
  state.marks.forEach((m) => {
    const t = (now - m.born) / 650;
    c.strokeStyle = "rgba(255,217,77," + (1 - t).toFixed(3) + ")";
    c.lineWidth = 4 - t * 2;
    c.beginPath(); c.arc(m.x, m.y, 12 + t * 46, 0, Math.PI * 2); c.stroke();
  });
}
function s_diffsFound() { return scene().diffs.filter((d) => state.found.has(d.id)); }

function drawHint(c) {
  const { x, y, until } = state.hintPulse;
  const t = 1 - (until - performance.now()) / 1600;
  const r = 26 + Math.sin(t * Math.PI * 4) * 7;
  c.strokeStyle = "#ffd94d"; c.lineWidth = 4;
  c.setLineDash([9, 7]);
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
  c.setLineDash([]);
  circ(c, x, y, 4, "#ffd94d");
}

function animate() {
  if (state.marks.length || (state.hintPulse && performance.now() < state.hintPulse.until)) {
    paint();
    requestAnimationFrame(animate);
  }
}

/* ---------- HUD ---------- */
function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
}
function refreshHud() {
  const s = scene();
  const total = s.diffs.length, got = state.found.size;
  $("counter").textContent = got + " / " + total;
  $("hiding").textContent = total - got === 0 ? "all found!" : (total - got) + " still hiding";
  $("timer").textContent = fmtTime(state.timeLeft);
  $("timer").classList.toggle("low", state.playing && state.timeLeft <= 30);
  $("mistakes").textContent = state.mistakes + (state.mistakes === 1 ? " mistake" : " mistakes");
  $("score").textContent = state.score;
  $("combo").textContent = "combo ×" + state.combo;
  $("hints-left").textContent = state.hints;
  $("hint-btn").disabled = state.hints <= 0 || !state.playing;
  $("progress").style.width = (total ? (got / total) * 100 : 0) + "%";
  document.querySelectorAll(".scene-chip").forEach((chip, i) => {
    chip.classList.toggle("active", i === state.sceneIndex);
    chip.classList.toggle("done", state.completed.has(i));
    chip.textContent = (state.completed.has(i) ? "✓ " : "") + (i + 1) + ". " + SCENES[i].name;
  });
}
function say(msg, kind) {
  const el = $("message");
  el.textContent = msg;
  el.className = kind || "";
}

/* ---------- flow ---------- */
function startScene(index, keepScore) {
  state.sceneIndex = index;
  state.found = new Set();
  state.mistakes = 0;
  state.combo = 1;
  state.hints = 3;
  state.timeLeft = scene().seconds;
  state.playing = true;
  state.hintPulse = null;
  state.marks = [];
  if (!keepScore) { state.score = 0; state.completed = new Set(); state.totalTime = 0; }
  $("overlay").hidden = true;
  $("name-a").textContent = scene().name;
  $("name-b").textContent = scene().name;
  say(scene().blurb + " Find " + scene().diffs.length + " differences.");
  paint();
  refreshHud();
  startTimer();
}

function startTimer() {
  stopTimer();
  let last = performance.now();
  state.timerId = setInterval(() => {
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    if (!state.playing) return;
    state.timeLeft -= dt;
    state.totalTime += dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      refreshHud();
      timeUp();
      return;
    }
    refreshHud();
  }, 200);
}
function stopTimer() { if (state.timerId) clearInterval(state.timerId); state.timerId = null; }

function timeUp() {
  state.playing = false;
  SoundBox.lose();
  const left = scene().diffs.length - state.found.size;
  showOverlay("⏰", "Time's up!",
    left + " difference" + (left === 1 ? " was" : "s were") + " still hiding in " +
    scene().name + ". The snow keeps its secrets… this time.",
    "Try this scene again", () => startScene(state.sceneIndex, true));
}

function sceneComplete() {
  state.playing = false;
  state.completed.add(state.sceneIndex);
  const bonus = Math.round(state.timeLeft) * 5;
  state.score += bonus;
  SoundBox.win();
  refreshHud();
  const allDone = state.completed.size === SCENES.length;
  if (allDone) {
    showOverlay("🏆", "Market master!",
      "Every difference in all six scenes found. Final score " + state.score +
      " in " + fmtTime(state.totalTime) + ". The snowglobe is yours.",
      "Play again", () => startScene(0, false));
  } else {
    const next = SCENES.findIndex((_, i) => !state.completed.has(i));
    showOverlay("🎉", scene().name + " complete!",
      "All " + scene().diffs.length + " differences found, with " + fmtTime(state.timeLeft) +
      " to spare (+" + bonus + " time bonus). Score so far: " + state.score + ".",
      "Next: " + SCENES[next].name + " →", () => startScene(next, true));
  }
}

let overlayAction = null;
function showOverlay(emoji, title, text, btnLabel, action) {
  $("overlay-emoji").textContent = emoji;
  $("overlay-title").textContent = title;
  $("overlay-text").textContent = text;
  $("overlay-btn").textContent = btnLabel;
  overlayAction = action;
  $("overlay").hidden = false;
}
$("overlay-btn").addEventListener("click", () => { if (overlayAction) overlayAction(); });

/* ---------- clicking ---------- */
function canvasPos(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - r.left) / r.width) * W,
    y: ((ev.clientY - r.top) / r.height) * H,
  };
}
function onClick(canvas, wrapId, flashId) {
  canvas.addEventListener("click", (ev) => {
    if (!state.playing) return;
    const p = canvasPos(canvas, ev);
    const hit = scene().diffs.find((d) =>
      !state.found.has(d.id) &&
      Math.hypot(p.x - d.x, p.y - d.y) <= Math.max(d.r, 30));
    if (hit) {
      state.found.add(hit.id);
      state.marks.push({ x: hit.x, y: hit.y, born: performance.now() });
      const gain = 100 * state.combo;
      state.score += gain;
      state.combo = Math.min(state.combo + 1, 5);
      SoundBox.found(state.combo);
      say("✓ " + hit.label + " (+" + gain + ")", "good");
      paint(); animate(); refreshHud();
      if (state.found.size === scene().diffs.length) {
        setTimeout(sceneComplete, 650);
      }
    } else {
      state.mistakes += 1;
      state.combo = 1;
      state.timeLeft = Math.max(0, state.timeLeft - 5);
      SoundBox.wrong();
      say("✗ Nothing different there — 5 seconds melt away.", "bad");
      const wrap = canvas.parentElement;
      wrap.classList.remove("shake"); void wrap.offsetWidth; wrap.classList.add("shake");
      const flash = $(flashId);
      flash.classList.remove("on"); void flash.offsetWidth; flash.classList.add("on");
      refreshHud();
      if (state.timeLeft <= 0) timeUp();
    }
  });
}
onClick(canvasA, "wrap-a", "flash-a");
onClick(canvasB, "wrap-b", "flash-b");

/* ---------- controls ---------- */
function useHint() {
  if (!state.playing || state.hints <= 0) return;
  const left = scene().diffs.filter((d) => !state.found.has(d.id));
  if (!left.length) return;
  const d = left[Math.floor(Math.random() * left.length)];
  state.hints -= 1;
  state.score = Math.max(0, state.score - 50);
  state.hintPulse = { x: d.x, y: d.y, until: performance.now() + 1600 };
  SoundBox.hint();
  say("💡 Somewhere in the dashed ring… (−50)", "");
  paint(); animate(); refreshHud();
}
$("hint-btn").addEventListener("click", useHint);
$("restart-btn").addEventListener("click", () => startScene(state.sceneIndex, true));
$("sound-btn").addEventListener("click", (ev) => {
  ev.target.textContent = SoundBox.toggle() ? "🔊 Sound on" : "🔇 Sound off";
});
document.addEventListener("keydown", (ev) => {
  if (ev.key >= "1" && ev.key <= String(SCENES.length)) {
    startScene(Number(ev.key) - 1, true);
  } else if (ev.key === "h" || ev.key === "H") useHint();
  else if (ev.key === "r" || ev.key === "R") startScene(state.sceneIndex, true);
});

/* ---------- scene chips ---------- */
SCENES.forEach((s, i) => {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = "scene-chip";
  chip.textContent = (i + 1) + ". " + s.name;
  chip.addEventListener("click", () => startScene(i, true));
  $("scene-bar").appendChild(chip);
});

/* ---------- screenshot staging ---------- */
function stageShot(name) {
  const plans = {
    cover: { scene: 0, found: ["lantern", "sign", "scarf"], score: 450, time: 142 },
    rink: { scene: 2, found: ["banner", "scarf", "cone", "lampDark"], score: 1250, time: 118 },
    greenhouse: { scene: 5, found: ["flowers", "lantern"], score: 2100, time: 176 },
    win: { scene: 3, found: "all", score: 3480, time: 96 },
  };
  const plan = plans[name];
  if (!plan) return false;
  startScene(plan.scene, false);
  stopTimer();
  const ids = plan.found === "all" ? scene().diffs.map((d) => d.id) : plan.found;
  ids.forEach((id) => state.found.add(id));
  state.score = plan.score;
  state.timeLeft = plan.time;
  state.combo = 3;
  if (name === "win") {
    state.completed = new Set(SCENES.map((_, i) => i));
    state.playing = false;
    showOverlay("🏆", "Market master!",
      "Every difference in all six scenes found. Final score " + state.score +
      " in 9:41. The snowglobe is yours.",
      "Play again", () => startScene(0, false));
  } else {
    say("✓ " + scene().diffs.find((d) => d.id === ids[ids.length - 1]).label, "good");
  }
  paint();
  refreshHud();
  return true;
}

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
const sceneParam = Number(params.get("scene"));
if (!shot || !stageShot(shot)) {
  const start = Number.isInteger(sceneParam) && sceneParam >= 1 && sceneParam <= SCENES.length
    ? sceneParam - 1 : 0;
  startScene(start, false);
}
