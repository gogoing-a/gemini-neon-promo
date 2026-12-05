// scene.js — 1080x1080 stop-motion pop-up book stage for GEMINI NEON.
// Builds every cut-paper & glowing neon prop once, then poses the entire world deterministically
// as a pure function of held-frame time (12 fps handmade cadence).
import * as THREE from "three";
import { makeClock, createPost, srnd, rnd } from "./handmade.js";
import { toTexture, FONT, setMaxAniso } from "./paper.js";
import * as A from "./art.js";
import { T, SHOTS } from "./timeline.js";

const W = 1080, H = 1080, HP = Math.PI / 2, DEG = Math.PI / 180;

// ---------------------------------------------------------------- renderer + handmade params
const cnv = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({
  canvas: cnv,
  antialias: false,
  preserveDrawingBuffer: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
setMaxAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));

const VARS = { fps: 12, jitter: 1.0, boil: 1.0, matter: 1.0, flicker: 1.0 };
const frameAt = makeClock(VARS.fps);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0c0916);
scene.fog = new THREE.Fog(0x0c0916, 18, 42);
const camera = new THREE.PerspectiveCamera(31, W / H, 0.5, 90);
const post = createPost(renderer, W, H);

// ---------------------------------------------------------------- math & easing
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, u) => a + (b - a) * u;
const E = {
  lin: (u) => u,
  out: (u) => 1 - Math.pow(1 - u, 3),
  in: (u) => u * u * u,
  inOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  sine: (u) => -(Math.cos(Math.PI * u) - 1) / 2,
  back: (u) => 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2),
};

function tr(keys) {
  const isArr = Array.isArray(keys[0][1]);
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t < keys[i][0]) {
        const [t0, v0] = keys[i - 1], [t1, v1, e] = keys[i];
        const u = t1 > t0 ? (e || E.inOut)((t - t0) / (t1 - t0)) : 1;
        return isArr ? v0.map((a, k) => a + (v1[k] - a) * u) : v0 + (v1 - v0) * u;
      }
    }
    return keys[keys.length - 1][1];
  };
}
const within = (t, a, b) => t >= a && t < b;

// ---------------------------------------------------------------- materials & mesh helpers
const tex = (c, o) => toTexture(c, o);
function paperMat(map, { alpha = false, side = THREE.DoubleSide, rough = 0.9, color = 0xffffff, emissiveMap = null, emissive = 0x000000, emissiveIntensity = 0 } = {}) {
  return new THREE.MeshStandardMaterial({
    map,
    color,
    roughness: rough,
    metalness: 0,
    side,
    alphaTest: alpha ? 0.48 : 0,
    emissiveMap: emissiveMap || (emissiveIntensity > 0 ? map : null),
    emissive: new THREE.Color(emissive),
    emissiveIntensity,
  });
}
function geoPlane(w, h, anchor = "center") {
  const g = new THREE.PlaneGeometry(w, h);
  if (anchor === "bottom") g.translate(0, h / 2, 0);
  else if (anchor === "top") g.translate(0, -h / 2, 0);
  else if (anchor === "leftBottom") g.translate(w / 2, h / 2, 0);
  else if (anchor === "left") g.translate(w / 2, 0, 0);
  return g;
}
const flatGeo = (w, h) => new THREE.PlaneGeometry(w, h).rotateX(-HP);
function mk(geo, mat, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}
const group = (parent) => { const g = new THREE.Group(); (parent || scene).add(g); return g; };

// stop-motion jitter (SPACE)
function jit(o, id, fr, amt, rotAmt) {
  const j = VARS.jitter;
  if (j <= 0 || amt <= 0) return;
  o.position.x += srnd(id, fr, 1) * amt * j;
  o.position.z += srnd(id, fr, 2) * amt * j;
  o.position.y += srnd(id, fr, 3) * amt * 0.3 * j;
  const ra = (rotAmt == null ? amt * 0.85 : rotAmt) * j;
  o.rotation.y += srnd(id, fr, 4) * ra;
  o.rotation.z += srnd(id, fr, 5) * ra * 0.55;
}

// ---------------------------------------------------------------- set dimensions (tuned for 1:1 square)
const BW = 5.4, BD = 2.95, FLOOR_Y = 0.062, PIV_Y = 0.088;
const L = 1.56, PH = L * 880 / 1024;
const PIC_W = L * 908 / 1024, PIC_H = PH * 565 / 880;
const PIC_X = L * (58 + 454) / 1024, PIC_Y = PH - PH * (174 + 282.5) / 880;
const ACC_X0 = -2.26, ACC_Z0 = 1.48, ALPHA_OPEN = 11 * DEG, ALPHA_SHUT = 88 * DEG;
const TAB_X = [-1.72, 0.0, 1.72], TAB_LEN = 0.96, FAN = 0.19, TAB_Z = 2.38, PULL = 0.28, TAG_TILT = -0.42;

function chain(alpha) {
  const pts = [[ACC_X0, 0]], yaws = [];
  for (let i = 0; i < 3; i++) {
    const s = i % 2 === 0 ? 1 : -1;
    const [x, z] = pts[i];
    pts.push([x + L * Math.cos(alpha), z + s * L * Math.sin(alpha)]);
    yaws.push(-s * alpha);
  }
  return { pts, yaws };
}
const OPEN_CHAIN = chain(ALPHA_OPEN);
const PANEL_CX = [0, 1, 2].map((i) => (OPEN_CHAIN.pts[i][0] + OPEN_CHAIN.pts[i + 1][0]) / 2);

