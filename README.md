# CS with Shorts

Generate concise **15–45 second**, animated **1080p landscape 16:9 Shorts (`.mkv`)** with neural voiceover, word-synced captions (on by default) and step-by-step simulations for Computer Science interview concepts — directly from a single keyword prompt in Antigravity (`agy`).

Inspired by [petergyang/video-explainer](https://github.com/petergyang/video-explainer), tailored specifically for rapid CS interview revision.

---

## Prerequisites

- **Node.js 20+**
- **Python 3.10+**
- **FFmpeg** (with `ffprobe`) on `PATH`
- **Google Chrome** or **Microsoft Edge** installed locally
- **Antigravity (`agy`)** for prompt-to-video generation

---

## Step-by-Step Setup (First Time)

1. **Clone the repository and enter the directory:**
   ```powershell
   git clone <your-repo-url>
   cd cs-with-shorts
   ```
   *(The `concepts/` and `tutorials/` folders are pre-created via `.gitkeep` so everything is ready out of the box.)*

2. **Install Node.js dependencies:**
   ```powershell
   npm install
   ```

3. **Create the Python virtual environment and install `edge-tts`:**
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\python -m pip install edge-tts
   ```

4. **Test the pipeline with the bundled Kruskal's Algorithm example:**
   ```powershell
   node scripts/build.mjs concepts/kruskal-algorithm
   ```
   When it finishes, play your generated 1080p Short:
   ```powershell
   start tutorials\kruskal-algorithm.mkv
   ```

---

## Generating a Video for Any Keyword (Step by Step)

### Option A — Prompt Antigravity Directly (Recommended)

Open `cs-with-shorts` in Antigravity (IDE chat or `agy` CLI) and send any CS keyword:

```powershell
cd cs-with-shorts
agy "binary search tree"
```

*(Or simply type `binary search tree` inside the Antigravity chat while this workspace is open.)*

**What happens automatically:**
1. Antigravity reads `AGENTS.md` and activates `.agents/skills/cs-short/SKILL.md`.
2. It creates a dedicated concept folder `concepts/binary-search-tree/` containing:
   - `script.json` — the spoken narration (15–45 seconds) and sound cues for that topic.
   - `scene.js` — the custom animated Canvas simulation for that topic.
3. It runs `node scripts/build.mjs concepts/binary-search-tree`:
   - `scripts/tts.py` generates neural voiceover + word-level timestamps and enforces the **15–45s** duration window.
   - `scripts/sfx.py` synthesizes subtle transition and step sound effects.
   - `scripts/render.mjs` renders every frame at `1920x1080` (16:9, 30 fps) with captions enabled by default and encodes `tutorials/binary-search-tree.mkv`.
4. Both `concepts/<new-slug>/` and `tutorials/*.mkv` are **gitignored**, so generating new videos never clutters `git status`.

### Option B — Re-render or Customize via CLI

If you edit an existing concept's `script.json`, `scene.js` or `config.json`, re-render anytime:

```powershell
node scripts/build.mjs concepts/<slug>
```

Or specify a custom output path:

```powershell
node scripts/build.mjs concepts/<slug> --out tutorials/my-review.mkv
```

---

## Configuration (`config.json`)

Default settings in `config.json`:
- **Resolution & Container**: `1920x1080` (1080p landscape 16:9), 30 fps, H.264 + AAC inside `.mkv`
- **Topic Guardrail**: `guardrails.csOnly: true` — rejects any topic unrelated to Computer Science (enforced in both `AGENTS.md` and `scripts/build.mjs`)
- **Duration Bounds**: `minDurationSec: 15`, `maxDurationSec: 45`
- **Captions**: `showCaptions: true` (word-synced karaoke captions on by default)
- **Voice**: `en-US-AndrewMultilingualNeural` via `edge-tts` (change `voice.name` or `voice.rate` anytime)

---

## Project Structure

```text
cs-with-shorts/
├── AGENTS.md                     # Auto-trigger rule for Antigravity prompts
├── .agents/skills/cs-short/      # Antigravity skill defining the video workflow
├── config.json                   # Video (720p MKV, 15-45s), voice and caption defaults
├── scripts/
│   ├── tts.py                    # Neural voiceover, word timestamps & 15-45s duration guard
│   ├── sfx.py                    # Subtle procedural UI/step sound effects
│   ├── render.mjs                # Deterministic headless Chrome -> FFmpeg MKV renderer
│   └── build.mjs                 # End-to-end orchestrator (script -> TTS -> SFX -> MKV)
├── engine/
│   ├── stage.html                # Landscape 1280x720 (16:9) stage shell
│   ├── stage.css                 # Dark-mode CS aesthetic, typography and captions
│   ├── stage.js                  # Timeline engine, easing and word-synced captions
│   └── widgets.js                # Reusable CS visuals (graphs, arrays, code, complexity)
├── concepts/
│   ├── .gitkeep                  # Ensures concepts/ exists on fresh clone
│   └── kruskal-algorithm/        # Bundled reference example (new concepts are gitignored)
└── tutorials/
    └── .gitkeep                  # Ensures tutorials/ exists on fresh clone (*.mkv gitignored)
```
