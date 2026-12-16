"use strict";
/* Snowglobe Market — procedural scenes.
   Every picture is drawn on canvas from the helpers below; nothing is
   loaded from disk or network. A scene painter receives a variant object:
   the ORIGINAL is painted with every flag false, the TWIN with the flags of
   its differences set true, so the two pictures differ exactly where the
   difference list says they do. Logical size is 640x480 for every scene. */

const W = 640, H = 480;

/* ---------- tiny deterministic random (same snow in both pictures) ---------- */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* ---------- shape helpers ---------- */
function rect(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
function circ(c, x, y, r, fill) {
  c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
}
function ell(c, x, y, rx, ry, fill) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill();
}
function tri(c, x1, y1, x2, y2, x3, y3, fill) {
  c.fillStyle = fill; c.beginPath();
  c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath(); c.fill();
}
function line(c, x1, y1, x2, y2, stroke, width) {
  c.strokeStyle = stroke; c.lineWidth = width || 2;
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}
function roundRect(c, x, y, w, h, r, fill) {
  c.fillStyle = fill; c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath(); c.fill();
}
function star(c, x, y, r, fill) {
  c.fillStyle = fill; c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath(); c.fill();
}
function text(c, str, x, y, size, fill, align) {
  c.fillStyle = fill;
  c.font = "700 " + size + "px 'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif";
  c.textAlign = align || "center"; c.textBaseline = "middle";
  c.fillText(str, x, y);
}

/* ---------- shared scenery ---------- */
function sky(c, top, bottom, seed, starCount) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const rand = rng(seed);
  for (let i = 0; i < (starCount || 70); i++) {
    const x = rand() * W, y = rand() * 300, r = 0.7 + rand() * 1.5;
    c.globalAlpha = 0.35 + rand() * 0.6;
    circ(c, x, y, r, "#ffffff");
  }
  c.globalAlpha = 1;
}
function moon(c, x, y, r, crescent) {
  circ(c, x, y, r + 9, "rgba(255,240,190,0.16)");
  circ(c, x, y, r, "#ffeeb8");
  circ(c, x - r * 0.35, y - r * 0.2, r * 0.16, "#f2d98c");
  circ(c, x + r * 0.3, y + r * 0.35, r * 0.12, "#f2d98c");
  if (crescent) circ(c, x + r * 0.55, y - r * 0.25, r * 0.85, "#1b2a5e");
}
function snowGround(c, y, fill) {
  c.fillStyle = fill || "#e8efff";
  c.beginPath(); c.moveTo(0, y);
  c.quadraticCurveTo(160, y - 16, 330, y - 4);
  c.quadraticCurveTo(500, y + 8, W, y - 8);
  c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
  const rand = rng(99);
  c.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 46; i++) circ(c, rand() * W, y + 12 + rand() * (H - y - 20), 1.4, "rgba(255,255,255,0.8)");
}
function fallingSnow(c, seed, n) {
  const rand = rng(seed);
  for (let i = 0; i < (n || 90); i++) {
    c.globalAlpha = 0.35 + rand() * 0.55;
    circ(c, rand() * W, rand() * H, 1 + rand() * 2.1, "#ffffff");
  }
  c.globalAlpha = 1;
}
function stringLights(c, x1, y1, x2, y2, sag, bulbs, palette, darkIndex) {
  c.strokeStyle = "rgba(20,26,54,0.85)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(x1, y1);
  c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2); c.stroke();
  for (let i = 0; i < bulbs; i++) {
    const t = (i + 0.5) / bulbs;
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
    line(c, x, y, x, y + 7, "rgba(20,26,54,0.85)", 2);
    if (i === darkIndex) { circ(c, x, y + 13, 5.5, "#3a4468"); continue; }
    const col = palette[i % palette.length];
    circ(c, x, y + 13, 10, col + "55");
    circ(c, x, y + 13, 5.5, col);
    circ(c, x - 1.6, y + 11, 1.7, "#ffffff");
  }
}
function pineTree(c, x, y, s, opts) {
  opts = opts || {};
  rect(c, x - 4 * s, y - 14 * s, 8 * s, 16 * s, "#5a3d24");
  const greens = ["#1d5c46", "#256e52", "#2f8262"];
  for (let i = 0; i < 3; i++) {
    const wHalf = (44 - i * 11) * s, top = y - (58 + i * 34) * s, bot = y - (8 + i * 30) * s;
    tri(c, x - wHalf, bot, x + wHalf, bot, x, top, greens[i]);
    tri(c, x - wHalf * 0.55, bot - 14 * s, x + wHalf * 0.2, bot - 14 * s, x, top + 8 * s, "rgba(255,255,255,0.75)");
  }
  if (opts.ornaments) {
    const cols = ["#ff6b7a", "#ffb84d", "#5fd4c4", "#c792ff"];
    const spots = [[-20, -38], [16, -52], [-8, -78], [22, -26], [-26, -64], [6, -104]];
    spots.forEach((p, i) => circ(c, x + p[0] * s, y + p[1] * s, 4.2 * s, cols[i % 4]));
  }
  if (opts.starTop) star(c, x, y - 132 * s, 11 * s, "#ffd94d");
  if (opts.starColor) star(c, x, y - 132 * s, 11 * s, opts.starColor);
}
function lampPost(c, x, y, s, lit) {
  line(c, x, y, x, y - 92 * s, "#232c4e", 5 * s);
  circ(c, x, y - 100 * s, 8 * s, "#232c4e");
  if (lit) {
    circ(c, x, y - 100 * s, 26 * s, "rgba(255,205,110,0.30)");
    circ(c, x, y - 100 * s, 11 * s, "#ffd98a");
  } else {
    circ(c, x, y - 100 * s, 11 * s, "#46527c");
  }
  ell(c, x, y + 3, 20 * s, 5 * s, "rgba(30,45,95,0.35)");
}
function snowman(c, x, y, s, scarf, nose) {
  ell(c, x, y + 4, 34 * s, 8 * s, "rgba(30,45,95,0.30)");
  circ(c, x, y - 22 * s, 27 * s, "#f6f9ff");
  circ(c, x, y - 62 * s, 19 * s, "#ffffff");
  circ(c, x - 6 * s, y - 66 * s, 2.4 * s, "#22304f");
  circ(c, x + 6 * s, y - 66 * s, 2.4 * s, "#22304f");
  if (nose !== false) tri(c, x, y - 62 * s, x + 17 * s, y - 58 * s, x, y - 56 * s, "#ff8c42");
  c.strokeStyle = "#22304f"; c.lineWidth = 1.8 * s;
  c.beginPath(); c.arc(x, y - 58 * s, 8 * s, 0.25, Math.PI - 0.25); c.stroke();
  rect(c, x - 17 * s, y - 48 * s, 34 * s, 8 * s, scarf || "#e5484d");
  rect(c, x + 8 * s, y - 42 * s, 9 * s, 20 * s, scarf || "#e5484d");
  line(c, x - 24 * s, y - 30 * s, x - 44 * s, y - 48 * s, "#6b4a2a", 3.4 * s);
  line(c, x + 24 * s, y - 30 * s, x + 44 * s, y - 44 * s, "#6b4a2a", 3.4 * s);
  circ(c, x, y - 26 * s, 2.6 * s, "#22304f");
  circ(c, x, y - 14 * s, 2.6 * s, "#22304f");
}
function cat(c, x, y, s, fur, flip) {
  const d = flip ? -1 : 1;
  ell(c, x, y, 20 * s, 13 * s, fur);
  circ(c, x + 17 * d * s, y - 11 * s, 10.5 * s, fur);
  tri(c, x + 9 * d * s, y - 18 * s, x + 13 * d * s, y - 29 * s, x + 17 * d * s, y - 18 * s, fur);
  tri(c, x + 19 * d * s, y - 18 * s, x + 24 * d * s, y - 29 * s, x + 27 * d * s, y - 17 * s, fur);
  circ(c, x + 20 * d * s, y - 12 * s, 1.8 * s, "#1c2440");
  c.strokeStyle = fur; c.lineWidth = 5 * s; c.lineCap = "round";
  c.beginPath(); c.moveTo(x - 18 * d * s, y - 2 * s);
  c.quadraticCurveTo(x - 34 * d * s, y - 16 * s, x - 28 * d * s, y - 30 * s); c.stroke();
  c.lineCap = "butt";
}
function person(c, x, y, s, coat, hat, scarf) {
  ell(c, x, y + 3, 17 * s, 4.5 * s, "rgba(30,45,95,0.35)");
  roundRect(c, x - 11 * s, y - 46 * s, 22 * s, 44 * s, 9 * s, coat);
  circ(c, x, y - 58 * s, 11.5 * s, "#ffd9b3");
  c.fillStyle = hat; c.beginPath(); c.arc(x, y - 61 * s, 12 * s, Math.PI, 0); c.fill();
  rect(c, x - 13 * s, y - 63 * s, 26 * s, 5 * s, hat);
  circ(c, x, y - 74 * s, 4.5 * s, "#ffffff");
  rect(c, x - 10 * s, y - 50 * s, 20 * s, 6 * s, scarf);
  circ(c, x - 4 * s, y - 57 * s, 1.6 * s, "#22304f");
  circ(c, x + 4 * s, y - 57 * s, 1.6 * s, "#22304f");
}
function gift(c, x, y, s, box, ribbon) {
  rect(c, x - 15 * s, y - 22 * s, 30 * s, 22 * s, box);
  rect(c, x - 17 * s, y - 28 * s, 34 * s, 8 * s, box);
  rect(c, x - 3 * s, y - 28 * s, 6 * s, 28 * s, ribbon);
  ell(c, x - 7 * s, y - 33 * s, 7 * s, 4.5 * s, ribbon);
  ell(c, x + 7 * s, y - 33 * s, 7 * s, 4.5 * s, ribbon);
}
function windowGlow(c, x, y, w, h, lit) {
  rect(c, x - 3, y - 3, w + 6, h + 6, "#2a3560");
  rect(c, x, y, w, h, lit ? "#ffd98a" : "#33406e");
  if (lit) {
    rect(c, x, y, w, h * 0.32, "rgba(255,170,80,0.55)");
    circ(c, x + w / 2, y + h / 2, Math.min(w, h) * 0.42, "rgba(255,220,150,0.5)");
  }
  line(c, x + w / 2, y, x + w / 2, y + h, "#2a3560", 3);
  line(c, x, y + h / 2, x + w, y + h / 2, "#2a3560", 3);
  rect(c, x - 5, y - 8, w + 10, 7, "#ffffff");
}

