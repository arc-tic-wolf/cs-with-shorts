---
name: cs-short
description: >-
  Generate a concise 15-45 second 1080p landscape 16:9 (.mkv) CS interview explainer Short
  with neural voiceover, word-synced captions (on by default) and a live animated simulation inside tutorials/.
---

# CS Short Video Generator Skill

Use this skill whenever the user wants a concise animated CS concept Short (e.g., `"kruskal algorithm"`, `"dijkstra"`, `"binary search tree"`, `"consistent hashing"`).

## CS-Only Guardrail
- When `guardrails.csOnly` is `true` in `config.json` (default), **reject any non-CS topic** immediately before creating files.
- Every `script.json` MUST include `"domain": "cs"` and a valid `"category"` from `config.json` (`algorithms`, `data-structures`, `operating-systems`, `networking`, `databases`, `distributed-systems`, `system-design`, `compilers`, `computer-architecture`, `security`, `machine-learning`, `theory`, `software-engineering`, `computer-science`). `scripts/build.mjs` enforces this flag and exits with code 2 if violated.

## Output Contract
- **Format**: Matroska `.mkv`, `1920x1080` (1080p landscape 16:9), 30 fps, H.264 + AAC audio.
- **Location**: `tutorials/<slug>.mkv` (gitignored).
- **Concept Workspace**: `concepts/<slug>/script.json` and `concepts/<slug>/scene.js` (gitignored automatically for all newly generated concepts).
- **Audio & Captions**: Neural TTS voiceover (`edge-tts`) + subtle procedural SFX (`scripts/sfx.py`) + word-synced karaoke captions **enabled by default**.
- **Duration**: Strictly **15 to 45 seconds** (enforced by `scripts/tts.py` via `config.json`; aim for ~30–40s, ~75–105 spoken words total across 4–6 punchy scenes).

## Workflow

### 1. Plan the Concept Simulation (5–6 Scenes)
Design a tight, visual arc tailored to technical interview recall:
1. **Hook / Problem** (5–8s): What problem does this solve? Show the concrete data structure or system immediately.
2. **Core Idea / Setup** (6–9s): Show the key invariant, sorting step, or auxiliary data structure (e.g., Union-Find, Min-Heap, Hash Ring).
3. **Simulation Step 1** (8–11s): Animate the first 1–2 concrete transitions on a small clean example (4–6 nodes or 5–7 elements).
4. **Edge Case / Key Twist** (7–10s): Animate the crucial interview gotcha (e.g., cycle detection, collision, rebalance, cache eviction).
5. **Completion / Result** (6–9s): Finish the simulation and highlight the final valid state.
6. **Complexity & Interview Takeaway** (6–8s): Show 4–6 lines of crisp pseudocode + Time & Space Big-O cards.

### 2. Author `concepts/<slug>/script.json`
```json
{
  "title": "Kruskal's Algorithm",
  "slug": "kruskal-algorithm",
  "domain": "cs",
  "category": "algorithms",
  "subtitle": "Graph Algorithms • MST",
  "scenes": [
    {
      "id": "hook",
      "title": "Minimum Spanning Tree",
      "tag": "GOAL: MIN COST, NO CYCLES",
      "sfx": "pop",
      "pauseAfter": 0.35,
      "narration": "Short, natural, spoken sentence of 14-24 words. Spell out symbols like O of E log E so TTS reads them naturally."
    }
  ]
}
```
**Narration Tips for TTS:**
- Keep sentences punchy and conversational (14–24 words per scene).
- Write spoken math cleanly: say `"O of E log E"` instead of `"O(E log E)"`, `"V minus 1"` instead of `"V-1"`.
- Add `"cues": [{ "at": 0.5, "sfx": "chime" | "reject" | "pop" | "complete" }]` inside scenes to sync sound effects with animated moments (`at` is fractional scene progress `0.0` to `1.0`).

### 3. Author `concepts/<slug>/scene.js`
Export `renderScene(ctxObj)`:
```js
export function renderScene({
  ctx,       // 2D Canvas context (logical 1216 x 486, landscape 16:9)
  width,     // 1216
  height,    // 486
  scene,     // { id, index, start, end, duration, title, tag }
  localTime, // seconds elapsed in current scene
  progress,  // 0..1 progress in current scene
  totalTime, // seconds elapsed globally
  widgets,   // helpers from engine/widgets.js
  overlay,   // optional HTML overlay container
}) { ... }
```
**Visual Craft Rules:**
- Every scene MUST draw a live simulation or animated diagram — never plain text bullet lists.
- Use `widgets` (`drawGraph`, `drawArray`, `drawCodeCard`, `drawComplexityCards`, `drawBadge`, `drawRoundedRect`, `easeOutCubic`, `easeOutBack`, `lerp`, `COLORS`) for consistent dark-mode polish.
- Keep all visuals inside `1216 x 486` (prefer a clean two-column layout: diagram on left, state/queue/code on right) with generous padding (`>= 24px`).

### 4. Build the 1080p MKV Short
Run:
```powershell
node scripts/build.mjs concepts/<slug>
```
If `.venv` or `node_modules` is missing, install them first (`npm install` and `python -m venv .venv; .\.venv\Scripts\python -m pip install edge-tts`).

### 5. Verify Before Finishing
Run `ffprobe` on `tutorials/<slug>.mkv` to verify:
- Resolution is `1920x1080`
- Format is `matroska`
- Both video (`h264`) and audio (`aac`) streams exist with matching duration.
