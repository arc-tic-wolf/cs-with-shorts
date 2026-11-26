#!/usr/bin/env node
/**
 * Dynamic cross-platform setup script for cs-with-shorts.
 * Works identically when invoked manually or by Antigravity, Claude Code or Codex.
 *
 * Checks system prerequisites (Node, Python, FFmpeg, Chrome/Edge), ensures
 * concepts/ and tutorials/ exist, installs npm dependencies if missing and
 * creates .venv with edge-tts if missing.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const IS_WIN = process.platform === "win32";

function run(cmd, args, opts = {}) {
  return spawnSync(cmd, args, {
    cwd: REPO_ROOT,
    stdio: opts.quiet ? "pipe" : "inherit",
    shell: IS_WIN && cmd === "npm",
  });
}

function hasCommand(cmd, args = ["--version"]) {
  const res = run(cmd, args, { quiet: true });
  return res.status === 0;
}

function findSystemPython() {
  for (const candidate of IS_WIN ? ["python", "py"] : ["python3", "python"]) {
    if (hasCommand(candidate, ["--version"])) return candidate;
  }
  return null;
}

function findVenvPython() {
  const p = IS_WIN
    ? path.join(REPO_ROOT, ".venv", "Scripts", "python.exe")
    : path.join(REPO_ROOT, ".venv", "bin", "python");
  return fs.existsSync(p) ? p : null;
}

function findBrowser() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

function main() {
  console.log("[setup] Checking cs-with-shorts environment...");

  // 1. Ensure runtime folders exist
  fs.mkdirSync(path.join(REPO_ROOT, "concepts"), { recursive: true });
  fs.mkdirSync(path.join(REPO_ROOT, "tutorials"), { recursive: true });

  // 2. Check FFmpeg + ffprobe
  if (!hasCommand("ffmpeg", ["-version"]) || !hasCommand("ffprobe", ["-version"])) {
    console.error("[setup] Missing ffmpeg/ffprobe on PATH. Install FFmpeg first.");
    process.exit(1);
  }
  console.log("[setup] ffmpeg & ffprobe: OK");

  // 3. Check Chrome/Edge
  const browser = findBrowser();
  if (!browser) {
    console.error(
      "[setup] No Chrome/Chromium/Edge found. Install Chrome/Edge or set CHROME_PATH."
    );
    process.exit(1);
  }
  console.log(`[setup] Browser: ${browser}`);

  // 4. Install Node dependencies if missing
  if (!fs.existsSync(path.join(REPO_ROOT, "node_modules", "puppeteer-core"))) {
    console.log("[setup] Installing Node.js dependencies...");
    const res = run("npm", ["install", "--no-audit", "--no-fund"]);
    if (res.status !== 0) process.exit(res.status || 1);
  } else {
    console.log("[setup] Node.js dependencies: OK");
  }

  // 5. Create .venv & install edge-tts if missing
  let venvPy = findVenvPython();
  if (!venvPy) {
    const sysPy = findSystemPython();
    if (!sysPy) {
      console.error("[setup] Python 3.10+ not found on PATH.");
      process.exit(1);
    }
    console.log("[setup] Creating Python virtual environment (.venv)...");
    const mk = run(sysPy, ["-m", "venv", ".venv"]);
    if (mk.status !== 0) process.exit(mk.status || 1);
    venvPy = findVenvPython();
  }

  const hasEdgeTts =
    run(venvPy, ["-c", "import edge_tts"], { quiet: true }).status === 0;
  if (!hasEdgeTts) {
    console.log("[setup] Installing edge-tts into .venv...");
    const pip = run(venvPy, ["-m", "pip", "install", "--quiet", "edge-tts"]);
    if (pip.status !== 0) process.exit(pip.status || 1);
  }
  console.log("[setup] Python .venv + edge-tts: OK");
  console.log("[setup] Ready! Run: node scripts/build.mjs concepts/kruskal-algorithm");
}

main();