/* ---------- scene 1: Lantern Alley ---------- */
function paintAlley(c, v) {
  sky(c, "#141f4d", "#33448a", 11, 60);
  moon(c, 552, 66, 27, v.moon);
  // rooftops
  rect(c, 0, 120, 150, 300, "#232f5c"); rect(c, 490, 105, 150, 315, "#1f2a54");
  tri(c, -8, 122, 158, 122, 74, 66, "#18234a");
  tri(c, 482, 107, 648, 107, 566, 50, "#141e42");
  rect(c, 0, 112, 152, 10, "#eef3ff"); rect(c, 488, 97, 152, 10, "#eef3ff");
  windowGlow(c, 34, 160, 38, 48, !v.windowDark);
  windowGlow(c, 92, 160, 38, 48, true);
  windowGlow(c, 34, 248, 38, 48, true);
  windowGlow(c, 92, 248, 38, 48, false);
  windowGlow(c, 516, 150, 38, 48, true);
  windowGlow(c, 572, 150, 38, 48, true);
  windowGlow(c, 516, 238, 38, 48, false);
  // hanging shop sign
  line(c, 492, 196, 452, 196, "#0f1738", 4);
  roundRect(c, 424, 196, 52, 64, 8, "#8c2f39");
  rect(c, 424, 196, 52, 8, "#ffffff");
  text(c, v.sign ? "酒" : "茶", 450, 230, 34, "#ffe9c9");
  // lantern strings across the alley
  const lanternCols = ["#ff6b57", "#ffb84d", "#ff8fab", "#5fd4c4"];
  stringLights(c, 120, 128, 520, 112, 56, 9, lanternCols, -1);
  stringLights(c, 96, 196, 544, 182, 48, 8, lanternCols, v.bulbDark ? 5 : -1);
  // big centre lantern (colour difference)
  line(c, 320, 132, 320, 152, "#0f1738", 3);
  ell(c, 320, 182, 30, 34, v.lantern ? "#5fd4c4" : "#ff5a4d");
  ell(c, 320, 182, 30, 34, "rgba(255,255,255,0.10)");
  [-18, -9, 0, 9, 18].forEach((dx) => {
    c.strokeStyle = "rgba(120,20,20,0.45)"; c.lineWidth = 2;
    c.beginPath(); c.ellipse(320, 182, Math.max(4, 30 - Math.abs(dx) * 1.15), 34, 0, 0, Math.PI * 2); c.stroke();
  });
  rect(c, 306, 144, 28, 8, "#8c6a1d"); rect(c, 306, 212, 28, 8, "#8c6a1d");
  text(c, "福", 320, 184, 30, "#fff3d6");
  line(c, 320, 220, 320, 246, "#ffb84d", 3);
  // bird on the wire
  if (!v.birdGone) {
    ell(c, 238, 158, 11, 8, "#2b3a6e");
    circ(c, 248, 151, 6, "#2b3a6e");
    tri(c, 253, 151, 262, 154, 253, 156, "#ffb84d");
    tri(c, 228, 156, 214, 148, 230, 164, "#22305c");
  }
  // street + vendor cart
  snowGround(c, 402);
  rect(c, 250, 356, 150, 14, "#6b4a2a");
  rect(c, 262, 370, 126, 34, "#8a5f36");
  circ(c, 282, 412, 15, "#3a2c1c"); circ(c, 368, 412, 15, "#3a2c1c");
  circ(c, 282, 412, 6, "#c9a86a"); circ(c, 368, 412, 6, "#c9a86a");
  // cart umbrella
  line(c, 325, 356, 325, 282, "#4a3520", 5);
  for (let i = 0; i < 6; i++) {
    const a1 = Math.PI + (i * Math.PI) / 6, a2 = Math.PI + ((i + 1) * Math.PI) / 6;
    tri(c, 325, 282, 325 + Math.cos(a1) * 96, 282 + Math.sin(a1) * 52,
        325 + Math.cos(a2) * 96, 282 + Math.sin(a2) * 52,
        i % 2 === 0 ? (v.umbrella ? "#3f7fd6" : "#e5484d") : "#fff4e0");
  }
  circ(c, 325, 276, 6, "#ffd94d");
  // steamer baskets on the cart
  [282, 318, 354].forEach((x) => {
    ell(c, x, 350, 17, 7, "#d9b078"); rect(c, x - 17, 338, 34, 12, "#c79f5f");
    ell(c, x, 338, 17, 6, "#e8c88f");
  });
  person(c, 448, 420, 1.05, "#3f7fd6", "#e5484d", "#ffd94d");
  snowman(c, 150, 436, 0.92, v.scarf ? "#3f7fd6" : "#e5484d");
  if (!v.catGone) cat(c, 108, 338, 0.95, "#f2a65a", false);
  rect(c, 40, 344, 130, 10, "#2c3a6e"); rect(c, 40, 344, 130, 5, "#ffffff");
  gift(c, 540, 448, 1, "#7a4fd0", "#ffd94d");
  fallingSnow(c, 21, 80);
}

