#!/usr/bin/env node
/**
 * End-to-end CS Short builder:
 *   node scripts/build.mjs concepts/<slug> [--out tutorials/<slug>.mkv]
 *
 * Pipeline:
 *   1. scripts/tts.py   -> narration.wav + timeline.json (neural voice + word timestamps)
 *   2. scripts/sfx.py   -> sfx.wav (subtle procedural step/transition audio)
 *   3. scripts/render.mjs -> tutorials/<slug>.mkv (720x1280 30fps Matroska)
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

function findPython() {
  const winVenv = path.join(REPO_ROOT, ".venv", "Scripts", "python.exe");
  const unixVenv = path.join(REPO_ROOT, ".venv", "bin", "python");
  if (fs.existsSync(winVenv)) return winVenv;
  if (fs.existsSync(unixVenv)) return unixVenv;
  return "python";
}

function runStep(cmd, args, label) {
  console.log(`\n=== ${label} ===`);
  const res = spawnSync(cmd, args, {
    cwd: REPO_ROOT,
    stdio: "inherit",
  });
  if (res.status !== 0) {
    throw new Error(`${label} failed with exit code ${res.status}`);
  }
}

function main() {
  const conceptArg = process.argv[2];
  if (!conceptArg) {
    console.error("Usage: node scripts/build.mjs <concept-dir> [--out <output.mkv>]");
    process.exit(1);
  }

  const conceptDir = path.resolve(REPO_ROOT, conceptArg);
  const scriptPath = path.join(conceptDir, "script.json");
  const scenePath = path.join(conceptDir, "scene.js");

  if (!fs.existsSync(scriptPath) || !fs.existsSync(scenePath)) {
    console.error(
      `Concept directory must contain both script.json and scene.js: ${conceptDir}`
    );
    process.exit(1);
  }

  const configPath = path.join(REPO_ROOT, "config.json");
  const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));
  const scriptData = JSON.parse(fs.readFileSync(scriptPath, "utf-8"));
  const slug = scriptData.slug || path.basename(conceptDir);

  // Enforce CS-only guardrail when enabled in config.json
  const csOnly = config.guardrails?.csOnly !== false;
  if (csOnly) {
    const domain = String(scriptData.domain || "").trim().toLowerCase();
    const category = String(scriptData.category || "").trim().toLowerCase();
    const allowed = new Set(
      (config.guardrails?.allowedCategories || []).map((c) => c.toLowerCase())
    );
    if (domain !== "cs" || (allowed.size > 0 && !allowed.has(category))) {
      console.error(
        `[guard] Rejected "${scriptData.title || slug}": topics unrelated to Computer Science are disallowed (guardrails.csOnly=true).`
      );
      console.error(
        `[guard] Required in script.json: "domain": "cs" and "category" in [${[...allowed].join(", ")}].`
      );
      process.exit(2);
    }
  }

  const outFlagIdx = process.argv.indexOf("--out");
  const outputPath =
    outFlagIdx !== -1 && process.argv[outFlagIdx + 1]
      ? path.resolve(REPO_ROOT, process.argv[outFlagIdx + 1])
      : path.join(REPO_ROOT, config.outputDir || "tutorials", `${slug}.mkv`);

  const workDir = path.join(REPO_ROOT, ".tmp", slug);
  fs.mkdirSync(workDir, { recursive: true });

  const python = findPython();
  const timelinePath = path.join(workDir, "timeline.json");
  const narrationPath = path.join(workDir, "narration.wav");
  const sfxPath = path.join(workDir, "sfx.wav");

  runStep(
    python,
    [
      path.join(REPO_ROOT, "scripts", "tts.py"),
      "--script",
      scriptPath,
      "--out",
      workDir,
      "--config",
      configPath,
    ],
    "Step 1/3: Synthesizing Neural Voiceover & Word Timestamps"
  );

  runStep(
    python,
    [
      path.join(REPO_ROOT, "scripts", "sfx.py"),
      "--timeline",
      timelinePath,
      "--out",
      sfxPath,
      "--config",
      configPath,
    ],
    "Step 2/3: Synthesizing Procedural Sound Effects"
  );

  runStep(
    process.execPath,
    [
      path.join(REPO_ROOT, "scripts", "render.mjs"),
      "--concept",
      conceptDir,
      "--timeline",
      timelinePath,
      "--narration",
      narrationPath,
      "--sfx",
      sfxPath,
      "--out",
      outputPath,
      "--config",
      configPath,
    ],
    "Step 3/3: Rendering 1080p Landscape (16:9) MKV Short"
  );

  console.log(`\nShort ready: ${outputPath}`);
}

main();
