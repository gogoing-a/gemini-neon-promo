#!/usr/bin/env node
// render.mjs — deterministic 1080x1080 30fps renderer using local Playwright Chromium + FFmpeg.
// Serves the project locally over loopback HTTP, steps every frame via window.__seekAll(t),
// pipes raw PNG screenshots into FFmpeg, muxes assets/audio/mix.wav, and saves renders/gemini-neon-1080x1080.mp4.
// Also supports `--keyframes` to dump 6 inspection PNGs in ~3 seconds!
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { DURATION } from "../src/timeline.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const KEYFRAMES_ONLY = process.argv.includes("--keyframes");
const FPS = 30;
const W = 1080, H = 1080;
const TOTAL_FRAMES = Math.round(DURATION * FPS);

// Load globally installed Playwright and resolve full FFmpeg binary
const require = createRequire(import.meta.url);
const PW_PATH = path.join(process.env.APPDATA || "", "npm", "node_modules", "playwright");
const { chromium } = require(PW_PATH);

function findFfmpeg() {
  if (process.env.FFMPEG_PATH && fs.existsSync(process.env.FFMPEG_PATH)) return process.env.FFMPEG_PATH;
  try {
    const p = execFileSync("python", ["-c", "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"], { encoding: "utf8" }).trim();
    if (p && fs.existsSync(p)) return p;
  } catch {}
  return "ffmpeg";
}
const FFMPEG = findFfmpeg();

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".wav": "audio/wav",
  ".json": "application/json",
  ".png": "image/png",
};

const ORIGIN = "http://local.app";

async function main() {
  const browser = await chromium.launch({
    headless: true,
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      "--no-sandbox",
    ],
  });

  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await page.route(`${ORIGIN}/**`, (route) => {
      const cleanUrl = route.request().url().replace(ORIGIN, "").split("?")[0];
      const rel = cleanUrl === "/" || cleanUrl === "" ? "index.html" : cleanUrl.replace(/^\/+/, "");
      const file = path.join(ROOT, rel);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        return route.fulfill({ status: 404, body: "Not found" });
      }
      const ext = path.extname(file).toLowerCase();
      return route.fulfill({
        status: 200,
        contentType: MIME[ext] || "application/octet-stream",
        body: fs.readFileSync(file),
      });
    });

    page.on("pageerror", (err) => console.error("[PAGE ERROR]", err));
    page.on("console", (msg) => {
      if (msg.type() === "error") console.error("[CONSOLE ERROR]", msg.text());
    });

    await page.goto(`${ORIGIN}/index.html`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => Boolean(window.__geminiNeonReady), { timeout: 20000 });
    await page.evaluate(() => window.__geminiNeonReady);

    const outDir = path.join(ROOT, "renders");
    fs.mkdirSync(outDir, { recursive: true });

    if (KEYFRAMES_ONLY) {
      const kfDir = path.join(outDir, "keyframes");
      fs.mkdirSync(kfDir, { recursive: true });
      const times = [
        ["00_prompt_slip", 0.65],
        ["01_cover_spark", 1.72],
        ["02_open_tabs", 3.62],
        ["03_reason_prism", 5.85],
        ["04_create_slats_mid", 8.42],
        ["05_speed_rhythm", 10.75],
        ["06_hero_finale", 13.60],
      ];
      for (const [name, t] of times) {
        await page.evaluate((ts) => window.__seekAll(ts), t);
        const file = path.join(kfDir, `${name}.png`);
        await page.screenshot({ path: file, type: "png" });
        console.log(`Saved keyframe: ${file} (t=${t}s)`);
      }
      return;
    }

    const audioPath = path.join(ROOT, "assets", "audio", "mix.wav");
    if (!fs.existsSync(audioPath)) {
      throw new Error(`Missing audio mix at ${audioPath}. Run "node scripts/sound.mjs" first.`);
    }
    const mp4Path = path.join(outDir, "gemini-neon-1080x1080.mp4");

    const ff = spawn(
      FFMPEG,
      [
        "-y",
        "-f", "image2pipe",
        "-vcodec", "png",
        "-framerate", String(FPS),
        "-i", "-",
        "-i", audioPath,
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-profile:v", "high",
        "-crf", "16",
        "-preset", "medium",
        "-c:a", "aac",
        "-b:a", "192k",
        "-movflags", "+faststart",
        "-shortest",
        mp4Path,
      ],
      { stdio: ["pipe", "inherit", "pipe"] }
    );

    let ffErr = "";
    ff.stderr.on("data", (d) => { ffErr += d.toString(); });
    const ffDone = new Promise((resolve, reject) => {
      ff.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`FFmpeg failed (${code}): ${ffErr.slice(-800)}`))));
    });

    const tStart = Date.now();
    let lastCapSig = null;
    let cachedBuf = null;
    let capturedCount = 0;
    for (let f = 0; f < TOTAL_FRAMES; f++) {
      const t = f / FPS;
      const { changed3d, capSig } = await page.evaluate((ts) => window.__seekAll(ts), t);
      if (!cachedBuf || changed3d || capSig !== lastCapSig) {
        cachedBuf = await page.screenshot({ type: "png" });
        lastCapSig = capSig;
        capturedCount++;
      }
      if (!ff.stdin.write(cachedBuf)) {
        await new Promise((r) => ff.stdin.once("drain", r));
      }
      if ((f + 1) % 60 === 0 || f === TOTAL_FRAMES - 1) {
        const pct = (((f + 1) / TOTAL_FRAMES) * 100).toFixed(0);
        const elapsed = ((Date.now() - tStart) / 1000).toFixed(1);
        console.log(`Rendered ${f + 1}/${TOTAL_FRAMES} frames (${pct}%, ${capturedCount} unique shots) in ${elapsed}s`);
      }
    }
    ff.stdin.end();
    await ffDone;
    console.log(`Video ready: ${mp4Path}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
