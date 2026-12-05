#!/usr/bin/env node
// sound.mjs — deterministic paper foley + luminous music-box/neon-chime score synced to src/timeline.js.
// Pure Node, zero dependencies. Writes assets/audio/{foley,music,mix}.wav (14.5s, 48 kHz stereo).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { T, DURATION } from "../src/timeline.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SR = 48000, N = Math.ceil(DURATION * SR), TAU = Math.PI * 2;

// ---------------------------------------------------------------- deterministic PRNG & DSP
let seed = 0x5a7f9c3;
const rand = () => {
  seed ^= seed << 13; seed >>>= 0;
  seed ^= seed >>> 17;
  seed ^= seed << 5; seed >>>= 0;
  return seed / 4294967296;
};
const nz = () => rand() * 2 - 1;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, u) => a + (b - a) * u;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

class BQ {
  constructor(type = "bp", f = 1000, q = 1) { this.z1 = this.z2 = 0; this.set(type, f, q); }
  set(type, f, q) {
    f = clamp(f, 20, SR * 0.45); q = Math.max(0.1, q);
    const w = (TAU * f) / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q);
    let b0, b1, b2;
    if (type === "lp") { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
    else if (type === "hp") { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; }
    else { b0 = al; b1 = 0; b2 = -al; }
    const a0 = 1 + al;
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = (-2 * c) / a0; this.a2 = (1 - al) / a0;
  }
  p(x) {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
}

const stem = () => ({ L: new Float32Array(N), R: new Float32Array(N) });
const foley = stem(), music = stem();
const panLR = (p) => { const a = ((clamp(p, -1, 1) + 1) * Math.PI) / 4; return [Math.cos(a), Math.sin(a)]; };
function place(st, t0, buf, pan = 0, gain = 1) {
  const [gl, gr] = panLR(pan), s0 = Math.round(t0 * SR);
  for (let i = 0; i < buf.length; i++) {
    const k = s0 + i;
    if (k < 0 || k >= N) continue;
    st.L[k] += buf[i] * gl * gain;
    st.R[k] += buf[i] * gr * gain;
  }
}

// ---------------------------------------------------------------- paper & craft foley generators
function paper({ dur = 0.28, f0 = 1800, f1 = 3200, q = 1.2, attack = 0.02, decay = 0.6, grit = 0.5, amp = 0.5 }) {
  const n = Math.max(1, Math.floor(dur * SR)), out = new Float32Array(n), bq = new BQ("bp", f0, q);
  let g = 1;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    if ((i & 31) === 0) { bq.set("bp", f0 * Math.pow(f1 / f0, u), q); g = 1 - grit + grit * rand() * 1.6; }
    const env = Math.min(1, i / (attack * SR + 1)) * Math.pow(1 - u, decay * 3);
    out[i] = bq.p(nz()) * env * g * amp * 3.2;
  }
  return out;
}
function thump({ dur = 0.3, f0 = 110, f1 = 48, amp = 0.5, drive = 1.7, noise = 0.22 }) {
  const n = Math.floor(dur * SR), out = new Float32Array(n), lp = new BQ("lp", 900, 0.7);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    ph += (TAU * f0 * Math.pow(f1 / f0, Math.min(1, u * 2.5))) / SR;
    const body = Math.tanh(Math.sin(ph) * drive) * Math.exp(-u * 6) * (1 - Math.exp(-i / 50));
    out[i] = (body + lp.p(nz()) * noise * Math.exp(-i / (0.012 * SR))) * amp;
  }
  return out;
}
function knock({ f = 260, amp = 0.45, decay = 0.06 }) {
  const n = Math.floor(0.22 * SR), out = new Float32Array(n);
  for (const [r, a] of [[1, 1], [2.3, 0.5], [3.9, 0.25]]) {
    let ph = rand() * TAU; const w = (TAU * f * r) / SR;
    for (let i = 0; i < n; i++) { ph += w; out[i] += Math.sin(ph) * a * Math.exp(-i / ((decay * SR) / r)); }
  }
  for (let i = 0; i < 180; i++) out[i] += nz() * 0.55 * Math.exp(-i / 36);
  for (let i = 0; i < n; i++) out[i] *= amp;
  return out;
}
function click({ f = 2600, amp = 0.28, decay = 0.011 }) {
  const n = Math.floor(0.06 * SR), out = new Float32Array(n), bq = new BQ("bp", f, 4);
  for (let i = 0; i < n; i++) out[i] = (bq.p(nz()) * 3 + Math.sin((TAU * f * 0.5 * i) / SR) * 0.3) * Math.exp(-i / (decay * SR)) * amp;
  return out;
}
function pop({ amp = 0.45, pitch = 1 }) {
  const a = paper({ dur: 0.085, f0: 950 * pitch, f1: 4200 * pitch, q: 1.4, attack: 0.004, decay: 0.3, grit: 0.3, amp: amp * 0.82 });
  const b = knock({ f: 340 * pitch, amp: amp * 0.52, decay: 0.028 });
  const out = new Float32Array(Math.max(a.length, b.length + 2200));
  a.forEach((v, i) => (out[i] += v));
  b.forEach((v, i) => (out[i + 2200] += v));
  return out;
}
function crackle({ dur = 0.8, density = 50, amp = 0.16 }) {
  const n = Math.floor(dur * SR), out = new Float32Array(n), hp = new BQ("hp", 1800, 0.7);
  for (let i = 0; i < n; i++) { const hit = rand() < density / SR ? (0.3 + rand()) : 0; out[i] = hp.p(hit * (rand() < 0.5 ? -1 : 1)) * amp; }
  return out;
}
function neonHum({ dur = 0.75, f0 = 220, f1 = 587.33, amp = 0.24 }) {
  const n = Math.floor(dur * SR), out = new Float32Array(n);
  let p1 = 0, p2 = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    const f = lerp(f0, f1, Math.pow(u, 0.65));
    p1 += (TAU * f) / SR; p2 += (TAU * f * 2.004) / SR;
    const env = Math.sin(Math.PI * Math.pow(u, 0.7)) * Math.min(1, i / 400);
    out[i] = (Math.sin(p1) * 0.65 + Math.sin(p2) * 0.35 + Math.sin(p1 * 3) * 0.12) * env * amp;
  }
  return out;
}
function riser({ dur = 1.1, amp = 0.24 }) {
  const n = Math.floor(dur * SR), out = new Float32Array(n), bq = new BQ("bp", 350, 1.3);
  for (let i = 0; i < n; i++) {
    const u = i / n;
    if ((i & 31) === 0) bq.set("bp", lerp(350, 4400, u * u), 1.4);
    out[i] = bq.p(nz()) * Math.pow(u, 1.65) * amp * 3.0;
  }
  return out;
}