/* ---------- scene 2: Hotpot Stall ---------- */
function paintHotpot(c, v) {
  sky(c, "#1a2350", "#4a3568", 31, 46);
  moon(c, 70, 62, 22, false);
  // backdrop buildings
  rect(c, 0, 150, 640, 260, "#2a2a55");
  for (let i = 0; i < 8; i++) windowGlow(c, 24 + i * 78, 176, 34, 42, i % 3 !== 1);
  snowGround(c, 418, "#e2e9fb");
  // stall frame
  rect(c, 92, 210, 12, 212, "#5a3d24"); rect(c, 536, 210, 12, 212, "#5a3d24");
  rect(c, 80, 398, 480, 16, "#6b4a2a");
  rect(c, 96, 414, 448, 10, "#54381e");
  // awning with stripes
  for (let i = 0; i < 10; i++) {
    const x = 70 + i * 50;
    tri(c, x, 212, x + 50, 212, x + 40, 158, i % 2 === 0 ? (v.awning ? "#2f9e8f" : "#d64550") : "#fff1dc");
    tri(c, x, 212, x + 40, 158, x + 10, 158, i % 2 === 0 ? (v.awning ? "#2f9e8f" : "#d64550") : "#fff1dc");
  }
  rect(c, 66, 206, 508, 10, "#ffffff");
  stringLights(c, 92, 226, 548, 226, 34, 11, ["#ffd94d", "#ff8fab", "#5fd4c4"], v.bulbDark ? 3 : -1);
  // chef behind the counter
  person(c, 320, 392, 1.25, "#f4f1e8", "#ffffff", "#d64550");
  if (!v.chefHat) {
    circ(c, 306, 306, 13, "#ffffff"); circ(c, 320, 298, 15, "#ffffff"); circ(c, 334, 306, 13, "#ffffff");
    rect(c, 304, 308, 32, 9, "#e8e2d4");
  }
  // big hotpot
  ell(c, 320, 398, 74, 16, "#37415f");
  c.fillStyle = "#48557c"; c.beginPath();
  c.moveTo(252, 384); c.quadraticCurveTo(320, 424, 388, 384); c.closePath(); c.fill();
  ell(c, 320, 384, 68, 13, "#c93b3b");
  ell(c, 292, 382, 26, 9, "#e86a4d"); ell(c, 352, 386, 22, 8, "#f2a65a");
  circ(c, 306, 380, 5, "#7bc96f"); circ(c, 340, 388, 5, "#7bc96f"); circ(c, 362, 380, 4, "#ffd94d");
  if (v.lid) {
    c.fillStyle = "#9fb2d8"; c.beginPath(); c.ellipse(320, 378, 62, 20, 0, Math.PI, 0); c.fill();
    circ(c, 320, 356, 7, "#37415f");
  } else {
    c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 4; c.lineCap = "round";
    [288, 320, 352].forEach((x, i) => {
      c.beginPath(); c.moveTo(x, 366);
      c.bezierCurveTo(x - 9, 344, x + 10, 330, x + (i - 1) * 6, 306); c.stroke();
    });
    c.lineCap = "butt";
  }
  // menu boards
  const boards = v.menu ? ["面", "饺", "汤"] : ["面", "饺", "汤", "串"];
  boards.forEach((ch, i) => {
    const x = 128 + i * 44;
    line(c, x + 16, 252, x + 16, 266, "#0f1738", 2);
    roundRect(c, x, 266, 34, 52, 5, "#3a2c1c");
    rect(c, x, 266, 34, 6, "#ffffff");
    text(c, ch, x + 17, 296, 22, "#ffd98a");
  });
  // bowls + stools in front
  [168, 238, 408, 478].forEach((x, i) => {
    ell(c, x, 392, 21, 6, "#dfe8ff");
    c.fillStyle = i % 2 ? "#3f7fd6" : "#e5484d";
    c.beginPath(); c.moveTo(x - 20, 390); c.quadraticCurveTo(x, 406, x + 20, 390); c.closePath(); c.fill();
  });
  [168, 478].forEach((x, i) => {
    const col = i === 1 && v.stool ? "#2f9e8f" : "#d64550";
    ell(c, x, 438, 24, 8, col);
    rect(c, x - 16, 440, 7, 24, "#8a8fa8"); rect(c, x + 9, 440, 7, 24, "#8a8fa8");
  });
  // crate of fruit
  rect(c, 512, 428, 76, 42, "#8a5f36");
  [528, 550, 572].forEach((x) => circ(c, x, 424, 13, v.fruit ? "#e5484d" : "#ff9f43"));
  [539, 561].forEach((x) => circ(c, x, 408, 13, v.fruit ? "#c93b3b" : "#ffb84d"));
  line(c, 512, 442, 588, 442, "#6b4a2a", 4);
  // cat under the counter + lantern pair
  if (!v.catGone) cat(c, 120, 452, 0.9, "#8d99c4", true);
  [104, 536].forEach((x) => {
    ell(c, x, 262, 15, 19, "#ff5a4d");
    text(c, "热", x, 264, 15, "#fff3d6");
  });
  fallingSnow(c, 41, 70);
}

