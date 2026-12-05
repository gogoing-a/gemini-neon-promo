// art.js — every cut-paper & glowing neon illustration drawn procedurally into canvases.
// Pure functions of arguments + fixed seeds so every render generates identical crisp pixels.
import { canvas, paperFill, cutPath, label, FONT, stampDistress, neonStroke } from "./paper.js";
import { stream } from "./handmade.js";

export const C = {
  ink: "#1c1824",
  cream: "#f5efe2",
  sticker: "#fcf8ef",
  obsidian: "#171429",
  indigo: "#1e1a3a",
  midnight: "#100d21",
  gold: "#e5c16c",
  cyan: "#3ef3ff",
  cyanDeep: "#1498b8",
  magenta: "#ff3ec9",
  magentaDeep: "#c4248b",
  solar: "#ffe14d",
  solarDeep: "#d9961e",
  violet: "#9e6bff",
};

export const K = [C.cyanDeep, C.magentaDeep, C.solarDeep];
export const K_NEON = [C.cyan, C.magenta, C.solar];
export const K_LABEL = ["思考 · REASON", "生成 · CREATE", "瞬息 · SPEED"];
export const PANEL_TITLES = ["CODE", "ART", "WORLD"];
export const PANEL_CN = ["编码", "视觉", "造物"];