const O = {};

async function build() {
  await Promise.all([
    document.fonts.load(FONT.serif(900, 64)),
    document.fonts.load(FONT.type(64)),
  ]).catch(() => null);

  // ----- studio warm desk lights + internal neon point lights
  const key = new THREE.SpotLight(0xffe1bb, 3.15, 0, 0.65, 0.85, 0);
  key.position.set(-6.5, 11.8, 9.8);
  key.target.position.set(0, 0.2, 1.4);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.camera.near = 4;
  key.shadow.camera.far = 36;
  key.shadow.bias = -0.00018;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 3;
  scene.add(key, key.target);

  const rim = new THREE.DirectionalLight(0xc2d4ff, 0.58);
  rim.position.set(5.5, 7.2, -8.5);
  const bounce = new THREE.DirectionalLight(0xffcba0, 0.42);
  bounce.position.set(8, 3.8, 6.5);
  const fill = new THREE.HemisphereLight(0xf6e6ff, 0x221728, 0.58);
  scene.add(rim, bounce, fill);

  // Internal neon practicals (light up as tabs pull & bloom in the finale!)
  const nCyan = new THREE.PointLight(0x3ef3ff, 0, 12, 1.4);
  nCyan.position.set(-1.9, 1.35, 1.65);
  const nMag = new THREE.PointLight(0xff3ec9, 0, 12, 1.4);
  nMag.position.set(1.9, 1.35, 1.65);
  const nGold = new THREE.PointLight(0xffe14d, 0, 11, 1.4);
  nGold.position.set(0, 2.15, 1.25);
  scene.add(nCyan, nMag, nGold);

  O.key = key; O.keyBase = key.intensity;
  O.fill = fill; O.fillBase = fill.intensity;
  O.nCyan = nCyan; O.nMag = nMag; O.nGold = nGold;

  // ----- walnut craft table
  const tableTex = tex(A.drawTable(2048), { repeat: [6, 6] });
  const table = mk(
    new THREE.PlaneGeometry(48, 48).rotateX(-HP),
    new THREE.MeshStandardMaterial({ map: tableTex, roughness: 0.76, metalness: 0.02 }),
    { cast: false }
  );
  scene.add(table);

  // ----- hardcover pop-up book
  const clothTex = tex(A.drawCover(1024, 560, false), { repeat: [2.5, 2] });
  const clothMat = new THREE.MeshStandardMaterial({ map: clothTex, roughness: 0.84, metalness: 0.04 });
  const floorTex = tex(A.drawFloorPage());
  const book = group();
  O.book = book;

  const bottomBoard = mk(new THREE.BoxGeometry(BW + 0.22, 0.052, BD + 0.18), clothMat);
  bottomBoard.position.set(0, 0.026, 1.49);
  const floorPage = mk(flatGeo(BW, BD), paperMat(floorTex, { rough: 0.88 }));
  floorPage.position.set(0, FLOOR_Y, 1.475);
  const spine = mk(new THREE.BoxGeometry(BW + 0.22, 0.13, 0.095), clothMat);
  spine.position.set(0, 0.065, -0.04);
  const block = mk(new THREE.BoxGeometry(BW - 0.1, 0.032, BD - 0.06), new THREE.MeshStandardMaterial({ color: 0x262140, roughness: 0.92 }));
  block.position.set(0, 0.072, 1.475);
  book.add(bottomBoard, floorPage, spine, block);
  O.block = block;

  // Hinged top cover
  const cover = group(book);
  cover.position.set(0, PIV_Y, 0);
  const bf = group(cover);
  bf.rotation.x = HP;

  const backPage = mk(geoPlane(BW, BD, "bottom"), paperMat(tex(A.drawPaperSheet(1024, 560, "#15122b", 805))));
  backPage.position.z = 0.003;
  const topBoard = mk(new THREE.BoxGeometry(BW + 0.22, BD + 0.18, 0.052).translate(0, 1.49, 0), clothMat);
  topBoard.position.z = -0.03;
  const titleTex = tex(A.drawCover(2048, 1120, true));
  const title = mk(
    new THREE.PlaneGeometry(BW + 0.04, BD + 0.04).rotateX(Math.PI),
    new THREE.MeshStandardMaterial({ map: titleTex, roughness: 0.58, metalness: 0.08 }),
    { cast: false }
  );
  title.position.set(0, 1.49, -0.058);

  // Glowing cover Gemini star overlay (ignites in Beat 1!)
  const starGlowMat = new THREE.MeshBasicMaterial({
    map: tex(A.drawCoverStarGlow()),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const coverStarGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15).rotateX(Math.PI), starGlowMat);
  // 345/1120 from top on cover -> y = (BD+0.04)*(1 - 345/1120) mapped into title space (centered at 1.49)
  // Because title is rotatedX(Math.PI), top of canvas maps to larger y on the closed cover (z=BD when closed).
  // Wait: let's verify exact coordinate! In bf (bf.rotation.x = HP), local +y maps to +z when cover.rotation.x = 0.
  // On PlaneGeometry rotatedX(PI), v=1 (top of canvas) is at local -y! So y=345/1120 from top is at local y = 1.49 + (0.5 - 345/1120)*(BD+0.04) = 1.49 + 0.192*2.99 = 2.06?
  // Wait: when PlaneGeometry is rotatedX(PI), vertex (x, +h/2) goes to (x, -h/2) with uv.y=1 (top of image).
  // Let's make it foolproof: when cover is closed (a=0), top of image (y=0) should be near the spine (local y=0) so viewer looking from +z sees text upright!
  // Let's check reference scene.js! In ref scene.js:
  // title = PlaneGeometry(6.4, 3.06).rotateX(Math.PI); title.position.set(0, 1.52, -0.057);
  // In bf (bf.rotation.x = +90°), local +y -> world +z, local -z -> world +y (UP!).
  // On PlaneGeometry before rotateX(PI): (0, +h/2) has uv.y=1 (top of image). After rotateX(PI): (0, -h/2) has uv.y=1 (top of image), facing -z (world UP)!
  // So uv.y=1 (top of image) is at local y = 1.49 - h/2 = 0 (the spine, farthest from camera)! And uv.y=0 (bottom of image) is at local y = 1.49 + h/2 = 3.0 (front edge, closest to camera)!
  // Therefore canvas y=345 (out of 1120 from top) is at local y = (345 / 1120) * (BD + 0.04) = 0.92!
  coverStarGlow.position.set(0, (345 / 1120) * (BD + 0.04), -0.064);
  bf.add(backPage, topBoard, title, coverStarGlow);
  O.cover = cover; O.bf = bf; O.coverStarGlow = coverStarGlow;

  // Beat 1: Prompt slip card
  O.slip = mk(new THREE.PlaneGeometry(1.75, 0.98), paperMat(tex(A.drawPromptSlip())));
  scene.add(O.slip);

  // Beat 2: Midnight neon horizon backdrop scroll + roller + light beam
  const bgTex = tex(A.drawBackdrop());
  const scrollMat = paperMat(bgTex, {
    rough: 0.85,
    emissive: 0xffffff,
    emissiveIntensity: 0.42,
  });
  const scrollMesh = mk(geoPlane(BW + 0.02, BD + 0.02, "top"), scrollMat, { cast: false });
  scrollMesh.position.set(0, BD + 0.01, 0.008);
  const roller = mk(
    new THREE.CylinderGeometry(0.072, 0.072, BW + 0.14, 24).rotateZ(HP),
    paperMat(tex(A.drawPaperSheet(512, 256, "#e6d8c5", 802)))
  );
  const beam = new THREE.Mesh(
    geoPlane(2.6, 0.65, "left"),
    new THREE.MeshBasicMaterial({
      map: tex(A.drawBeam()),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.78,
      side: THREE.DoubleSide,
    })
  );
  beam.position.set(0, BD * (1 - 445 / 1120), 0.026);
  bf.add(scrollMesh, roller, beam);
  O.scroll = scrollMesh; O.scrollMat = scrollMat; O.bgTex = bgTex; O.roller = roller; O.beam = beam;

  // Beat 3: Layered cut-paper neon waves, arches & unfolding origami prism
  const standee = (w, h, map, parent = book, emissiveIntensity = 0.35) => {
    const pivot = group(parent);
    const m = mk(
      geoPlane(w, h, "bottom"),
      paperMat(map, { alpha: true, emissive: 0xffffff, emissiveIntensity })
    );
    pivot.add(m);
    return { pivot, mesh: m };
  };

  O.waves = standee(BW, BW * 280 / 2048, tex(A.drawNeonWaves()), book, 0.45);
  O.waves.pivot.position.set(0, FLOOR_Y, 0.34);

  O.arches = standee(BW, BW * 340 / 2048, tex(A.drawNeonArches()), book, 0.48);
  O.arches.pivot.position.set(0, FLOOR_Y, 0.74);

  // Unfolding 3D origami prism cluster (center + left/right wings hinged like real pop-up card!)
  const prismTex = tex(A.drawOrigamiPrism());
  O.prism = group(book);
  O.prism.position.set(0, FLOOR_Y, 1.06);
  O.prismCenter = mk(geoPlane(1.18, 1.40, "bottom"), paperMat(prismTex, { alpha: true, emissive: 0xffffff, emissiveIntensity: 0.55 }));
  O.prismLeft = group(O.prism);
  O.prismLeft.position.set(-0.46, 0, 0.02);
  O.prismLeft.add(mk(geoPlane(0.76, 0.92, "bottom"), paperMat(prismTex, { alpha: true, emissive: 0xffffff, emissiveIntensity: 0.48 })));
  O.prismRight = group(O.prism);
  O.prismRight.position.set(0.46, 0, 0.02);
  O.prismRight.add(mk(geoPlane(0.76, 0.92, "bottom"), paperMat(prismTex, { alpha: true, emissive: 0xffffff, emissiveIntensity: 0.48 })));
  O.prism.add(O.prismCenter);

  // Beat 4: 3-panel accordion with 6 vertical louver slats each (Ink → Electric Neon!)
  const acc = group(book);
  acc.position.set(0, FLOOR_Y, ACC_Z0);
  O.acc = acc;
  O.panels = [];
  for (let i = 0; i < 3; i++) {
    const hinge = group(acc);
    const body = group(hinge);
    const frame = mk(geoPlane(L, PH, "leftBottom"), paperMat(tex(A.drawPanelFrame(i)), { alpha: true }));
    body.add(frame);

    const inkTex = tex(A.drawPanelShot(i, "ink"));
    const neonTex = tex(A.drawPanelShot(i, "neon"));
    const slats = [];
    const SW = PIC_W / 6;
    for (let k = 0; k < 6; k++) {
      const s = group(body);
      s.position.set(PIC_X - PIC_W / 2 + SW * (k + 0.5), PIC_Y, 0.009);
      const mkFace = (map, back, isNeon) => {
        const g = new THREE.PlaneGeometry(SW, PIC_H);
        const uv = g.attributes.uv;
        for (let q = 0; q < uv.count; q++) uv.setX(q, (k + uv.getX(q)) / 6);
        if (back) g.rotateY(Math.PI);
        return mk(
          g,
          new THREE.MeshStandardMaterial({
            map,
            roughness: isNeon ? 0.65 : 0.92,
            side: THREE.FrontSide,
            emissiveMap: isNeon ? map : null,
            emissive: new THREE.Color(isNeon ? 0xffffff : 0x000000),
            emissiveIntensity: isNeon ? 0.78 : 0,
          }),
          { cast: false }
        );
      };
      s.add(mkFace(inkTex, false, false), mkFace(neonTex, true, true));
      slats.push(s);
    }

    const badge = mk(
      geoPlane(0.86, 0.245, "bottom"),
      paperMat(tex(A.drawStyleBadge(i)), { alpha: true, emissive: 0xffffff, emissiveIntensity: 0.65 })
    );
    badge.position.set(PIC_X, PH - 0.02, 0.015);
    body.add(badge);
    O.panels.push({ hinge, body, frame, slats, badge });
  }

  // Beat 4: 3 die-cut neon standee props in front of the panels
  O.props = [0, 1, 2].map((i) => {
    const p = standee(0.86, 0.77, tex(A.drawNeonProp(i)), book, 0.55);
    p.pivot.position.set(PANEL_CX[i], FLOOR_Y, 2.18 + (i === 1 ? -0.08 : 0.04));
    return p;
  });

  // Beat 5: Glowing cut-paper waveform, concentric neon rings & hopping spark playhead
  O.wave = standee(1.55, 0.48, tex(A.drawWaveform()), book, 0.85);
  O.wave.pivot.position.set(-1.95, FLOOR_Y + 0.02, 2.38);
  O.wave.pivot.rotation.y = 0.28;

  // Floating luminous cut-paper torus rings positioned behind the hero star as an orbital crown
  O.rings = group(book);
  O.rings.position.set(0, 1.88, 0.72);
  const ringMats = [0x3ef3ff, 0xff3ec9, 0xffe14d].map((col) =>
    new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.05, roughness: 0.4 })
  );
  O.ringMeshes = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.52 + i * 0.22, 0.014, 12, 56), ringMats[i]);
    O.rings.add(m);
    return m;
  });

  const flag = group(book);
  const stick = mk(new THREE.CylinderGeometry(0.016, 0.016, 0.48, 8), new THREE.MeshStandardMaterial({ color: 0xe5c16c, metalness: 0.5, roughness: 0.4 }));
  stick.position.y = 0.24;
  const spark = mk(geoPlane(0.42, 0.42), paperMat(tex(A.drawSparkFlag()), { alpha: true, emissive: 0xffe14d, emissiveIntensity: 0.9 }));
  spark.position.y = 0.52;
  flag.add(stick, spark);
  O.flag = flag;

  // Pull-tabs & tags (3 bold tabs for 1:1 square)
  O.tabs = [0, 1, 2].map((i) => {
    const pivot = group(book);
    const slide = group(pivot);
    const strip = mk(
      new THREE.PlaneGeometry(0.42, TAB_LEN).rotateX(-HP).translate(0, 0, TAB_LEN / 2),
      paperMat(tex(A.drawTab(i)), { emissive: 0xffffff, emissiveIntensity: 0.22 })
    );
    slide.add(strip);
    const tagPivot = group(slide);
    tagPivot.position.z = TAB_LEN - 0.02;
    const tag = mk(geoPlane(1.38, 0.53, "bottom"), paperMat(tex(A.drawTag(i)), { alpha: true }));
    tagPivot.add(tag);
    const check = mk(
      geoPlane(0.28, 0.28),
      paperMat(tex(A.drawCheck(i)), { alpha: true, emissive: 0xffffff, emissiveIntensity: 0.55 }),
      { cast: false }
    );
    check.position.set(0.58, 0.48, 0.014);
    tagPivot.add(check);
    return { pivot, slide, tagPivot, check };
  });

  // Beat 6: Hero GEMINI NEON 3D paper star + floating paper ribbon banner + 24 paper confetti stars
  O.heroStar = standee(1.82, 1.82, tex(A.drawHeroStar()), book, 0.78);
  O.heroStar.pivot.position.set(0, FLOOR_Y + 0.96, 1.18);

  O.heroBanner = standee(3.55, 0.90, tex(A.drawHeroBanner()), book, 0.68);
  O.heroBanner.pivot.position.set(0, FLOOR_Y + 0.14, 2.34);

  const confTex = [0, 1, 2].map((k) => tex(A.drawConfettiStar(k)));
  O.confetti = [];
  for (let i = 0; i < T.confettiCount; i++) {
    const sz = 0.16 + rnd(i, 71) * 0.18;
    const m = mk(
      geoPlane(sz, sz),
      paperMat(confTex[i % 3], { alpha: true, emissive: 0xffffff, emissiveIntensity: 1.05 }),
      { cast: false }
    );
    book.add(m);
    const ang = (i / T.confettiCount) * Math.PI * 2 + srnd(i, 73) * 0.25;
    const rad = 1.15 + rnd(i, 75) * 1.75;
    O.confetti.push({
      m,
      delay: rnd(i, 77) * 0.35,
      tx: Math.cos(ang) * rad * 1.15,
      ty: 0.85 + rnd(i, 79) * 2.15,
      tz: 0.75 + Math.sin(ang) * 0.85 + 0.5,
      phase: rnd(i, 81) * 6.283,
      spin: srnd(i, 83) * 2.4,
    });
  }

  renderer.compile(scene, camera);
}