/* ---------- scene 3: Ice Rink ---------- */
function paintRink(c, v) {
  sky(c, "#16245c", "#3d5a9e", 51, 80);
  moon(c, 556, 64, 26, v.moon);
  // distant skyline
  const rand = rng(7);
  for (let i = 0; i < 12; i++) {
    const bw = 38 + rand() * 30, bh = 70 + rand() * 90, x = i * 56 - 8;
    rect(c, x, 252 - bh, bw, bh, "#1c2a58");
    rect(c, x, 252 - bh, bw, 6, "#dfe9ff");
    for (let wy = 0; wy < 4; wy++) for (let wx = 0; wx < 3; wx++)
      if (rand() > 0.45) rect(c, x + 7 + wx * 13, 262 - bh + wy * 20, 7, 9, "#ffd98a");
  }
  // banner across the rink
  line(c, 60, 128, 580, 128, "#0f1738", 3);
  roundRect(c, 196, 132, 248, 44, 10, v.banner ? "#2f9e8f" : "#d64550");
  rect(c, 196, 132, 248, 7, "#ffffff");
  text(c, v.bannerText ? "冬日集市" : "冰雪乐园", 320, 156, 27, "#ffffff");
  stringLights(c, 40, 96, 600, 96, 40, 13, ["#ffd94d", "#ff8fab", "#5fd4c4", "#c792ff"], -1);
  // trees + lamps around the ice
  pineTree(c, 66, 330, 1.05, { ornaments: true, starColor: v.treeStar ? "#ff6b7a" : "#ffd94d" });
  pineTree(c, 578, 330, 1.05, { ornaments: true, starTop: true });
  pineTree(c, 140, 300, 0.72, {});
  pineTree(c, 504, 300, 0.72, {});
  lampPost(c, 196, 322, 0.95, true);
  lampPost(c, 448, 322, 0.95, !v.lampDark);
  // the ice
  snowGround(c, 306, "#dfe9fb");
  ell(c, 320, 398, 292, 76, "#bcd9f7");
  ell(c, 320, 398, 292, 76, "rgba(255,255,255,0.25)");
  c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 3;
  c.beginPath(); c.ellipse(320, 398, 292, 76, 0, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = "rgba(120,170,230,0.55)"; c.lineWidth = 2;
  [[180, 380, 120], [420, 424, 150], [300, 360, 90]].forEach((s) => {
    c.beginPath(); c.ellipse(s[0], s[1], s[2] / 2, 13, 0.12, 0.2, Math.PI - 0.4); c.stroke();
  });
  // fence posts
  for (let i = 0; i <= 10; i++) {
    const x = 52 + i * 54;
    rect(c, x, 452, 6, 22, "#7a4a2e"); circ(c, x + 3, 450, 5, "#ffffff");
  }
  line(c, 52, 460, 592, 460, "#9a6a42", 4);
  // skaters
  function skater(x, y, s, coat, scarf, flip) {
    const d = flip ? -1 : 1;
    ell(c, x, y + 4, 26 * s, 5 * s, "rgba(90,140,210,0.45)");
    line(c, x - 4 * s, y - 34 * s, x - 20 * d * s, y - 2 * s, "#2b3a6e", 6 * s);
    line(c, x + 4 * s, y - 34 * s, x + 22 * d * s, y - 10 * s, "#2b3a6e", 6 * s);
    line(c, x - 28 * d * s, y, x - 10 * d * s, y, "#dfe8ff", 3 * s);
    line(c, x + 14 * d * s, y - 8 * s, x + 32 * d * s, y - 8 * s, "#dfe8ff", 3 * s);
    roundRect(c, x - 12 * s, y - 74 * s, 24 * s, 44 * s, 10 * s, coat);
    line(c, x - 10 * s, y - 64 * s, x - 32 * d * s, y - 44 * s, coat, 7 * s);
    line(c, x + 10 * s, y - 64 * s, x + 30 * d * s, y - 78 * s, coat, 7 * s);
    circ(c, x, y - 86 * s, 12 * s, "#ffd9b3");
    c.fillStyle = scarf; c.beginPath(); c.arc(x, y - 89 * s, 12.5 * s, Math.PI, 0); c.fill();
    rect(c, x - 11 * s, y - 78 * s, 22 * s, 6 * s, scarf);
    rect(c, x - 16 * d * s, y - 74 * s, 16 * s, 6 * s, scarf);
  }
  skater(238, 420, 1.02, "#e5484d", v.scarf ? "#2f9e8f" : "#ffd94d", false);
  skater(404, 392, 0.88, "#3f7fd6", "#ff8fab", true);
  skater(508, 436, 0.78, "#7a4fd0", "#5fd4c4", false);
  // cones + snowman at the edge
  const coneXs = v.cone ? [120, 168] : [120, 168, 216];
  coneXs.forEach((x) => {
    tri(c, x - 13, 448, x + 13, 448, x, 414, "#ff8c42");
    rect(c, x - 8, 430, 16, 6, "#ffffff");
    rect(c, x - 16, 448, 32, 5, "#d96a2e");
  });
  snowman(c, 96, 452, 0.66, "#3f7fd6", !v.noseGone);
  fallingSnow(c, 61, 90);
}

/* ---------- scene 4: Bookshop Window ---------- */
function paintBookshop(c, v) {
  sky(c, "#1b2653", "#46548f", 71, 52);
  moon(c, 74, 60, 21, false);
  snowGround(c, 424, "#e6edfc");
  // building
  rect(c, 64, 132, 512, 300, "#4a3a5e");
  rect(c, 64, 132, 512, 14, "#ffffff");
  tri(c, 48, 134, 592, 134, 320, 66, "#33284a");
  rect(c, 120, 92, 400, 9, "#ffffff");
  // shop sign
  roundRect(c, 196, 104, 248, 46, 10, "#2c2140");
  circ(c, 232, 127, 15, "#ffd94d");
  text(c, v.sign ? "茶" : "书", 232, 128, 19, "#5a3d10");
  text(c, "WINTER BOOKS", 348, 128, 21, "#ffe9c9");
  stringLights(c, 76, 158, 564, 158, 26, 12, ["#ffd94d", "#ff8fab", "#5fd4c4"], -1);
  // door with wreath (left)
  roundRect(c, 104, 238, 92, 194, 10, "#5a3428");
  windowGlow(c, 124, 258, 52, 62, true);
  circ(c, 182, 352, 5, "#ffd94d");
  c.strokeStyle = "#2f7d52"; c.lineWidth = 11;
  c.beginPath(); c.arc(150, 356, 24, 0, Math.PI * 2); c.stroke();
  [[132, 340], [168, 340], [150, 380]].forEach((p) => circ(c, p[0], p[1], 4.5, "#e5484d"));
  const bow = v.bow ? "#5fd4c4" : "#e5484d";
  tri(c, 150, 384, 132, 372, 134, 394, bow);
  tri(c, 150, 384, 168, 372, 166, 394, bow);
  circ(c, 150, 384, 5, bow);
  // big shop window (right)
  rect(c, 232, 196, 320, 212, "#2c2140");
  const wg = c.createLinearGradient(0, 196, 0, 408);
  wg.addColorStop(0, "#ffe3ae"); wg.addColorStop(1, "#f7b96a");
  c.fillStyle = wg; c.fillRect(242, 206, 300, 192);
  // bookshelves inside
  const bookCols = ["#c94f4f", "#3f7fd6", "#2f9e8f", "#e8a13a", "#7a4fd0", "#d66ba0"];
  [248, 306, 364].forEach((shelfY, row) => {
    rect(c, 252, shelfY + 40, 196, 7, "#6b4a2a");
    let x = 258;
    const rand = rng(300 + row * 17);
    while (x < 428) {
      const bw = 11 + rand() * 9, bh = 30 + rand() * 10;
      let col = bookCols[Math.floor(rand() * bookCols.length)];
      if (row === 0 && v.books) col = "#2f6e5e";
      rect(c, x, shelfY + 40 - bh, bw, bh, col);
      rect(c, x + 2, shelfY + 44 - bh, bw - 4, 3, "rgba(255,255,255,0.55)");
      x += bw + 2.5;
    }
  });
  // reading lamp inside the window
  line(c, 500, 398, 500, 316, "#4a3520", 5);
  tri(c, 476, 316, 524, 316, 512, 282, v.lampDark ? "#6a7595" : "#ffb84d");
  tri(c, 476, 316, 488, 282, 512, 282, v.lampDark ? "#59648a" : "#ff9f43");
  if (!v.lampDark) circ(c, 500, 322, 34, "rgba(255,205,110,0.35)");
  // cat asleep on the window sill
  if (!v.catGone) {
    ell(c, 428, 392, 30, 13, "#3c3c50");
    circ(c, 452, 384, 12, "#3c3c50");
    tri(c, 443, 376, 446, 364, 451, 375, "#3c3c50");
    tri(c, 454, 375, 459, 364, 462, 376, "#3c3c50");
    c.strokeStyle = "#3c3c50"; c.lineWidth = 6; c.lineCap = "round";
    c.beginPath(); c.moveTo(400, 392); c.quadraticCurveTo(384, 380, 392, 366); c.stroke();
    c.lineCap = "butt";
    text(c, "z", 470, 362, 17, "#5a6a9e");
    text(c, "z", 482, 346, 13, "#5a6a9e");
  }
  // poster beside the door
  rect(c, 66, 238, 30, 74, "#f4ecd8");
  text(c, v.poster ? "新" : "雪", 81, 264, 19, "#8c2f39");
  rect(c, 73, 284, 16, 3, "#9a8a6a"); rect(c, 73, 292, 16, 3, "#9a8a6a");
  // bicycle with a flower basket
  c.strokeStyle = "#22304f"; c.lineWidth = 4;
  circ(c, 452, 446, 21, "rgba(0,0,0,0)"); c.beginPath(); c.arc(452, 446, 21, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(536, 446, 21, 0, Math.PI * 2); c.stroke();
  line(c, 452, 446, 492, 408, "#c94f4f", 5);
  line(c, 492, 408, 536, 446, "#c94f4f", 5);
  line(c, 492, 408, 488, 446, "#c94f4f", 5);
  line(c, 488, 446, 536, 446, "#c94f4f", 4);
  line(c, 536, 446, 528, 402, "#22304f", 4);
  line(c, 516, 400, 540, 400, "#22304f", 4);
  rect(c, 470, 398, 30, 7, "#5a3d24");
  tri(c, 540, 408, 572, 408, 564, 436, "#b07a45");
  tri(c, 540, 408, 548, 436, 564, 436, "#96653a");
  if (!v.basket) {
    [[548, 402], [558, 396], [566, 404]].forEach((p, i) =>
      circ(c, p[0], p[1], 6, ["#ff8fab", "#ffd94d", "#c792ff"][i]));
  }
  gift(c, 150, 452, 0.95, v.gift ? "#2f9e8f" : "#c94f4f", "#ffd94d");
  pineTree(c, 596, 440, 0.62, { ornaments: true });
  fallingSnow(c, 81, 76);
}

/* ---------- scene 5: Train Platform ---------- */
function paintTrain(c, v) {
  sky(c, "#131e4a", "#3a4c8c", 91, 58);
  moon(c, 84, 58, 20, false);
  // station roof + hanging sign
  rect(c, 0, 96, 640, 16, "#232f5c");
  rect(c, 0, 88, 640, 9, "#ffffff");
  for (let i = 0; i < 9; i++) line(c, 30 + i * 74, 112, 52 + i * 74, 148, "#1c2850", 6);
  line(c, 120, 112, 120, 132, "#0f1738", 3); line(c, 252, 112, 252, 132, "#0f1738", 3);
  roundRect(c, 96, 132, 180, 42, 8, "#173a6e");
  text(c, v.sign ? "南站 · SOUTH" : "北站 · NORTH", 186, 154, 19, "#ffffff");
  // birds on a wire
  c.strokeStyle = "rgba(15,23,56,0.8)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(360, 66); c.quadraticCurveTo(500, 92, 640, 60); c.stroke();
  const birdXs = v.bird ? [428, 486] : [428, 486, 544];
  birdXs.forEach((x, i) => {
    const y = 76 + Math.sin((x - 360) / 280 * Math.PI) * 8;
    ell(c, x, y, 9, 7, "#101a3e");
    circ(c, x + 8, y - 6, 5, "#101a3e");
    tri(c, x + 12, y - 6, x + 19, y - 4, x + 12, y - 2, "#ffb84d");
    tri(c, x - 8, y - 2, x - 19, y - 9, x - 7, y + 4, "#101a3e");
  });
  // the train
  roundRect(c, 36, 196, 568, 158, 26, "#2e6e8e");
  rect(c, 36, 196, 568, 18, "#ffffff");
  rect(c, 36, 318, 568, 20, v.stripe ? "#ffb84d" : "#e5484d");
  rect(c, 36, 338, 568, 16, "#1e4a61");
  // windows with passengers
  const hats = ["#e5484d", "#ffd94d", "#2f9e8f", "#c792ff", "#ff8fab"];
  for (let i = 0; i < 5; i++) {
    const x = 66 + i * 104;
    roundRect(c, x, 228, 82, 72, 12, "#ffe3ae");
    rect(c, x, 228, 82, 16, "rgba(255,170,80,0.6)");
    const px = x + 41;
    circ(c, px, 272, 15, "#ffd9b3");
    const hatCol = i === 2 && v.hat ? "#3f7fd6" : hats[i];
    c.fillStyle = hatCol; c.beginPath(); c.arc(px, 266, 16, Math.PI, 0); c.fill();
    rect(c, px - 17, 264, 34, 6, hatCol);
    circ(c, px - 5, 274, 2, "#22304f"); circ(c, px + 5, 274, 2, "#22304f");
    c.strokeStyle = "#22304f"; c.lineWidth = 2;
    c.beginPath(); c.arc(px, 280, 6, 0.3, Math.PI - 0.3); c.stroke();
    roundRect(c, px - 17, 288, 34, 14, 6, ["#3f7fd6", "#7a4fd0", "#d64550", "#2f9e8f", "#e8a13a"][i]);
  }
  // doors + wheels
  [150, 470].forEach((x) => {
    roundRect(c, x, 222, 8, 116, 3, "#1e4a61");
  });
  [110, 250, 400, 540].forEach((x) => {
    circ(c, x, 362, 17, "#141e42"); circ(c, x, 362, 7, "#5a6a9e");
  });
  // platform
  rect(c, 0, 378, 640, 102, "#39477a");
  rect(c, 0, 378, 640, 10, "#eef3ff");
  rect(c, 0, 404, 640, 6, "#ffd94d");
  for (let i = 0; i < 16; i++) rect(c, 12 + i * 40, 404, 20, 6, "#39477a");
  // clock on a post
  line(c, 588, 440, 588, 300, "#232c4e", 6);
  circ(c, 588, 282, 27, "#232c4e");
  circ(c, 588, 282, 22, "#ffffff");
  const hourA = v.clock ? -0.5 : -2.2, minA = v.clock ? 2.6 : 0.9;
  line(c, 588, 282, 588 + Math.sin(hourA) * 12, 282 - Math.cos(hourA) * 12, "#22304f", 4);
  line(c, 588, 282, 588 + Math.sin(minA) * 17, 282 - Math.cos(minA) * 17, "#22304f", 3);
  circ(c, 588, 282, 3, "#e5484d");
  // signal light
  line(c, 52, 440, 52, 330, "#232c4e", 6);
  roundRect(c, 36, 268, 32, 64, 9, "#141e42");
  circ(c, 52, 286, 9, v.signal ? "#3a4468" : "#ff5a4d");
  circ(c, 52, 314, 9, v.signal ? "#4ade80" : "#3a4468");
  if (!v.signal) circ(c, 52, 286, 17, "rgba(255,90,77,0.35)");
  if (v.signal) circ(c, 52, 314, 17, "rgba(74,222,128,0.35)");
  // bench, luggage, traveller, lamp
  rect(c, 196, 424, 150, 10, "#8a5f36");
  rect(c, 196, 402, 150, 8, "#a06a3e");
  [208, 322].forEach((x) => rect(c, x, 434, 9, 26, "#3a2c1c"));
  roundRect(c, 372, 404, 52, 56, 8, v.suitcase ? "#2f9e8f" : "#c94f4f");
  rect(c, 372, 428, 52, 7, "rgba(0,0,0,0.25)");
  c.strokeStyle = "#3a2c1c"; c.lineWidth = 4;
  c.beginPath(); c.moveTo(386, 404); c.lineTo(386, 390); c.lineTo(410, 390); c.lineTo(410, 404); c.stroke();
  circ(c, 398, 418, 8, "#ffd94d");
  person(c, 468, 462, 1.08, "#7a4fd0", "#5fd4c4", "#ffd94d");
  lampPost(c, 128, 462, 1.0, !v.lampDark);
  gift(c, 540, 466, 0.85, "#3f7fd6", "#ffffff");
  fallingSnow(c, 101, 84);
}

/* ---------- scene 6: Rooftop Greenhouse ---------- */
function paintGreenhouse(c, v) {
  sky(c, "#101c48", "#37508f", 111, 90);
  moon(c, 566, 62, 25, v.moon);
  // city skyline behind the roof
  const rand = rng(17);
  for (let i = 0; i < 11; i++) {
    let bw = 44 + rand() * 34, bh = 90 + rand() * 130;
    const x = i * 60 - 10;
    if (i === 8) { bw = 54; bh = 140; } // fixed tower: its lit window is a difference
    rect(c, x, 360 - bh, bw, bh, "#182650");
    rect(c, x, 360 - bh, bw, 6, "#dfe9ff");
    for (let wy = 0; wy < 6; wy++) for (let wx = 0; wx < 3; wx++) {
      const lit = rand() > 0.42;
      const special = i === 8 && wy === 1 && wx === 1;
      rect(c, x + 8 + wx * 15, 372 - bh + wy * 21, 8, 10,
           special ? (v.cityWindow ? "#33406e" : "#ffd98a") : (lit ? "#ffd98a" : "#2a3868"));
    }
  }
  // rooftop
  rect(c, 0, 420, 640, 60, "#2c3a6e");
  rect(c, 0, 412, 640, 12, "#eef3ff");
  // glass dome
  const dome = () => {
    c.beginPath();
    c.moveTo(120, 420); c.lineTo(120, 300);
    c.quadraticCurveTo(120, 150, 320, 142);
    c.quadraticCurveTo(520, 150, 520, 300);
    c.lineTo(520, 420); c.closePath();
  };
  dome();
  const gg = c.createLinearGradient(0, 140, 0, 420);
  gg.addColorStop(0, "rgba(170,220,255,0.30)");
  gg.addColorStop(1, "rgba(255,214,150,0.34)");
  c.fillStyle = gg; c.fill();
  c.save(); dome(); c.clip();
  // warm interior glow + shelves of plants
  circ(c, 320, 330, 190, "rgba(255,190,110,0.20)");
  [300, 366].forEach((shelfY, row) => {
    rect(c, 150, shelfY + 34, 340, 8, "#5a3d24");
    const potXs = row === 0 ? [186, 258, 330, 402] : [222, 294, 366, 438];
    potXs.forEach((x, i) => {
      if (row === 1 && i === 3 && v.potGone) return;
      tri(c, x - 17, shelfY + 34, x + 17, shelfY + 34, x + 12, shelfY + 8, "#b0603c");
      tri(c, x - 17, shelfY + 34, x - 12, shelfY + 8, x + 12, shelfY + 8, "#c96f47");
      rect(c, x - 18, shelfY + 2, 36, 9, "#a0522d");
      const leaf = ["#2f9e6e", "#3cb57f", "#27855c"][i % 3];
      ell(c, x, shelfY - 16, 22, 17, leaf);
      ell(c, x - 15, shelfY - 6, 14, 11, leaf);
      ell(c, x + 15, shelfY - 6, 14, 11, leaf);
      const flowerCol = row === 0 && i === 1 && v.flowers ? "#5fd4c4" : ["#ff8fab", "#ffd94d", "#c792ff", "#ff6b7a"][i];
      [[-10, -22], [8, -28], [0, -12]].forEach((p) => circ(c, x + p[0], shelfY + p[1], 5, flowerCol));
    });
  });
  // little pine + hanging lantern inside
  pineTree(c, 320, 300, 0.78, { ornaments: true, starTop: true });
  line(c, 196, 176, 196, 206, "#0f1738", 2);
  ell(c, 196, 226, 17, 21, v.lantern ? "#5fd4c4" : "#ff8fab");
  text(c, "春", 196, 228, 16, "#ffffff");
  line(c, 448, 176, 448, 206, "#0f1738", 2);
  ell(c, 448, 226, 17, 21, "#ffb84d");
  text(c, "暖", 448, 228, 16, "#ffffff");
  stringLights(c, 150, 196, 490, 196, 44, 11, ["#ffd94d", "#ff8fab", "#5fd4c4"], v.bulbDark ? 7 : -1);
  c.restore();
  // dome frame
  dome(); c.strokeStyle = "#dfe9ff"; c.lineWidth = 5; c.stroke();
  c.strokeStyle = "rgba(223,233,255,0.75)"; c.lineWidth = 3;
  [200, 320, 440].forEach((x) => {
    c.beginPath(); c.moveTo(x, 420);
    c.quadraticCurveTo(x + (320 - x) * 0.12, 240, 320 + (x - 320) * 0.55, 158); c.stroke();
  });
  c.beginPath(); c.moveTo(122, 300); c.quadraticCurveTo(320, 262, 518, 300); c.stroke();
  rect(c, 108, 414, 424, 12, "#8a5f36");
  // cat + watering can + crates on the roof
  if (!v.catGone) cat(c, 84, 448, 0.95, "#f2f2f2", false);
  const canCol = v.can ? "#e5484d" : "#2f9e8f";
  roundRect(c, 548, 430, 44, 34, 8, canCol);
  tri(c, 548, 446, 516, 424, 548, 430, canCol);
  circ(c, 514, 422, 7, canCol);
  c.strokeStyle = canCol; c.lineWidth = 5;
  c.beginPath(); c.arc(570, 428, 15, Math.PI, 0); c.stroke();
  rect(c, 24, 380, 58, 34, "#8a5f36");
  [38, 54, 70].forEach((x) => circ(c, x, 376, 10, "#ff9f43"));
  snowman(c, 592, 470, 0.58, "#c792ff");
  fallingSnow(c, 121, 92);
}

/* ---------- scene catalogue ---------- */
const SCENES = [
  {
    id: "alley", name: "Lantern Alley", paint: paintAlley, seconds: 180,
    blurb: "A snowy lane of lanterns and one very proud cat.",
    diffs: [
      { id: "moon", x: 552, y: 66, r: 40, label: "The moon turned into a crescent" },
      { id: "lantern", x: 320, y: 182, r: 44, label: "The big 福 lantern changed colour" },
      { id: "sign", x: 450, y: 228, r: 40, label: "The shop sign says 酒 instead of 茶" },
      { id: "windowDark", x: 53, y: 184, r: 38, label: "A lit window went dark" },
      { id: "bulbDark", x: 404, y: 222, r: 34, label: "One string bulb burned out" },
      { id: "birdGone", x: 240, y: 154, r: 34, label: "The bird on the wire flew away" },
      { id: "umbrella", x: 268, y: 262, r: 46, label: "The cart umbrella changed colour" },
      { id: "catGone", x: 108, y: 332, r: 40, label: "The orange cat left its wall" },
      { id: "scarf", x: 150, y: 392, r: 42, label: "The snowman's scarf changed colour" },
    ],
  },
  {
    id: "hotpot", name: "Hotpot Stall", paint: paintHotpot, seconds: 180,
    blurb: "Steam, spice and a chef who never blinks.",
    diffs: [
      { id: "awning", x: 170, y: 186, r: 52, label: "The awning stripes changed colour" },
      { id: "lid", x: 320, y: 372, r: 52, label: "A lid appeared on the hotpot" },
      { id: "chefHat", x: 320, y: 302, r: 38, label: "The chef lost his tall hat" },
      { id: "menu", x: 278, y: 292, r: 36, label: "One menu board is missing" },
      { id: "bulbDark", x: 240, y: 252, r: 34, label: "One string bulb burned out" },
      { id: "stool", x: 478, y: 438, r: 38, label: "A stool changed colour" },
      { id: "fruit", x: 550, y: 416, r: 44, label: "Oranges became apples" },
      { id: "catGone", x: 120, y: 446, r: 40, label: "The cat under the counter vanished" },
    ],
  },
  {
    id: "rink", name: "Ice Rink", paint: paintRink, seconds: 200,
    blurb: "Three skaters, two pines and one slippery secret.",
    diffs: [
      { id: "moon", x: 556, y: 64, r: 40, label: "The moon turned into a crescent" },
      { id: "banner", x: 250, y: 154, r: 46, label: "The banner changed colour" },
      { id: "bannerText", x: 380, y: 154, r: 52, label: "The banner words changed" },
      { id: "treeStar", x: 66, y: 192, r: 36, label: "The pine's star changed colour" },
      { id: "lampDark", x: 448, y: 228, r: 38, label: "A rink lamp went dark" },
      { id: "scarf", x: 238, y: 338, r: 42, label: "A skater's hat and scarf changed colour" },
      { id: "cone", x: 216, y: 432, r: 38, label: "One traffic cone is missing" },
      { id: "noseGone", x: 104, y: 410, r: 36, label: "The snowman lost its carrot nose" },
    ],
  },
  {
    id: "bookshop", name: "Bookshop Window", paint: paintBookshop, seconds: 200,
    blurb: "Warm light, tall shelves and a sleeping shop cat.",
    diffs: [
      { id: "sign", x: 232, y: 127, r: 34, label: "The sign badge says 茶 instead of 书" },
      { id: "books", x: 340, y: 268, r: 52, label: "The top shelf of books changed colour" },
      { id: "catGone", x: 432, y: 386, r: 44, label: "The shop cat left the window sill" },
      { id: "bow", x: 150, y: 384, r: 38, label: "The wreath bow changed colour" },
      { id: "lampDark", x: 500, y: 300, r: 42, label: "The reading lamp went dark" },
      { id: "poster", x: 81, y: 264, r: 36, label: "The poster character changed" },
      { id: "basket", x: 556, y: 400, r: 38, label: "The bicycle basket lost its flowers" },
      { id: "gift", x: 150, y: 438, r: 38, label: "The gift box changed colour" },
    ],
  },
  {
    id: "train", name: "Train Platform", paint: paintTrain, seconds: 200,
    blurb: "The night train is boarding — check every window.",
    diffs: [
      { id: "sign", x: 186, y: 153, r: 56, label: "North station became South station" },
      { id: "bird", x: 544, y: 78, r: 36, label: "One bird left the wire" },
      { id: "stripe", x: 320, y: 328, r: 48, label: "The train stripe changed colour" },
      { id: "hat", x: 309, y: 262, r: 40, label: "A passenger's hat changed colour" },
      { id: "clock", x: 588, y: 282, r: 38, label: "The platform clock shows a new time" },
      { id: "signal", x: 52, y: 300, r: 40, label: "The signal turned from red to green" },
      { id: "suitcase", x: 398, y: 430, r: 44, label: "The suitcase changed colour" },
      { id: "lampDark", x: 128, y: 362, r: 40, label: "The platform lamp went dark" },
    ],
  },
  {
    id: "greenhouse", name: "Rooftop Greenhouse", paint: paintGreenhouse, seconds: 220,
    blurb: "Spring hiding inside a glass dome above the snow.",
    diffs: [
      { id: "moon", x: 566, y: 62, r: 40, label: "The moon turned into a crescent" },
      { id: "cityWindow", x: 497, y: 258, r: 38, label: "A city window went dark" },
      { id: "flowers", x: 258, y: 278, r: 44, label: "A pot of flowers changed colour" },
      { id: "lantern", x: 196, y: 226, r: 38, label: "The 春 lantern changed colour" },
      { id: "bulbDark", x: 404, y: 226, r: 34, label: "One string bulb burned out" },
      { id: "potGone", x: 438, y: 386, r: 42, label: "A plant pot is missing from the shelf" },
      { id: "catGone", x: 84, y: 442, r: 42, label: "The white cat left the roof" },
      { id: "can", x: 566, y: 444, r: 44, label: "The watering can changed colour" },
    ],
  },
];