// ------------------------------------------------------------------ helpers
function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function poly(g, pts) {
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
}
function geminiStarPath(g, cx, cy, rOuter, rInner = rOuter * 0.22) {
  g.moveTo(cx, cy - rOuter);
  g.quadraticCurveTo(cx + rInner * 0.55, cy - rInner * 0.55, cx + rOuter, cy);
  g.quadraticCurveTo(cx + rInner * 0.55, cy + rInner * 0.55, cx, cy + rOuter);
  g.quadraticCurveTo(cx - rInner * 0.55, cy + rInner * 0.55, cx - rOuter, cy);
  g.quadraticCurveTo(cx - rInner * 0.55, cy - rInner * 0.55, cx, cy - rOuter);
  g.closePath();
}
function shadowed(g, fn, { blur = 10, dx = 4, dy = 5, a = 0.34 } = {}) {
  g.save();
  g.shadowColor = `rgba(12,8,20,${a})`;
  g.shadowBlur = blur;
  g.shadowOffsetX = dx;
  g.shadowOffsetY = dy;
  fn();
  g.restore();
}
function cutFill(g, build, color, seed = 1, { shadow = true } = {}) {
  g.beginPath(); build(g);
  if (shadow) shadowed(g, () => { g.fillStyle = color; g.fill(); });
  else { g.fillStyle = color; g.fill(); }
  g.save(); g.beginPath(); build(g); g.clip();
  const r = stream(seed);
  for (let i = 0; i < 220; i++) {
    g.strokeStyle = r() < 0.5 ? "rgba(255,255,255,0.065)" : "rgba(0,0,0,0.055)";
    g.lineWidth = 0.8 + r();
    const x = r() * g.canvas.width, y = r() * g.canvas.height, a = r() * Math.PI, l = 6 + r() * 14;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.restore();
}
function stickerMargin(g, builders, margin, fillCol = C.sticker) {
  g.save();
  g.lineJoin = "round"; g.lineCap = "round";
  g.strokeStyle = fillCol; g.fillStyle = fillCol; g.lineWidth = margin * 2;
  shadowed(g, () => {
    for (const b of builders) { g.beginPath(); b(g); g.stroke(); g.fill(); }
  }, { blur: 6, dx: 0, dy: 2, a: 0.28 });
  g.restore();
}

// ------------------------------------------------------------------ table (warm walnut desk)
export function drawTable(size = 2048) {
  const c = canvas(size, size), g = c.getContext("2d"), r = stream(4242);
  g.fillStyle = "#523c2d";
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 360; i++) {
    const y0 = r() * size, k = 1 + Math.floor(r() * 3), amp = 3 + r() * 16, ph = r() * 6.283;
    const k2 = k * 3 + 1, amp2 = amp * 0.3;
    const dark = r() < 0.62;
    g.strokeStyle = dark ? `rgba(28,17,10,${0.07 + r() * 0.16})` : `rgba(145,108,76,${0.05 + r() * 0.12})`;
    g.lineWidth = 1 + r() * (dark ? 5 : 3);
    for (const off of [-size, 0, size]) {
      g.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const y = y0 + off + Math.sin((x / size) * 6.283 * k + ph) * amp + Math.sin((x / size) * 6.283 * k2 + ph * 1.7) * amp2;
        if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(18,10,6,${r() * 0.13})`;
    g.fillRect(r() * size, r() * size, 1 + r() * 2, 1);
  }
  return c;
}

// ------------------------------------------------------------------ cloth cover + inner pages
export function drawCover(w = 2048, h = 1120, withTitle = true) {
  const c = canvas(w, h), g = c.getContext("2d"), r = stream(77);
  g.fillStyle = C.obsidian;
  g.fillRect(0, 0, w, h);
  // woven bookcloth grain
  for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.032})`; g.fillRect(0, y, w, 1); }
  for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.045})`; g.fillRect(x, 0, 1, h); }
  if (withTitle) {
    // embossed foil border
    g.strokeStyle = C.gold; g.lineWidth = 6; g.strokeRect(86, 86, w - 172, h - 172);
    g.lineWidth = 2.5; g.strokeRect(110, 110, w - 220, h - 220);
    // corner paper-craft brackets
    for (const [cx, cy, sx, sy] of [[130, 130, 1, 1], [w - 130, 130, -1, 1], [130, h - 130, 1, -1], [w - 130, h - 130, -1, -1]]) {
      g.strokeStyle = C.gold; g.lineWidth = 4;
      g.beginPath(); g.moveTo(cx, cy + sy * 44); g.lineTo(cx, cy); g.lineTo(cx + sx * 44, cy); g.stroke();
    }
    // recessed Gemini 4-point star frame at top-center
    g.save();
    g.beginPath(); geminiStarPath(g, w / 2, 345, 145, 36);
    g.fillStyle = "#0b0918"; g.fill();
    g.lineWidth = 5; g.strokeStyle = C.gold; g.stroke();
    g.restore();

    label(g, "GEMINI NEON", w / 2, 650, { font: FONT.serif(900, 176), color: C.gold, spacing: 20 });
    label(g, "POP-UP EDITION · 折叠之光", w / 2, 795, { font: FONT.type(52), color: "#c2b6d6", spacing: 10 });
    // three color dots for the three pull-tabs
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc(w / 2 + (i - 1) * 76, 910, 14, 0, 6.283);
      g.fillStyle = K_NEON[i];
      g.fill();
    }
    stampDistress(g, 0, 0, w, h, 14, 0.09);
  }
  return c;
}

export function drawCoverStarGlow(w = 512, h = 512) {
  const c = canvas(w, h), g = c.getContext("2d");
  const gr = g.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w * 0.46);
  gr.addColorStop(0, "rgba(255,255,255,0.95)");
  gr.addColorStop(0.22, "rgba(62,243,255,0.72)");
  gr.addColorStop(0.50, "rgba(255,62,201,0.22)");
  gr.addColorStop(0.80, "rgba(255,62,201,0.04)");
  gr.addColorStop(1, "rgba(255,62,201,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  neonStroke(g, (g) => geminiStarPath(g, w / 2, h / 2, w * 0.34, w * 0.08), C.cyan, 9, { blur: 24, fillAlpha: 0.65 });
  g.beginPath(); geminiStarPath(g, w / 2, h / 2, w * 0.21, w * 0.048);
  g.fillStyle = "#ffffff"; g.fill();
  return c;
}

export function drawFloorPage(w = 2048, h = 1120) {
  const c = canvas(w, h), g = c.getContext("2d");
  paperFill(g, w, h, "#191532", { seed: 801, fibres: 1.3, mottle: 0.06 });
  // subtle craft-mat fold & neon registration grid
  g.strokeStyle = "rgba(110, 230, 255, 0.14)";
  g.lineWidth = 2;
  for (let x = 128; x < w; x += 128) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x, h - 40); g.stroke(); }
  for (let y = 112; y < h; y += 112) { g.beginPath(); g.moveTo(40, y); g.lineTo(w - 40, y); g.stroke(); }
  // dashed fold crease near spine
  g.setLineDash([18, 14]);
  g.strokeStyle = "rgba(255, 225, 77, 0.28)";
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(60, 64); g.lineTo(w - 60, 64); g.stroke();
  g.setLineDash([]);
  return c;
}

export function drawPaperSheet(w, h, color, seed) {
  const c = canvas(w, h), g = c.getContext("2d");
  paperFill(g, w, h, color, { seed, fibres: 1.2 });
  return c;
}

// ------------------------------------------------------------------ Beat 1 prompt slip
export function drawPromptSlip(w = 960, h = 540) {
  const c = canvas(w, h), g = c.getContext("2d");
  cutPath(g, [[10, 10], [w - 10, 10], [w - 10, h - 10], [10, h - 10]], { seed: 21, wobble: 1.5 });
  g.save(); g.clip();
  paperFill(g, w, h, "#f6f0e4", { seed: 22 });
  // neon tricolor edge stripe on left
  g.fillStyle = C.cyan; g.fillRect(0, 0, 26, h / 3);
  g.fillStyle = C.magenta; g.fillRect(0, h / 3, 26, h / 3);
  g.fillStyle = C.solar; g.fillRect(0, (2 * h) / 3, 26, h / 3);
  g.restore();
  label(g, "PROMPT · 灵感纸条", 78, 88, { font: FONT.type(42), color: "#6a6072", align: "left", spacing: 4 });
  g.strokeStyle = "rgba(106,96,114,0.32)"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(78, 128); g.lineTo(w - 64, 128); g.stroke();
  label(g, "点亮一座霓虹纸艺世界", w / 2 + 12, 290, { font: FONT.serif(900, 76), color: "#1c1824", spacing: 4 });
  label(g, "FOLD THE LIGHT  ✦  GEMINI NEON", w / 2 + 12, 405, { font: FONT.type(34), color: "#c4248b", spacing: 5 });
  return c;
}

// ------------------------------------------------------------------ pull-tabs, icons, tags & checks
function drawIcon(g, k, x, y, s, color) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = color; g.fillStyle = color;
  g.lineWidth = Math.max(5, s * 0.14);
  g.lineCap = "round"; g.lineJoin = "round";
  if (k === 0) {
    // Prism / crystal thought
    g.beginPath(); poly(g, [[0, -s], [s * 0.92, s * 0.65], [-s * 0.92, s * 0.65]]); g.stroke();
    g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s * 0.65); g.moveTo(-s * 0.45, -s * 0.12); g.lineTo(s * 0.45, -s * 0.12); g.stroke();
  } else if (k === 1) {
    // 4-point Gemini creation spark
    g.beginPath(); geminiStarPath(g, 0, 0, s, s * 0.24); g.fill();
  } else {
    // Lightning / speed wave
    g.beginPath(); poly(g, [[s * 0.15, -s], [-s * 0.62, s * 0.1], [0, s * 0.1], [-s * 0.18, s], [s * 0.65, -s * 0.12], [0.02 * s, -s * 0.12]]); g.fill();
  }
  g.restore();
}

export function drawTab(k, w = 140, h = 512) {
  const c = canvas(w, h), g = c.getContext("2d");
  paperFill(g, w, h, K[k], { seed: 140 + k, fibres: 1, mottle: 0.06 });
  g.fillStyle = K_NEON[k];
  g.fillRect(0, 0, 16, h);
  g.fillStyle = "rgba(255,255,255,0.28)";
  g.fillRect(16, 0, 6, h);
  return c;
}

export function drawTag(k, w = 780, h = 300) {
  const c = canvas(w, h), g = c.getContext("2d");
  cutPath(g, [[10, 10], [w - 10, 10], [w - 10, h - 10], [10, h - 10]], { seed: 150 + k, wobble: 1.4 });
  g.save(); g.clip();
  paperFill(g, w, h, "#f6f0e4", { seed: 160 + k });
  g.fillStyle = K[k]; g.fillRect(0, 0, w, 30);
  g.fillStyle = K_NEON[k]; g.fillRect(0, 30, w, 8);
  g.restore();
  drawIcon(g, k, 96, h / 2 + 16, 52, K[k]);
  label(g, K_LABEL[k], w / 2 + 54, h / 2 + 18, { font: FONT.serif(900, 74), color: C.ink, spacing: 2 });
  return c;
}

export function drawCheck(k, w = 256) {
  const c = canvas(w, w), g = c.getContext("2d");
  const b = (g) => poly(g, [[34, 128], [78, 90], [112, 138], [196, 34], [236, 76], [112, 214]]);
  stickerMargin(g, [b], 14);
  cutFill(g, b, K_NEON[k], 93 + k, { shadow: false });
  return c;
}

// ------------------------------------------------------------------ Beat 2 backdrop scroll (Midnight Neon Horizon)
export function drawBackdrop(w = 2048, h = 1120) {
  const c = canvas(w, h), g = c.getContext("2d"), r = stream(201);
  // Deep night sky paper gradient
  const sky = g.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, "#0b0822");
  sky.addColorStop(0.52, "#1c1348");
  sky.addColorStop(0.84, "#4b1b66");
  sky.addColorStop(1, "#82266e");
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  paperFill(g, w, h, "rgba(0,0,0,0)", { seed: 202, fibres: 0.9, mottle: 0.05 });

  // Cut-paper twinkling stars
  for (let i = 0; i < 85; i++) {
    const x = r() * w, y = r() * 440, s = 2 + r() * 5;
    g.fillStyle = i % 3 === 0 ? "rgba(62,243,255,0.75)" : i % 3 === 1 ? "rgba(255,225,77,0.72)" : "rgba(255,255,255,0.65)";
    g.fillRect(x, y, s, s);
  }

  // Huge cut-paper Neon Moon / Sun with concentric cutout stripes
  const mx = w * 0.5, my = 445, mr = 235;
  const sunGrad = g.createLinearGradient(mx, my - mr, mx, my + mr);
  sunGrad.addColorStop(0, "#ffe14d");
  sunGrad.addColorStop(0.52, "#ff5bb0");
  sunGrad.addColorStop(1, "#8c2eff");
  cutFill(g, (g) => g.arc(mx, my, mr, 0, 6.283), sunGrad, 203);
  // Synth-wave cut lines across bottom half of moon
  g.fillStyle = "#2b134e";
  for (let i = 0; i < 5; i++) {
    const yy = my + 48 + i * 36;
    g.fillRect(mx - mr - 10, yy, mr * 2 + 20, 6 + i * 3.5);
  }
  // Glowing halo ring around sun
  neonStroke(g, (g) => g.arc(mx, my, mr + 14, 0, 6.283), C.magenta, 5, { blur: 26 });

  // Far & near geometric paper mountains (with neon ridge rim)
  const farMt = [[0, 740], [0, 560], [210, 445], [420, 555], [640, 415], [880, 545], [1160, 545], [1400, 420], [1640, 545], [1860, 455], [2048, 560], [2048, 740]];
  cutFill(g, (g) => poly(g, farMt), "#231a4d", 204);
  neonStroke(g, (g) => { g.moveTo(0, 560); for (let i = 2; i < farMt.length - 1; i++) g.lineTo(farMt[i][0], farMt[i][1]); }, C.violet, 4, { blur: 16 });

  const nearMt = [[0, 760], [0, 635], [180, 545], [370, 650], [540, 575], [720, 670], [1320, 670], [1510, 570], [1710, 655], [1890, 555], [2048, 630], [2048, 760]];
  cutFill(g, (g) => poly(g, nearMt), "#171136", 205);
  neonStroke(g, (g) => { g.moveTo(0, 635); for (let i = 2; i < nearMt.length - 1; i++) g.lineTo(nearMt[i][0], nearMt[i][1]); }, C.cyan, 4, { blur: 18 });

  // Lower horizon floor + neon perspective grid
  cutFill(g, (g) => g.rect(0, 720, w, h - 720), "#100c26", 206, { shadow: false });
  neonStroke(g, (g) => { g.moveTo(0, 722); g.lineTo(w, 722); }, C.cyan, 5, { blur: 18 });
  g.save();
  g.strokeStyle = "rgba(62,243,255,0.34)";
  g.lineWidth = 3;
  for (let i = 1; i <= 6; i++) {
    const y = 722 + Math.pow(i / 6, 1.7) * (h - 722);
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
  }
  for (let k = -8; k <= 8; k++) {
    g.beginPath(); g.moveTo(w / 2 + k * 90, 722); g.lineTo(w / 2 + k * 340, h); g.stroke();
  }
  g.restore();

  // Left & right cut-paper neon city towers framing the center stage
  const towers = [
    [35, 110, 290, C.cyan], [160, 95, 220, C.magenta], [270, 120, 340, C.solar],
    [1660, 120, 330, C.cyan], [1795, 96, 235, C.magenta], [1908, 112, 295, C.solar],
  ];
  for (const [tx, tw, th, ncol] of towers) {
    const base = 730;
    cutFill(g, (g) => g.rect(tx, base - th, tw, th), "#15122e", 210 + tx);
    neonStroke(g, (g) => { g.moveTo(tx, base); g.lineTo(tx, base - th); g.lineTo(tx + tw, base - th); g.lineTo(tx + tw, base); }, ncol, 3.5, { blur: 14 });
    g.fillStyle = ncol;
    for (let wy = base - th + 28; wy < base - 26; wy += 34) {
      for (let wx = tx + 18; wx < tx + tw - 20; wx += 28) {
        if (r() < 0.7) g.fillRect(wx, wy, 12, 16);
      }
    }
  }
  return c;
}

export function drawBeam(w = 1024, h = 280) {
  const c = canvas(w, h), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, w, 0);
  gr.addColorStop(0, "rgba(62,243,255,0.85)");
  gr.addColorStop(0.55, "rgba(255,62,201,0.35)");
  gr.addColorStop(1, "rgba(62,243,255,0)");
  g.fillStyle = gr;
  g.beginPath(); poly(g, [[0, h / 2 - 12], [w, 0], [w, h], [0, h / 2 + 12]]); g.fill();
  return c;
}

// ------------------------------------------------------------------ Beat 3 mid-layer standees (waves, arches, origami prism)
export function drawNeonWaves(w = 2048, h = 280) {
  const c = canvas(w, h), g = c.getContext("2d");
  const top = (g) => {
    g.moveTo(0, h); g.lineTo(0, 108);
    for (let x = 0; x < w; x += 256) {
      g.bezierCurveTo(x + 42, 32, x + 150, 22, x + 182, 76);
      g.bezierCurveTo(x + 198, 104, x + 226, 114, x + 256, 108);
    }
    g.lineTo(w, h); g.closePath();
  };
  cutFill(g, top, "#17254a", 240);
  g.save(); g.beginPath(); top(g); g.clip();
  g.fillStyle = "#101a38"; g.fillRect(0, 180, w, h);
  g.restore();
  neonStroke(g, (g) => {
    g.moveTo(0, 108);
    for (let x = 0; x < w; x += 256) {
      g.bezierCurveTo(x + 42, 32, x + 150, 22, x + 182, 76);
      g.bezierCurveTo(x + 198, 104, x + 226, 114, x + 256, 108);
    }
  }, C.cyan, 8, { blur: 22 });
  return c;
}

export function drawNeonArches(w = 2048, h = 340) {
  const c = canvas(w, h), g = c.getContext("2d");
  const build = (g) => {
    g.moveTo(0, h);
    g.lineTo(0, 140);
    g.lineTo(140, 48); g.lineTo(310, 130);
    g.lineTo(480, 130); g.lineTo(540, 220);
    g.lineTo(1508, 220); g.lineTo(1568, 130);
    g.lineTo(1738, 130); g.lineTo(1908, 48);
    g.lineTo(w, 140); g.lineTo(w, h);
    g.closePath();
  };
  cutFill(g, build, "#251442", 250);
  neonStroke(g, (g) => {
    g.moveTo(0, 140); g.lineTo(140, 48); g.lineTo(310, 130); g.lineTo(480, 130); g.lineTo(540, 220);
    g.lineTo(1508, 220); g.lineTo(1568, 130); g.lineTo(1738, 130); g.lineTo(1908, 48); g.lineTo(w, 140);
  }, C.magenta, 7, { blur: 20 });
  // glowing geometric windows in side arches
  for (const ax of [140, 1908]) {
    neonStroke(g, (g) => g.arc(ax, 185, 44, Math.PI, 0), C.solar, 5, { blur: 16 });
  }
  return c;
}

export function drawOrigamiPrism(w = 640, h = 760) {
  const c = canvas(w, h), g = c.getContext("2d");
  const left = (g) => poly(g, [[w / 2, 46], [w * 0.14, h * 0.56], [w / 2, h - 46]]);
  const right = (g) => poly(g, [[w / 2, 46], [w * 0.86, h * 0.56], [w / 2, h - 46]]);
  stickerMargin(g, [left, right], 16, C.sticker);
  cutFill(g, left, "#183354", 310, { shadow: false });
  cutFill(g, right, "#2a1b54", 311, { shadow: false });
  neonStroke(g, (g) => poly(g, [[w / 2, 46], [w * 0.86, h * 0.56], [w / 2, h - 46], [w * 0.14, h * 0.56]]), C.cyan, 8, { blur: 24 });
  neonStroke(g, (g) => {
    g.moveTo(w / 2, 46); g.lineTo(w / 2, h - 46);
    g.moveTo(w * 0.14, h * 0.56); g.lineTo(w * 0.86, h * 0.56);
  }, C.magenta, 5, { blur: 18 });
  neonStroke(g, (g) => geminiStarPath(g, w / 2, h * 0.50, 82, 20), C.solar, 6, { blur: 22, fillAlpha: 0.45 });
  return c;
}

// ------------------------------------------------------------------ Beat 4: 3-panel accordion (CODE · ART · WORLD)
function panelIllustration(shape, idx, W, H) {
  if (idx === 0) {
    // 01 CODE: layered terminal window + glowing 3D logic cube + prompt lines
    shape("frame", (g) => rr(g, W * 0.08, H * 0.12, W * 0.84, H * 0.76, 18));
    shape("bar", (g) => g.rect(W * 0.08, H * 0.12, W * 0.84, H * 0.14));
    shape("accent", (g) => { g.arc(W * 0.15, H * 0.19, 10, 0, 6.283); g.arc(W * 0.21, H * 0.19, 10, 0, 6.283); g.arc(W * 0.27, H * 0.19, 10, 0, 6.283); });
    shape("line", (g) => {
      g.moveTo(W * 0.16, H * 0.40); g.lineTo(W * 0.48, H * 0.40);
      g.moveTo(W * 0.16, H * 0.52); g.lineTo(W * 0.42, H * 0.52);
      g.moveTo(W * 0.16, H * 0.64); g.lineTo(W * 0.50, H * 0.64);
      g.moveTo(W * 0.16, H * 0.76); g.lineTo(W * 0.36, H * 0.76);
    });
    // Isometric wireframe cube on right
    const cx = W * 0.71, cy = H * 0.56, r = H * 0.21;
    shape("hero", (g) => poly(g, [
      [cx, cy - r], [cx + r * 0.86, cy - r * 0.5], [cx + r * 0.86, cy + r * 0.5],
      [cx, cy + r], [cx - r * 0.86, cy + r * 0.5], [cx - r * 0.86, cy - r * 0.5],
    ]));
    shape("heroLine", (g) => {
      g.moveTo(cx, cy - r); g.lineTo(cx, cy);
      g.moveTo(cx, cy); g.lineTo(cx + r * 0.86, cy - r * 0.5);
      g.moveTo(cx, cy); g.lineTo(cx - r * 0.86, cy - r * 0.5);
      g.moveTo(cx, cy); g.lineTo(cx, cy + r);
    });
  } else if (idx === 1) {
    // 02 ART: radiant Gemini star prism + sweeping kinetic ribbons + orbiting circles
    shape("ribbon", (g) => {
      g.moveTo(W * 0.06, H * 0.78);
      g.bezierCurveTo(W * 0.28, H * 0.20, W * 0.68, H * 0.88, W * 0.94, H * 0.24);
    });
    shape("ribbon2", (g) => {
      g.moveTo(W * 0.08, H * 0.30);
      g.bezierCurveTo(W * 0.36, H * 0.86, W * 0.64, H * 0.16, W * 0.92, H * 0.74);
    });
    shape("hero", (g) => geminiStarPath(g, W * 0.50, H * 0.50, H * 0.32, H * 0.08));
    shape("accent", (g) => { g.arc(W * 0.22, H * 0.26, 26, 0, 6.283); g.arc(W * 0.80, H * 0.74, 32, 0, 6.283); });
    shape("line", (g) => { g.arc(W * 0.50, H * 0.50, H * 0.38, 0, 6.283); });
  } else {
    // 03 WORLD: futuristic paper city skyline + neon sun + soaring rocket + horizon waves
    const hz = H * 0.64;
    shape("accent", (g) => g.arc(W * 0.50, H * 0.34, H * 0.16, 0, 6.283));
    const bld = [[0.10, 0.24], [0.20, 0.36], [0.30, 0.28], [0.64, 0.32], [0.74, 0.42], [0.84, 0.26]];
    shape("frame", (g) => { for (const [bx, bh] of bld) g.rect(W * bx, hz - H * bh, W * 0.085, H * bh); });
    shape("hero", (g) => {
      // Rocket soaring over skyline
      g.save(); g.translate(W * 0.50, H * 0.44); g.rotate(-0.42);
      poly(g, [[0, -68], [26, -12], [26, 46], [-26, 46], [-26, -12]]);
      g.restore();
    });
    shape("line", (g) => {
      g.moveTo(W * 0.05, hz); g.lineTo(W * 0.95, hz);
      g.moveTo(W * 0.10, hz + 34); g.quadraticCurveTo(W * 0.32, hz + 18, W * 0.50, hz + 34); g.quadraticCurveTo(W * 0.68, hz + 50, W * 0.90, hz + 34);
      g.moveTo(W * 0.14, hz + 72); g.quadraticCurveTo(W * 0.36, hz + 56, W * 0.54, hz + 72); g.quadraticCurveTo(W * 0.72, hz + 88, W * 0.88, hz + 72);
    });
  }
}

export function drawPanelShot(idx, look, W = 900, H = 560) {
  const c = canvas(W, H), g = c.getContext("2d");
  if (look === "ink") {
    paperFill(g, W, H, "#eee6d6", { seed: 300 + idx, fibres: 0.9 });
    // faint pencil grid
    g.strokeStyle = "rgba(40,34,48,0.08)"; g.lineWidth = 2;
    for (let x = 60; x < W; x += 60) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 60; y < H; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const fills = { frame: "#e2dac9", bar: "#d3cbb8", hero: "#dcd3c0", accent: "#cfc6b4" };
    const strokeOnly = { line: 1, heroLine: 1, ribbon: 1, ribbon2: 1 };
    panelIllustration((role, build) => {
      g.beginPath(); build(g);
      g.lineJoin = "round"; g.lineCap = "round";
      if (!strokeOnly[role] && fills[role]) { g.fillStyle = fills[role]; g.fill(); }
      g.strokeStyle = "#3a3530"; g.lineWidth = role === "ribbon" || role === "ribbon2" ? 7 : 4.5;
      g.stroke();
    }, idx, W, H);
  } else {
    // Glowing Neon edition!
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#100c2a");
    bg.addColorStop(0.65, "#23124a");
    bg.addColorStop(1, "#0d0a20");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    paperFill(g, W, H, "rgba(0,0,0,0)", { seed: 350 + idx, fibres: 0.5, mottle: 0.04 });
    const palette = [
      { frame: C.cyan, bar: C.violet, accent: C.magenta, line: C.cyan, hero: C.solar, heroLine: C.cyan, ribbon: C.magenta, ribbon2: C.cyan },
      { frame: C.magenta, bar: C.cyan, accent: C.solar, line: C.violet, hero: C.cyan, heroLine: C.solar, ribbon: C.magenta, ribbon2: C.cyan },
      { frame: C.cyan, bar: C.magenta, accent: C.magenta, line: C.cyan, hero: C.solar, heroLine: C.magenta, ribbon: C.solar, ribbon2: C.cyan },
    ][idx];
    panelIllustration((role, build) => {
      const col = palette[role] || C.cyan;
      const lw = role === "ribbon" || role === "ribbon2" ? 9 : role === "hero" ? 7 : 5;
      const fillAlpha = role === "hero" || role === "accent" ? 0.28 : 0.08;
      neonStroke(g, build, col, lw, { blur: 24, fillAlpha });
    }, idx, W, H);
  }
  return c;
}

export function drawPanelFrame(i, w = 1024, h = 880) {
  const c = canvas(w, h), g = c.getContext("2d");
  paperFill(g, w, h, "#f3ecdf", { seed: 400 + i, fibres: 1 });
  // Film sprocket cutouts top & bottom
  g.save(); g.globalCompositeOperation = "destination-out";
  for (let k = 0; k < 10; k++) {
    g.beginPath(); rr(g, 38 + k * 96, 16, 46, 30, 7); g.fill();
    g.beginPath(); rr(g, 38 + k * 96, h - 46, 46, 30, 7); g.fill();
  }
  g.restore();
  label(g, `0${i + 1}`, 64, 114, { font: FONT.type(96), color: K[i], align: "left" });
  label(g, PANEL_TITLES[i], w - 60, 110, { font: FONT.serif(900, 88), color: C.ink, align: "right", spacing: 6 });
  g.strokeStyle = C.ink; g.lineWidth = 6;
  g.strokeRect(58, 174, 908, 565);
  return c;
}

export function drawStyleBadge(i, w = 480, h = 136) {
  const c = canvas(w, h), g = c.getContext("2d");
  cutPath(g, [[6, 6], [w - 6, 6], [w - 6, h - 6], [6, h - 6]], { seed: 430 + i, wobble: 1.2 });
  g.save(); g.clip();
  paperFill(g, w, h, C.obsidian, { seed: 440 + i, fibres: 0.7 });
  g.strokeStyle = K_NEON[i]; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20);
  g.restore();
  label(g, `${PANEL_TITLES[i]} · ${PANEL_CN[i]}`, w / 2, h / 2 + 4, {
    font: FONT.serif(900, 62), color: K_NEON[i], glow: K_NEON[i], glowBlur: 18, glowCore: 0.45, spacing: 4,
  });
  return c;
}

// ------------------------------------------------------------------ Beat 4 die-cut neon props
export function drawNeonProp(i, w = 560, h = 500) {
  const c = canvas(w, h), g = c.getContext("2d");
  const parts = [];
  const P = (color, build, seed, neon = null) => parts.push({ color, build, seed, neon });
  if (i === 0) {
    // Neon Logic Cube / Terminal standee
    P("#1d193a", (g) => rr(g, 110, 90, 340, 270, 26), 501, C.cyan);
    P("#10293d", (g) => rr(g, 146, 128, 268, 176, 16), 502, C.cyan);
    P(C.cyan, (g) => { g.rect(178, 166, 130, 18); g.rect(178, 206, 185, 18); g.rect(178, 246, 98, 18); }, 503);
    P("#2b244a", (g) => rr(g, 185, 360, 190, 62, 12), 504, C.violet);
  } else if (i === 1) {
    // Neon Origami Gem Star
    P("#281548", (g) => poly(g, [[280, 48], [450, 230], [280, 442], [110, 230]]), 511, C.magenta);
    P("#182b52", (g) => poly(g, [[280, 48], [280, 442], [110, 230]]), 512);
    P(C.solar, (g) => geminiStarPath(g, 280, 236, 92, 22), 513, C.solar);
  } else {
    // Neon Paper Rocket
    P("#1c1a3c", (g) => rr(g, 218, 108, 124, 240, 52), 521, C.cyan);
    P(C.magenta, (g) => {
      poly(g, [[218, 145], [280, 26], [342, 145]]);
      poly(g, [[218, 265], [148, 372], [218, 342]]);
      poly(g, [[342, 265], [412, 372], [342, 342]]);
    }, 522, C.magenta);
    P(C.cyan, (g) => g.arc(280, 204, 34, 0, 6.283), 523, C.cyan);
    P(C.solar, (g) => poly(g, [[236, 352], [280, 464], [324, 352]]), 524, C.solar);
  }
  stickerMargin(g, parts.map((p) => p.build), 16, C.sticker);
  for (const p of parts) {
    cutFill(g, p.build, p.color, p.seed, { shadow: false });
    if (p.neon) neonStroke(g, p.build, p.neon, 5, { blur: 16 });
  }
  return c;
}

// ------------------------------------------------------------------ Beat 5: Waveform, Prism Rings & Playhead Spark
export function drawWaveform(w = 1024, h = 320) {
  const c = canvas(w, h), g = c.getContext("2d"), r = stream(710);
  const bars = [];
  for (let k = 0; k < 20; k++) {
    const a = 0.24 + 0.76 * Math.abs(Math.sin(k * 0.85 + 0.4)) * (0.62 + r() * 0.38);
    bars.push([44 + k * 48, a, K_NEON[k % 3]]);
  }
  const all = (g) => { for (const [x, a] of bars) rr(g, x, h / 2 - (a * h) / 2 + 18, 28, a * h - 36, 14); };
  stickerMargin(g, [all], 10, "#241d42");
  for (const [x, a, col] of bars) {
    neonStroke(g, (g) => rr(g, x, h / 2 - (a * h) / 2 + 18, 28, a * h - 36, 14), col, 4, { blur: 18, fillAlpha: 0.85 });
  }
  return c;
}

export function drawSparkFlag(w = 256, h = 256) {
  const c = canvas(w, h), g = c.getContext("2d");
  const b = (g) => geminiStarPath(g, w / 2, h / 2, 102, 24);
  stickerMargin(g, [b], 12, C.sticker);
  cutFill(g, b, C.solar, 720, { shadow: false });
  neonStroke(g, b, C.solar, 6, { blur: 20, fillAlpha: 0.35 });
  return c;
}

// ------------------------------------------------------------------ Beat 6: Hero GEMINI NEON Centerpiece & Confetti
export function drawHeroStar(w = 1024, h = 1024) {
  const c = canvas(w, h), g = c.getContext("2d");
  const outer = (g) => geminiStarPath(g, w / 2, h / 2, 430, 102);
  const mid = (g) => geminiStarPath(g, w / 2, h / 2, 340, 80);
  const inner = (g) => geminiStarPath(g, w / 2, h / 2, 210, 48);

  // White die-cut paper sticker border!
  stickerMargin(g, [outer], 24, C.sticker);

  // Layered folded origami facets inside the star
  const gr = g.createLinearGradient(120, 120, w - 120, h - 120);
  gr.addColorStop(0, C.cyan);
  gr.addColorStop(0.5, C.violet);
  gr.addColorStop(1, C.magenta);
  cutFill(g, outer, "#161133", 901, { shadow: false });
  cutFill(g, mid, gr, 902, { shadow: false });

  // Origami paper-fold crease shading lines
  g.save(); g.beginPath(); outer(g); g.clip();
  g.fillStyle = "rgba(0,0,0,0.18)";
  g.beginPath(); poly(g, [[w / 2, h / 2], [w / 2, 0], [w, h / 2]]); g.fill();
  g.beginPath(); poly(g, [[w / 2, h / 2], [w / 2, h], [0, h / 2]]); g.fill();
  g.restore();

  neonStroke(g, outer, C.cyan, 12, { blur: 36 });
  neonStroke(g, mid, C.magenta, 9, { blur: 28 });
  neonStroke(g, inner, C.solar, 8, { blur: 26, fillAlpha: 0.72 });
  g.beginPath(); geminiStarPath(g, w / 2, h / 2, 118, 26);
  g.fillStyle = "#ffffff"; g.fill();
  return c;
}

export function drawHeroBanner(w = 1500, h = 380) {
  const c = canvas(w, h), g = c.getContext("2d");
  const body = (g) => poly(g, [[46, 36], [w - 46, 36], [w - 18, h / 2], [w - 46, h - 36], [46, h - 36], [18, h / 2]]);
  stickerMargin(g, [body], 16, C.sticker);
  cutFill(g, body, "#130f2b", 920, { shadow: false });
  neonStroke(g, (g) => poly(g, [[66, 56], [w - 66, 56], [w - 42, h / 2], [w - 66, h - 56], [66, h - 56], [42, h / 2]]), C.cyan, 6, { blur: 20 });

  // Glowing GEMINI NEON wordmark
  label(g, "GEMINI", w * 0.30, h / 2 - 14, {
    font: FONT.serif(900, 152), color: "#ffffff", glow: C.cyan, glowBlur: 32, spacing: 14,
  });
  label(g, "NEON", w * 0.74, h / 2 - 14, {
    font: FONT.serif(900, 152), color: C.magenta, glow: C.magenta, glowBlur: 34, glowCore: 0.55, spacing: 14,
  });
  label(g, "FOLD THE LIGHT  ·  折叠之光", w / 2, h - 86, {
    font: FONT.type(34), color: C.solar, glow: C.solar, glowBlur: 14, spacing: 8,
  });
  return c;
}

export function drawConfettiStar(k, w = 160, h = 160) {
  const c = canvas(w, h), g = c.getContext("2d");
  const col = K_NEON[k % 3];
  const b = (g) => geminiStarPath(g, w / 2, h / 2, 62, 16);
  stickerMargin(g, [b], 8, C.sticker);
  cutFill(g, b, col, 950 + k, { shadow: false });
  neonStroke(g, b, col, 4, { blur: 14, fillAlpha: 0.3 });
  return c;
}