// ================================================================= animation tracks
const TR = {};
function buildTracks() {
  // Beat 1: Prompt slip glides onto cover & slides into spine slot
  TR.slipPos = tr([
    [0.0, [2.8, 0.28, 2.35]],
    [T.cardSlide, [2.3, 0.32, 2.30]],
    [T.cardAbove, [0.0, 1.05, 1.55], E.out],
    [T.cardIn, [0.0, 0.14, 0.12], E.in],
  ]);
  TR.slipRx = tr([[0.0, -0.55], [T.cardAbove, -0.35, E.out], [T.cardIn, -HP]]);
  TR.slipRy = tr([[0.0, 0.18], [T.cardAbove, 0.0]]);

  // Cover star glow (Beat 1)
  TR.starGlow = tr([[T.starIgnite, 0], [T.starIgnite + 0.38, 1.0, E.out], [T.bookOpen + 0.18, 1.0], [T.bookOpen + 0.35, 0]]);

  // Hardcover opening (Beat 2)
  TR.cover = tr([
    [0.0, 0],
    [T.bookOpen, 0],
    [T.bookOpen + 0.52, 1.08, E.out],
    [T.bookOpen + 0.78, 1.0],
  ]);

  // Backdrop scroll unroll (Beat 2)
  TR.scroll = tr([[T.scroll[0], 0], [T.scroll[1], 1, E.out]]);

  // Pull-tabs & tags
  TR.tabs = [0, 1, 2].map((i) => {
    const o = T.tabsOut + i * T.tabStep;
    const tp = T.pull[i];
    const tc = T.checks[i];
    return {
      slide: tr([
        [0, -1.02],
        [o, -1.02],
        [o + 0.26, 0, E.out],
        [tp, 0],
        [tp + 0.22, PULL, E.out],
      ]),
      yaw: tr([
        [T.fan + i * 0.04, 0],
        [T.fan + i * 0.04 + 0.34, (i - 1) * FAN, E.back],
      ]),
      tilt: tr([
        [0, -HP],
        [T.tagsUp + i * T.tagStep, -HP],
        [T.tagsUp + i * T.tagStep + 0.25, TAG_TILT, E.back],
      ]),
      check: tr([[tc, 0], [tc + 0.22, 1, E.back]]),
    };
  });

  // Beat 3 layers
  const popUp = (t0, dur = 0.3) => tr([[t0, 0], [t0 + dur, 1, E.back]]);
  TR.waves = popUp(T.waves, 0.32);
  TR.arches = popUp(T.arches, 0.34);
  TR.prismRise = popUp(T.prismRise, 0.32);
  TR.prismUnfold = tr([[T.prismUnfold[0], 0], [T.prismUnfold[1], 1, E.back]]);

  // Beat 4 accordion + 18 louver slats + props
  TR.accRise = popUp(T.accRise, 0.26);
  TR.alpha = tr([[T.accOpen[0], ALPHA_SHUT], [T.accOpen[1], ALPHA_OPEN, E.inOut]]);
  TR.slat = [0, 1, 2].map((i) =>
    [0, 1, 2, 3, 4, 5].map((k) => {
      const t0 = T.slats + i * T.slatStep + k * T.slatLag;
      return tr([[t0, 0], [t0 + T.slatDur, Math.PI, E.inOut]]);
    })
  );
  TR.badge = [0, 1, 2].map((i) => {
    const t0 = T.slats + i * T.slatStep + 0.26;
    return tr([[t0, 0], [t0 + 0.22, 1, E.back]]);
  });
  TR.props = [0, 1, 2].map((i) => popUp(T.propsIn + i * T.propStep, 0.28));

  // Beat 5 rhythm & neon theater shift
  TR.wave = popUp(T.wave, 0.26);
  TR.rings = popUp(T.rings, 0.34);
  const hits = [];
  let ht = T.play;
  for (const d of T.dwell) { hits.push(ht); ht += d; }
  TR.hits = hits;
  TR.hitEnd = ht;
  TR.neonShift = tr([[T.neonShift[0], 0], [T.neonShift[1], 1, E.inOut]]);

  // Beat 6 Hero Finale
  TR.heroStar = tr([[T.heroStar, 0], [T.heroStar + 0.44, 1, E.back]]);
  TR.heroBanner = tr([[T.heroBanner, 0], [T.heroBanner + 0.38, 1, E.back]]);
  TR.spot = tr([[T.spot[0], 0], [T.spot[1], 1, E.sine]]);
}