// ---------------------------------------------------------------- music-box + neon glass synth
function tine(midi, { amp = 0.2, decay = 1.45, bright = 1, shimmer = 0.35, detune = 0 } = {}) {
  const f = hz(midi) * Math.pow(2, detune / 1200);
  const dur = Math.min(3.8, decay * 2.5), n = Math.floor(dur * SR), out = new Float32Array(n);
  const parts = [
    [1, 1.0, decay],
    [2.0, 0.28 * bright, decay * 0.55],
    [3.0, 0.10 * bright, decay * 0.32],
    [4.01, 0.08 * shimmer, decay * 0.42],
    [5.9, 0.06 * bright, decay * 0.12],
  ];
  for (const [r, a, d] of parts) {
    const fr = f * r; if (fr > 16500) continue;
    const w = (TAU * fr) / SR; let ph = rand() * TAU;
    for (let i = 0; i < n; i++) { ph += w; out[i] += Math.sin(ph) * a * Math.exp(-i / (d * SR)); }
  }
  for (let i = 0; i < 80; i++) out[i] += nz() * 0.15 * Math.exp(-i / 14);
  for (let i = 0; i < n; i++) out[i] *= amp * Math.min(1, i / 36);
  return out;
}
function warmPad(midi, { dur = 2.6, amp = 0.09 } = {}) {
  const f = hz(midi), n = Math.floor(dur * SR), out = new Float32Array(n);
  let p1 = 0, p2 = 0, p3 = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    p1 += (TAU * f) / SR; p2 += (TAU * f * 1.003) / SR; p3 += (TAU * f * 0.5) / SR;
    const env = Math.sin(Math.PI * Math.min(1, u / 0.35) * 0.5) * Math.pow(1 - u, 1.25);
    out[i] = (Math.sin(p1) * 0.5 + Math.sin(p2) * 0.35 + Math.sin(p3) * 0.4) * env * amp;
  }
  return out;
}

