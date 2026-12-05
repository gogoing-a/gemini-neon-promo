// timeline.js — single source of timing truth shared by the 3D scene (browser) and audio synth (Node).
// Format: 1080x1080 square stop-motion pop-up book promo for GEMINI NEON (14.5 s).

export const DURATION = 14.5;

export const CUES = [
  { n: 1, start: 0.15, end: 2.05, text: "一页纸，装不下想象" },
  { n: 2, start: 2.30, end: 4.05, text: "打开 GEMINI NEON" },
  { n: 3, start: 4.30, end: 6.55, text: "每一层思考，都立体生长" },
  { n: 4, start: 6.85, end: 9.40, text: "从平面草图，翻折成霓虹世界" },
  { n: 5, start: 9.65, end: 11.65, text: "全模态灵感，瞬息同频" },
  { n: 6, start: 11.95, end: 14.50, text: "GEMINI NEON · 让想象立起来" },
];

// Picture & sound events (seconds).
export const T = {
  // Beat 1 · Closed hardcover + prompt slip + Gemini star ignites
  cardSlide: 0.25,
  cardAbove: 0.68,
  cardIn: 1.05,
  tremble: [1.15, 1.95],
  starIgnite: 1.32,

  // Beat 2 · Book opens + 3 neon pull-tabs fan out + midnight horizon scroll unrolls
  bookOpen: 2.20,
  tabsOut: 2.58,
  tabStep: 0.09,
  fan: 2.86,
  tagsUp: 3.00,
  tagStep: 0.10,
  scroll: [2.90, 3.85],
  beam: 3.68,

  // Beat 3 · Pull-tab 1 (Cyan · REASON): layered neon paper waves, arches & origami prism
  pull: [4.25, 6.85, 9.65],
  waves: 4.46,
  arches: 4.68,
  prismRise: 4.92,
  prismUnfold: [5.08, 5.95],

  // Beat 4 · Pull-tab 2 (Magenta · CREATE): 3-panel accordion + 18-slat ink→neon wave + props
  accRise: 7.00,
  accOpen: [7.12, 7.68],
  slats: 7.82,
  slatStep: 0.36,
  slatLag: 0.036,
  slatDur: 0.20,
  propsIn: 8.12,
  propStep: 0.34,

  // Beat 5 · Pull-tab 3 (Solar Gold · SPEED): waveform, prism rings, playhead rhythm & neon theater shift
  wave: 9.80,
  rings: 9.94,
  play: 10.10,
  dwell: [0.36, 0.36, 0.42],
  checks: [5.95, 9.10, 11.20],
  neonShift: [10.35, 11.80],

  // Beat 6 · Hero Finale: 3D glowing GEMINI NEON centerpiece + floating paper stars + spotlight
  heroStar: 11.98,
  heroBanner: 12.22,
  confetti: 12.06,
  confettiCount: 24,
  spot: [12.15, 13.15],
};

// Camera keys tuned for 1080x1080 square framing (fov = 31°).
// Held between keys, sine-eased across transitions.
export const SHOTS = [
  // Beat 1: clean framed macro angle showing entire obsidian-indigo hardcover & glowing star on walnut desk
  { t: 0.00, tgt: [0.0, 0.20, 1.38], dist: 10.9, elev: 36, azim: -8 },
  { t: 1.85, tgt: [0.0, 0.20, 1.38], dist: 10.2, elev: 33, azim: -3 },
  // Beat 2: swing down and pull back as the book bursts open & tabs fan out
  { t: 2.65, tgt: [0.0, 0.85, 1.48], dist: 12.1, elev: 25, azim: 5 },
  { t: 4.10, tgt: [0.0, 0.85, 1.48], dist: 11.9, elev: 24, azim: 3 },
  // Beat 3: subtle orbit left-in as cyan origami prism & arches unfold (all 3 tabs cleanly in frame)
  { t: 4.75, tgt: [-0.08, 0.94, 1.42], dist: 11.5, elev: 22.5, azim: -5 },
  { t: 6.55, tgt: [-0.06, 0.94, 1.42], dist: 11.3, elev: 22.0, azim: -3 },
  // Beat 4: macro push into the 3-panel accordion for the louver ink→neon flip!
  { t: 7.35, tgt: [0.0, 0.84, 1.58], dist: 9.7, elev: 20.0, azim: 3 },
  { t: 9.40, tgt: [0.0, 0.84, 1.58], dist: 9.8, elev: 20.5, azim: -2 },
  // Beat 5: widen slightly for the playhead rhythm & neon lights surging
  { t: 10.15, tgt: [0.0, 0.92, 1.55], dist: 11.3, elev: 22.0, azim: 2 },
  { t: 11.75, tgt: [0.0, 0.96, 1.50], dist: 11.5, elev: 22.0, azim: 0 },
  // Beat 6: heroic low-angle symmetrical 1:1 lockup with full gallery breathing room
  { t: 12.90, tgt: [0.0, 1.24, 1.40], dist: 11.9, elev: 19.0, azim: 0 },
  { t: 14.50, tgt: [0.0, 1.26, 1.40], dist: 11.7, elev: 18.5, azim: 0 },
];