function rise(pivot, v) {
  pivot.rotation.x = -HP * (1 - v);
  pivot.visible = v > 0.004;
}
function hitEnvelope(t) {
  let e = 0;
  for (const h of TR.hits) if (t >= h) e = Math.max(e, Math.exp(-(t - h) / 0.18));
  return e;
}

// ================================================================= pose the world at held-frame time
const _v = new THREE.Vector3();
function update(t, fr) {
  const a = TR.cover(t);
  let aT = a;
  if (within(t, T.tremble[0], T.tremble[1])) {
    const r = (t - T.tremble[0]) / (T.tremble[1] - T.tremble[0]);
    aT += Math.max(0, srnd(900, fr)) * 0.045 * r;
  }
  O.cover.position.set(0, PIV_Y, 0);
  O.cover.rotation.set(-aT * HP, 0, 0);
  jit(O.cover, 901, fr, a > 0.02 && a < 0.98 ? 0.004 : 0.0008, 0.002);
  O.block.visible = a < 0.45;
  const open = a > 0.55;

  // Beat 1: Prompt slip & glowing cover star
  O.slip.visible = t < T.cardIn + 0.02;
  if (O.slip.visible) {
    const sp = TR.slipPos(t);
    O.slip.position.set(sp[0], sp[1], sp[2]);
    O.slip.rotation.set(TR.slipRx(t), TR.slipRy(t), 0);
    jit(O.slip, 902, fr, within(t, T.cardSlide, T.cardIn) ? 0.01 : 0.001);
  }
  const sg = TR.starGlow(t);
  O.coverStarGlow.visible = sg > 0.01;
  O.coverStarGlow.material.opacity = sg * (0.88 + 0.12 * Math.sin(t * 16));
  const sPulse = 0.85 + 0.25 * sg;
  O.coverStarGlow.scale.set(sPulse, sPulse, 1);

  // Beat 2: Backdrop scroll, roller & sweeping neon beam
  const h = TR.scroll(t);
  O.scroll.visible = h > 0.002 && open;
  O.scroll.scale.y = Math.max(0.002, h);
  O.bgTex.repeat.set(1, Math.max(0.002, h));
  O.bgTex.offset.set(0, 1 - Math.max(0.002, h));
  O.roller.visible = h > 0.002 && h < 0.995 && open;
  O.roller.position.set(0, BD * (1 - h) + 0.02, 0.082);
  O.roller.rotation.x = (BD * h) / 0.072;
  O.beam.visible = h > 0.4 && t >= T.beam && open;
  if (O.beam.visible) {
    const sweep = Math.sin((t - T.beam) * 1.45);
    O.beam.rotation.z = sweep * 0.52;
    O.beam.scale.x = 0.9 + 0.2 * Math.cos((t - T.beam) * 2.6);
  }

  // Beat 3: Waves, arches, unfolding 3D origami prism
  rise(O.waves.pivot, TR.waves(t) * (open ? 1 : 0));
  jit(O.waves.pivot, 904, fr, 0.0012);
  rise(O.arches.pivot, TR.arches(t) * (open ? 1 : 0));
  jit(O.arches.pivot, 905, fr, 0.0012);

  const pr = TR.prismRise(t) * (open ? 1 : 0);
  const pu = TR.prismUnfold(t);
  O.prism.visible = pr > 0.004;
  O.prism.position.set(0, FLOOR_Y, 1.06);
  O.prism.rotation.set(-HP * (1 - pr), 0, 0);
  // Subtle origami wing unfold + float in hero finale
  const heroPush = TR.heroStar(t);
  O.prismLeft.rotation.set(0, lerp(1.15, 0.36, pu), lerp(0.28, 0.06, pu));
  O.prismLeft.position.set(lerp(-0.18, -0.78 - heroPush * 0.42, pu), 0, 0.04);
  O.prismRight.rotation.set(0, lerp(-1.15, -0.36, pu), lerp(-0.28, -0.06, pu));
  O.prismRight.position.set(lerp(0.18, 0.78 + heroPush * 0.42, pu), 0, 0.04);
  O.prismCenter.scale.setScalar(lerp(1.0, 0.72, heroPush));
  jit(O.prism, 906, fr, 0.0018);

  // Beat 4: 3-panel accordion + cascading ink→neon louver slats
  const accR = TR.accRise(t) * (open ? 1 : 0);
  O.acc.visible = t >= T.accRise && accR > 0.004;
  O.acc.rotation.x = -HP * (1 - accR);
  const ch = chain(TR.alpha(t));
  const env = hitEnvelope(t);

  O.panels.forEach((p, i) => {
    p.hinge.position.set(ch.pts[i][0], 0, ch.pts[i][1]);
    p.hinge.rotation.set(0, ch.yaws[i], 0);
    jit(p.hinge, 910 + i, fr, 0.0018, 0.0035);
    let punch = 0;
    TR.hits.forEach((ht, k) => {
      if (k === i && t >= ht) punch = Math.max(punch, Math.exp(-(t - ht) / 0.12) * (t - ht < 0.38 ? 1 : 0));
    });
    // Slightly part side panels when hero banner arrives in Beat 6 for a clean framing silhouette
    const sideSpread = i === 0 ? -0.14 * heroPush : i === 2 ? 0.14 * heroPush : 0;
    p.body.position.set(sideSpread, 0, 0.09 * punch);
    p.body.scale.setScalar(1 + 0.055 * punch);
    p.slats.forEach((s, k) => { s.rotation.y = TR.slat[i][k](t); });
    const bg = TR.badge[i](t);
    p.badge.visible = bg > 0.01;
    p.badge.scale.setScalar(Math.max(0.001, bg));
  });

  // Beat 4 props (slide gently aside slightly when Hero Banner lands in Beat 6 so nothing overlaps!)
  O.props.forEach((p, i) => {
    const px = PANEL_CX[i] + (i === 0 ? -0.32 * heroPush : i === 2 ? 0.32 * heroPush : 0);
    const pyScale = i === 1 ? lerp(1, 0.001, clamp(heroPush * 1.6, 0, 1)) : 1;
    p.pivot.position.set(px, FLOOR_Y, 2.18 + (i === 1 ? -0.08 : 0.04));
    rise(p.pivot, TR.props[i](t) * (open ? 1 : 0) * pyScale);
    jit(p.pivot, 920 + i, fr, 0.0014);
  });

  // Beat 5: Waveform, concentric prism rings & hopping spark playhead
  const ws = TR.wave(t) * (open ? 1 : 0);
  O.wave.pivot.position.set(-2.02, FLOOR_Y + 0.02, 2.36);
  rise(O.wave.pivot, ws > 0.01 ? 1 : 0);
  O.wave.pivot.scale.set(1, Math.max(0.001, ws * (0.65 + 0.45 * env + 0.08 * srnd(931, fr))), 1);

  const rs = TR.rings(t) * (open ? 1 : 0);
  O.rings.visible = rs > 0.01;
  O.rings.scale.setScalar(Math.max(0.001, rs * (1 + 0.12 * heroPush)));
  // Keep rings gracefully framing the backdrop plane without cutting through the hero star!
  O.ringMeshes.forEach((rm, i) => {
    const wobble = 0.28 * (i === 1 ? -1 : 1);
    rm.rotation.set(
      wobble * Math.sin(t * 0.9 + i * 1.4),
      0.32 * Math.cos(t * 0.8 + i * 1.1),
      t * (0.42 + i * 0.14) * (i % 2 ? -1 : 1)
    );
  });

  const playActive = t >= T.play - 0.18 && t < TR.hitEnd + 0.25 && open;
  O.flag.visible = playActive;
  if (playActive) {
    let j = 0, since = 1;
    TR.hits.forEach((ht, k) => { if (t >= ht) { j = k; since = t - ht; } });
    const from = Math.max(0, j - 1), u = clamp(since / 0.14, 0, 1);
    const xa = j === 0 ? PANEL_CX[0] - 0.55 : PANEL_CX[from];
    const xb = PANEL_CX[j];
    O.flag.position.set(lerp(xa, xb, E.out(u)), FLOOR_Y + PH + 0.14 + 0.24 * Math.sin(Math.PI * u), ACC_Z0 + 0.26);
    O.flag.rotation.set(0, 0, Math.sin(t * 14) * 0.14);
    jit(O.flag, 932, fr, 0.004);
  }

  // Pull-tabs & tags
  O.tabs.forEach((tb, i) => {
    const Ti = TR.tabs[i];
    const s = Ti.slide(t);
    tb.pivot.visible = s > -0.98;
    tb.pivot.position.set(TAB_X[i], 0.056, TAB_Z);
    tb.pivot.rotation.set(0, Ti.yaw(t), 0);
    tb.slide.position.set(0, 0, s);
    tb.slide.rotation.set(0, 0, 0);
    const tilt = Ti.tilt(t);
    tb.tagPivot.visible = tilt > -HP + 0.02;
    tb.tagPivot.rotation.x = tilt;
    const c = Ti.check(t);
    tb.check.visible = c > 0.01;
    tb.check.scale.setScalar(Math.max(0.001, c));
    const pulling = within(t, T.pull[i] - 0.02, T.pull[i] + 0.30);
    jit(tb.slide, 940 + i, fr, pulling ? 0.01 : 0.001, pulling ? 0.01 : 0.001);
  });

  // Beat 6: Hero GEMINI NEON Star, Banner & Floating Confetti Stars
  const hs = TR.heroStar(t) * (open ? 1 : 0);
  O.heroStar.pivot.visible = hs > 0.004;
  O.heroStar.pivot.position.set(0, FLOOR_Y + 0.96 + Math.sin(t * 2.6) * 0.05 * hs, 1.18);
  O.heroStar.pivot.scale.setScalar(Math.max(0.001, hs));
  O.heroStar.pivot.rotation.set(0, Math.sin(t * 1.4) * 0.08, Math.sin(t * 1.9) * 0.03);
  jit(O.heroStar.pivot, 960, fr, 0.0025);

  const hb = TR.heroBanner(t) * (open ? 1 : 0);
  O.heroBanner.pivot.position.set(0, FLOOR_Y + 0.14, 2.32);
  rise(O.heroBanner.pivot, hb);
  jit(O.heroBanner.pivot, 961, fr, 0.002);

  O.confetti.forEach((cf, i) => {
    const u = clamp((t - (T.confetti + cf.delay)) / 0.58, 0, 1);
    cf.m.visible = u > 0.005 && open;
    if (!cf.m.visible) return;
    const eu = E.out(u);
    const bob = Math.sin(t * 2.8 + cf.phase) * 0.09;
    cf.m.position.set(
      lerp(0, cf.tx, eu),
      lerp(0.65, cf.ty, eu) + bob,
      lerp(1.25, cf.tz, eu)
    );
    cf.m.rotation.set(0, Math.sin(t * 1.6 + cf.phase) * 0.45, (t - T.confetti) * cf.spin);
    cf.m.scale.setScalar(lerp(0.15, 1.0, eu));
    jit(cf.m, 1000 + i, fr, 0.005);
  });

  // ----- dynamic lighting choreography (warm desk → luminous neon theater!)
  const ns = TR.neonShift(t);
  const p1 = clamp((t - T.pull[0]) / 0.45, 0, 1);
  const p2 = clamp((t - T.pull[1]) / 0.45, 0, 1);
  const p3 = clamp((t - T.pull[2]) / 0.45, 0, 1);
  const flk = 1 + srnd(973, fr) * 0.02 * VARS.flicker;

  O.key.intensity = O.keyBase * lerp(1.0, 0.48, ns) * flk;
  O.fill.intensity = O.fillBase * lerp(1.0, 0.58, ns);
  O.nCyan.intensity = (sg * 1.8 + p1 * 2.6 + ns * 2.8 + env * 1.4) * flk;
  O.nMag.intensity = (sg * 1.2 + p2 * 2.8 + ns * 3.0 + env * 1.4) * flk;
  O.nGold.intensity = (p3 * 2.4 + hs * 2.6 + env * 1.5) * flk;
  O.scrollMat.emissiveIntensity = lerp(0.32, 0.85, ns);

  // ----- stepped stop-motion camera
  let k = 1;
  while (k < SHOTS.length - 1 && t >= SHOTS[k].t) k++;
  const s0 = SHOTS[k - 1], s1 = SHOTS[k];
  const u = E.sine(clamp((t - s0.t) / Math.max(1e-6, s1.t - s0.t), 0, 1));
  const tgt = s0.tgt.map((v, i) => lerp(v, s1.tgt[i], u));
  const dist = lerp(s0.dist, s1.dist, u);
  const el = lerp(s0.elev, s1.elev, u) * DEG;
  const az = lerp(s0.azim, s1.azim, u) * DEG;
  camera.position.set(
    tgt[0] + dist * Math.cos(el) * Math.sin(az),
    tgt[1] + dist * Math.sin(el),
    tgt[2] + dist * Math.cos(el) * Math.cos(az)
  );
  camera.position.x += srnd(970, fr) * 0.005 * VARS.jitter;
  camera.position.y += srnd(971, fr) * 0.004 * VARS.jitter;
  camera.lookAt(tgt[0], tgt[1], tgt[2]);
  camera.updateMatrixWorld();

  // ----- handmade post pass uniforms
  const U = post.uniforms;
  U.focusDist.value = dist;
  U.focusRange.value = 5.4;
  U.maxBlur.value = 2.8;
  U.seed.value = fr % 113;
  U.boil.value = 0.52 * VARS.boil;
  U.grain.value = 0.030 * VARS.matter;
  U.flicker.value = 1 + srnd(972, fr) * 0.013 * VARS.flicker;
  U.exposure.value = lerp(1.04, 1.12, ns);
  U.vignette.value = lerp(0.58, 0.72, ns);
  U.warmth.value = lerp(0.32, 0.04, ns);
  U.bloomStrength.value = lerp(0.24, 0.46, Math.max(sg * 0.55, ns));

  const spot = TR.spot(t);
  if (spot > 0) {
    _v.set(0, 1.35, 1.35).project(camera);
    U.spot.value.set((_v.x + 1) / 2, (_v.y + 1) / 2, spot);
  } else {
    U.spot.value.set(0.5, 0.5, 0);
  }
}

// ================================================================= deterministic seek → render
let ready = false, lastFrame = -1;
function renderAt(time, force = false) {
  if (!ready) return false;
  const { frame, t } = frameAt(Math.max(0, time));
  if (!force && frame === lastFrame) return false;
  lastFrame = frame;
  update(t, frame);
  post.render(scene, camera);
  return true;
}

window.__geminiNeonReady = build().then(() => {
  buildTracks();
  ready = true;
  lastFrame = -1;
  renderAt(0, true);
  return true;
});
window.__renderAt = (t) => renderAt(t, false);
window.addEventListener("hf-seek", (e) => renderAt(e.detail.time, false));