const F = (t, buf, pan = 0, gain = 1) => place(foley, t, buf, pan, gain);
const note = (t, midi, o = {}) => place(music, t, tine(midi, o), clamp((midi - 74) / 28, -0.55, 0.55), 1);

// ================================================================= FOLEY SCORE
// Beat 1 · Prompt slip slides in + cover trembles + Gemini star ignites
F(T.cardSlide, paper({ dur: 0.38, f0: 1400, f1: 2700, amp: 0.28, decay: 0.7 }), 0.35);
F(T.cardAbove, paper({ dur: 0.34, f0: 2500, f1: 1000, q: 1.5, amp: 0.38, decay: 0.45 }), 0.05);
F(T.cardIn - 0.02, click({ f: 1850, amp: 0.32 }), 0);
F(T.tremble[0], crackle({ dur: 0.75, density: 75, amp: 0.14 }), 0);
F(T.starIgnite, neonHum({ dur: 0.85, f0: 293.66, f1: 587.33, amp: 0.24 }), 0);

// Beat 2 · Book bursts open + 3 pull-tabs fan out + backdrop scroll unrolls
F(T.bookOpen, paper({ dur: 0.50, f0: 360, f1: 1200, q: 0.75, amp: 0.36, grit: 0.35 }), 0);
F(T.bookOpen + 0.50, thump({ dur: 0.28, f0: 105, f1: 52, amp: 0.42 }), 0);
for (let i = 0; i < 3; i++) {
  const pan = (i - 1) * 0.38;
  F(T.tabsOut + i * T.tabStep, paper({ dur: 0.22, f0: 1600, f1: 2900, q: 2.0, amp: 0.20, grit: 0.9 }), pan);
  F(T.tagsUp + i * T.tagStep + 0.08, pop({ amp: 0.28, pitch: 0.92 + i * 0.12 }), pan);
}
F(T.fan, paper({ dur: 0.32, f0: 1400, f1: 3500, q: 1.5, amp: 0.22, grit: 0.95 }), 0);
F(T.scroll[0], paper({ dur: T.scroll[1] - T.scroll[0], f0: 900, f1: 1700, q: 0.9, amp: 0.22, grit: 0.65, decay: 0.2 }), 0);
F(T.scroll[0], crackle({ dur: T.scroll[1] - T.scroll[0], density: 55, amp: 0.10 }), 0);

// Beat 3 · Pull-tab 1 (REASON): waves, arches & origami prism unfold
F(T.pull[0], paper({ dur: 0.22, f0: 1500, f1: 2700, q: 2.2, amp: 0.36, grit: 1.0 }), -0.38);
F(T.pull[0] + 0.20, click({ f: 2300, amp: 0.26 }), -0.38);
F(T.waves + 0.08, pop({ amp: 0.32, pitch: 0.86 }), -0.15);
F(T.arches + 0.08, pop({ amp: 0.30, pitch: 0.98 }), 0.15);
F(T.prismRise + 0.08, pop({ amp: 0.34, pitch: 1.15 }), 0);
F(T.prismUnfold[0], paper({ dur: 0.45, f0: 1300, f1: 3100, q: 1.6, amp: 0.24, grit: 0.7 }), 0);
F(T.checks[0], knock({ f: 740, amp: 0.20, decay: 0.025 }), -0.38);

