---
name: cs-short
description: >-
  Generate a concise 15-45 second 1080p landscape 16:9 (.mkv) CS interview explainer Short
  with neural voiceover, word-synced captions (on by default) and a live animated simulation inside tutorials/.
---

# CS Short Video Generator Skill (Claude Code)

Use this skill whenever the user wants a concise animated CS concept Short (e.g., `/cs-short binary search tree` or `"kruskal algorithm"`, `"dijkstra"`, `"consistent hashing"`).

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

### 0. Dynamic Environment Bootstrap
If `node_modules/` or `.venv/` is missing, run:
```bash
node scripts/setup.mjs
```

### 1. Plan the Concept Simulation (5–6 Scenes)
Design a tight, visual arc tailored to technical interview recall:
1. **Hook / Problem** (4–6s): What problem does this solve? Show the concrete data structure or system immediately.
2. **Core Idea / Setup** (5–7s): Show the key invariant, sorting step or auxiliary data structure.
3. **Simulation Step 1** (6–8s): Animate the first 1–2 concrete transitions on a small clean example (4–6 nodes or 5–7 elements).
4. **Edge Case / Key Twist** (6–8s): Animate the crucial interview gotcha (e.g., cycle detection, collision, rebalance, cache eviction).
5. **Completion / Result** (5–7s): Finish the simulation and highlight the final valid state.
6. **Complexity & Interview Takeaway** (5–7s): Show 4–5 lines of crisp pseudocode + Time & Space Big-O cards.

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
      "pauseAfter": 0.25,
      "narration": "Short, natural, spoken sentence of 12-20 words. Spell out symbols like O of E log E so TTS reads them naturally."
    }
  ]
}
```

### 3. Author `concepts/<slug>/scene.js`
Export `renderScene({ ctx, width, height, scene, localTime, progress, totalTime, widgets, overlay })` targeting the `1216 x 486` logical landscape canvas (prefer a clean two-column layout: diagram on left, state/queue/code on right, using `widgets` from `engine/widgets.js`). Never render plain bullet-point slides.

### 4. Build the 1080p MKV Short
```bash
node scripts/build.mjs concepts/<slug>
```

### 5. Verify Before Finishing
Run `ffprobe` on `tutorials/<slug>.mkv` to verify:
- Resolution is `1920x1080`
- Format is `matroska`
- Both video (`h264`) and audio (`aac`) streams exist with matching duration.
