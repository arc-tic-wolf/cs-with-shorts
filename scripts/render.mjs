#!/usr/bin/env node
/**
 * Deterministic frame-by-frame headless browser renderer -> FFmpeg 720p MKV encoder.
 * Captures 720x1280 frames at 30fps using local Chrome/Edge (no browser download)
 * and pipes directly into FFmpeg along with narration.wav and sfx.wav.
 */

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

function findBrowserExecutable() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error(
    "No Chrome or Edge executable found. Set CHROME_PATH environment variable."
  );
}

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url, "http://127.0.0.1");
      const relPath = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, "");
      const absPath = path.resolve(rootDir, relPath);

      if (!absPath.startsWith(rootDir) || !fs.existsSync(absPath)) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }

      const ext = path.extname(absPath).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        "Cache-Control": "no-store",
      });
      fs.createReadStream(absPath).pipe(res);
    });

    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      const key = argv[i].slice(2);
      args[key] = argv[i + 1];
      i++;
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv);
  const conceptDir = path.resolve(args.concept);
  const timelinePath = path.resolve(args.timeline);
  const narrationPath = path.resolve(args.narration);
  const sfxPath = path.resolve(args.sfx);
  const outputPath = path.resolve(args.out);
  const configPath = path.resolve(args.config || path.join(REPO_ROOT, "config.json"));

  const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));
  const timeline = JSON.parse(fs.readFileSync(timelinePath, "utf-8"));

  const width = config.video?.width || 1920;
  const height = config.video?.height || 1080;
  const fps = config.video?.fps || 30;
  const baseWidth = 1280;
  const baseHeight = 720;
  const scaleFactor = Number((width / baseWidth).toFixed(4));
  const totalDuration = Number(timeline.totalDuration);
  const totalFrames = Math.ceil(totalDuration * fps);

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  const { server, baseUrl } = await startStaticServer(REPO_ROOT);
  const executablePath = findBrowserExecutable();

  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath,
      headless: "shell",
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
        `--window-size=${width},${height}`,
      ],
    });

    const page = await browser.newPage();
    await page.setViewport({
      width,
      height,
      deviceScaleFactor: 1,
    });
    page.on("pageerror", (err) => console.error("[stage pageerror]", err));

    await page.goto(`${baseUrl}/engine/stage.html`, { waitUntil: "networkidle0" });
    if (scaleFactor !== 1) {
      await page.evaluate((s) => {
        document.documentElement.style.zoom = String(s);
      }, scaleFactor);
    }
    const cdp = await page.createCDPSession();

    const relScene = path
      .relative(REPO_ROOT, path.join(conceptDir, "scene.js"))
      .split(path.sep)
      .join("/");
    const sceneModuleUrl = `${baseUrl}/${relScene}`;

    await page.evaluate(
      async ({ timelineData, sceneModuleUrl, styleConfig }) => {
        await window.__initStage({ timelineData, sceneModuleUrl, styleConfig });
      },
      {
        timelineData: timeline,
        sceneModuleUrl,
        styleConfig: config.style || {},
      }
    );

    const ffmpegArgs = [
      "-y",
      "-f",
      "image2pipe",
      "-vcodec",
      "mjpeg",
      "-r",
      String(fps),
      "-i",
      "pipe:0",
      "-i",
      narrationPath,
      "-i",
      sfxPath,
      "-filter_complex",
      "[1:a][2:a]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[aout]",
      "-map",
      "0:v:0",
      "-map",
      "[aout]",
      "-c:v",
      config.video?.codec || "libx264",
      "-crf",
      String(config.video?.crf ?? 20),
      "-preset",
      config.video?.preset || "medium",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      config.video?.audioCodec || "aac",
      "-b:a",
      config.video?.audioBitrate || "192k",
      "-shortest",
      "-f",
      "matroska",
      outputPath,
    ];

    const ffmpeg = spawn("ffmpeg", ffmpegArgs, {
      stdio: ["pipe", "ignore", "pipe"],
    });

    let stderrLog = "";
    ffmpeg.stderr.on("data", (chunk) => {
      stderrLog += chunk.toString();
    });

    const t0 = Date.now();
    console.log(
      `[render] Rendering ${totalFrames} frames (${totalDuration.toFixed(2)}s @ ${fps}fps, ${width}x${height})...`
    );

    for (let frame = 0; frame < totalFrames; frame++) {
      const timeSec = frame / fps;
      await page.evaluate((t) => window.__renderFrame(t), timeSec);
      const { data } = await cdp.send("Page.captureScreenshot", {
        format: "jpeg",
        quality: 94,
      });
      const jpgBuffer = Buffer.from(data, "base64");

      if (!ffmpeg.stdin.write(jpgBuffer)) {
        await once(ffmpeg.stdin, "drain");
      }

      if ((frame + 1) % 150 === 0 || frame === totalFrames - 1) {
        const pct = (((frame + 1) / totalFrames) * 100).toFixed(0);
        const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
        console.log(`[render] ${frame + 1}/${totalFrames} frames (${pct}%) - ${elapsed}s`);
      }
    }

    ffmpeg.stdin.end();
    const [exitCode] = await once(ffmpeg, "close");
    if (exitCode !== 0) {
      throw new Error(`FFmpeg exited with code ${exitCode}:\n${stderrLog.slice(-1500)}`);
    }

    const sizeMb = (fs.statSync(outputPath).size / (1024 * 1024)).toFixed(2);
    console.log(`[render] Done -> ${outputPath} (${sizeMb} MB)`);
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error("[render] Error:", err);
  process.exit(1);
});