// Beat 4 · Pull-tab 2 (CREATE): 3-panel accordion + 18 cascading louver slat flips + props
F(T.pull[1], paper({ dur: 0.22, f0: 1600, f1: 2900, q: 2.2, amp: 0.36, grit: 1.0 }), 0);
F(T.pull[1] + 0.20, click({ f: 2450, amp: 0.26 }), 0);
F(T.accRise + 0.06, pop({ amp: 0.34, pitch: 0.90 }), -0.2);
[0, 1, 2].forEach((k) => F(T.accOpen[0] + 0.08 + k * 0.16, paper({ dur: 0.14, f0: 1100 + k * 280, f1: 2200 + k * 360, q: 1.4, amp: 0.28, decay: 0.32 }), (k - 1) * 0.35));
for (let i = 0; i < 3; i++) {
  const pan = (i - 1) * 0.42;
  for (let k = 0; k < 6; k++) {
    F(T.slats + i * T.slatStep + k * T.slatLag + 0.08, click({ f: 2550 + k * 140 + i * 180, amp: 0.16, decay: 0.008 }), pan);
  }
  F(T.slats + i * T.slatStep + 0.28, pop({ amp: 0.22, pitch: 1.25 + i * 0.08 }), pan);
  F(T.propsIn + i * T.propStep + 0.08, pop({ amp: 0.28, pitch: 1.05 + i * 0.08 }), pan);
}
F(T.checks[1], knock({ f: 820, amp: 0.20, decay: 0.025 }), 0);

// Beat 5 · Pull-tab 3 (SPEED): waveform, rings, rhythmic playhead hits & riser
F(T.pull[2], paper({ dur: 0.22, f0: 1700, f1: 3100, q: 2.2, amp: 0.36, grit: 1.0 }), 0.38);
F(T.pull[2] + 0.20, click({ f: 2600, amp: 0.26 }), 0.38);
F(T.wave + 0.06, pop({ amp: 0.26, pitch: 1.15 }), -0.45);
F(T.rings + 0.06, pop({ amp: 0.26, pitch: 1.32 }), 0);
let ht = T.play;
T.dwell.forEach((d, k) => {
  F(ht, knock({ f: 640 + k * 90, amp: 0.28, decay: 0.035 }), (k - 1) * 0.42);
  ht += d;
});
F(T.checks[2], knock({ f: 920, amp: 0.22, decay: 0.025 }), 0.38);
F(T.neonShift[0] + 0.45, riser({ dur: 1.15, amp: 0.24 }), 0);

// Beat 6 · Hero Finale burst + confetti shimmer
F(T.heroStar, thump({ dur: 0.48, f0: 92, f1: 42, amp: 0.56 }), 0);
F(T.heroStar, paper({ dur: 0.62, f0: 500, f1: 2800, q: 0.65, amp: 0.36, grit: 0.45, decay: 0.3 }), 0);
F(T.heroBanner + 0.04, pop({ amp: 0.32, pitch: 1.1 }), 0);
for (let i = 0; i < 9; i++) {
  F(T.confetti + 0.04 + i * 0.045, click({ f: 3200 + i * 180, amp: 0.11, decay: 0.012 }), ((i % 5) - 2) * 0.28);
}

// ================================================================= MUSIC-BOX & NEON SCORE (D Major / Lydian)
// Beat 1 · Mysterious single neon chime when the star ignites
note(T.starIgnite, 62, { amp: 0.18, decay: 2.0, bright: 0.8 });
note(T.starIgnite + 0.14, 69, { amp: 0.16, decay: 2.0, bright: 1.0 });
note(T.starIgnite + 0.28, 74, { amp: 0.17, decay: 2.2, bright: 1.2 });
place(music, T.starIgnite, warmPad(50, { dur: 1.8, amp: 0.08 }), 0, 1);

// Beat 2 · Book opens → luminous ascending run + three tab chimes
[62, 66, 69, 73, 74, 78, 81].forEach((m, i) => note(T.bookOpen + 0.06 + i * 0.065, m, { amp: 0.12, decay: 1.2, bright: 1.1 }));
[69, 74, 78].forEach((m, i) => note(T.tagsUp + i * T.tagStep + 0.08, m, { amp: 0.14, decay: 1.4 }));

// Beats 3–5 · Kinetic layered ostinato (gains a harmonic voice with each pull-tab!)
const STEP = 0.24;
const PROG = [
  { from: 0, arp: [62, 66, 69, 73], bass: 50, top: [78, 81] }, // Dmaj7
  { from: T.pull[1], arp: [59, 62, 66, 69], bass: 47, top: [74, 78] }, // Bm7
  { from: T.pull[1] + 1.44, arp: [55, 59, 62, 66], bass: 43, top: [74, 78] }, // Gmaj7
  { from: T.pull[2], arp: [57, 61, 64, 69], bass: 45, top: [76, 81] }, // A6 / Asus
];
const chordAt = (t) => { let c = PROG[0]; for (const p of PROG) if (t >= p.from) c = p; return c; };
let idx = 0;
for (let t = T.pull[0] + 0.04; t < T.heroStar - 0.12; t += STEP, idx++) {
  const c = chordAt(t);
  note(t, c.arp[idx % 4], { amp: 0.115, decay: 1.0, bright: 1.05 });
  if (idx % 4 === 0) note(t, c.bass, { amp: 0.14, decay: 1.65, bright: 0.45 });
  if (t >= T.pull[1] && idx % 2 === 1) note(t, c.top[(idx >> 1) % 2], { amp: 0.085, decay: 0.95, bright: 1.25 });
  if (t >= T.pull[2] && idx % 4 === 2) note(t, c.arp[3] + 12, { amp: 0.075, decay: 0.85, bright: 1.35 });
}
// Beat 4 louver shimmer accents
[0, 1, 2].forEach((i) => note(T.slats + i * T.slatStep + 0.16, [81, 83, 86][i], { amp: 0.11, decay: 1.1, bright: 1.3 }));
// Beat 5 playhead melodic hits
let phT = T.play;
[81, 85, 86].forEach((m, k) => { note(phT, m, { amp: 0.14, decay: 1.0, bright: 1.4 }); phT += T.dwell[k]; });

// Beat 6 · Grand GEMINI NEON Hero Chord + Sparkle Cascade + Warm Pad Resolve
place(music, T.heroStar, warmPad(50, { dur: 2.5, amp: 0.14 }), 0, 1);
place(music, T.heroStar, warmPad(62, { dur: 2.4, amp: 0.10 }), 0, 1);
[38, 50, 57, 62, 66, 69, 73, 78].forEach((m, i) =>
  note(T.heroStar + i * 0.022, m, { amp: m < 55 ? 0.17 : 0.14, decay: 2.7, bright: m < 55 ? 0.5 : 1.15 })
);
[74, 76, 78, 81, 83, 86, 88, 90, 93].forEach((m, i) =>
  note(T.heroStar + 0.14 + i * 0.055, m, { amp: 0.075, decay: 1.0, bright: 1.35 })
);
// Final signature 3-note sign-off motif
note(13.22, 81, { amp: 0.13, decay: 1.3, bright: 1.1 });
note(13.48, 85, { amp: 0.12, decay: 1.3, bright: 1.1 });
note(13.74, 86, { amp: 0.16, decay: 2.2, bright: 1.2 });
note(13.74, 62, { amp: 0.11, decay: 2.2, bright: 0.7 });

// ================================================================= room reverb & mastering
function reverb(st, { wet = 0.25, size = 1, damp = 0.35, fb = 0.83 }) {
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((l) => Math.round(l * size));
  const aps = [556, 441, 341, 225].map((l) => Math.round(l * size));
  for (const [ch, off] of [["L", 0], ["R", 23]]) {
    const x = st[ch], y = new Float32Array(N);
    const cb = combs.map((l) => ({ b: new Float32Array(l + off), i: 0, f: 0 }));
    const ap = aps.map((l) => ({ b: new Float32Array(l + off), i: 0 }));
    for (let n = 0; n < N; n++) {
      let acc = 0;
      for (const c of cb) {
        const o = c.b[c.i];
        c.f = o * (1 - damp) + c.f * damp;
        c.b[c.i] = x[n] * 0.015 + c.f * fb;
        c.i = (c.i + 1) % c.b.length;
        acc += o;
      }
      for (const a of ap) {
        const bo = a.b[a.i];
        const o = -acc + bo;
        a.b[a.i] = acc + bo * 0.5;
        a.i = (a.i + 1) % a.b.length;
        acc = o;
      }
      y[n] = acc;
    }
    for (let n = 0; n < N; n++) x[n] += y[n] * wet * 7.5;
  }
}

reverb(music, { wet: 0.34, size: 1.12, damp: 0.28, fb: 0.84 });
reverb(foley, { wet: 0.09, size: 0.58, damp: 0.45, fb: 0.70 });

const peakOf = (st) => { let m = 0; for (let i = 0; i < N; i++) m = Math.max(m, Math.abs(st.L[i]), Math.abs(st.R[i])); return m; };
const rmsOf = (st) => { let s = 0; for (let i = 0; i < N; i++) s += st.L[i] * st.L[i] + st.R[i] * st.R[i]; return Math.sqrt(s / (2 * N)); };
const scale = (st, g) => { for (let i = 0; i < N; i++) { st.L[i] *= g; st.R[i] *= g; } };
const db = (d) => Math.pow(10, d / 20), todb = (v) => (20 * Math.log10(Math.max(1e-9, v))).toFixed(1);

scale(foley, db(-4.5) / Math.max(1e-6, peakOf(foley)));
scale(music, db(-18.5) / Math.max(1e-6, rmsOf(music)));

// Smooth 0.55 s fade-out at end
const fadeLen = 0.55;
for (const st of [foley, music]) {
  for (let i = Math.round((DURATION - fadeLen) * SR); i < N; i++) {
    const g = 0.5 + 0.5 * Math.cos((Math.PI * (i / SR - (DURATION - fadeLen))) / fadeLen);
    st.L[i] *= g; st.R[i] *= g;
  }
}

const mix = stem();
for (let i = 0; i < N; i++) { mix.L[i] = foley.L[i] + music.L[i]; mix.R[i] = foley.R[i] + music.R[i]; }
const mp = peakOf(mix);
if (mp > db(-1.2)) scale(mix, db(-1.2) / mp);

function writeWav(file, st) {
  const bytes = 44 + N * 4, b = Buffer.alloc(bytes);
  b.write("RIFF", 0); b.writeUInt32LE(bytes - 8, 4); b.write("WAVE", 8); b.write("fmt ", 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24);
  b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(N * 4, 40);
  let o = 44;
  for (let i = 0; i < N; i++) {
    const d1 = (rand() - rand()) / 32768, d2 = (rand() - rand()) / 32768;
    b.writeInt16LE(Math.round(clamp(st.L[i] + d1, -1, 1) * 32767), o);
    b.writeInt16LE(Math.round(clamp(st.R[i] + d2, -1, 1) * 32767), o + 2);
    o += 4;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, b);
}

const out = path.join(ROOT, "assets", "audio");
writeWav(path.join(out, "foley.wav"), foley);
writeWav(path.join(out, "music.wav"), music);
writeWav(path.join(out, "mix.wav"), mix);
console.log(`Audio rendered: foley peak ${todb(peakOf(foley))} dBFS · music rms ${todb(rmsOf(music))} dBFS · mix peak ${todb(peakOf(mix))} dBFS (${DURATION}s)`);
