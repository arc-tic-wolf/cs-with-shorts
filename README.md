# CS with Shorts

Generate concise **15–45 second**, animated **1080p landscape 16:9 Shorts (`.mkv`)** with neural voiceover, word-synced captions (on by default) and step-by-step simulations for Computer Science interview concepts — directly from a single keyword prompt in **Antigravity (`agy`)**, **Claude Code (`claude`)** or **OpenAI Codex (`codex`)**.

Inspired by [petergyang/video-explainer](https://github.com/petergyang/video-explainer), tailored specifically for rapid CS interview revision.

---

## Prerequisites

- **Node.js 20+**
- **Python 3.10+**
- **FFmpeg** (with `ffprobe`) on `PATH`
- **Google Chrome** or **Microsoft Edge** installed locally
- Any supported coding agent: **Antigravity (`agy`)**, **Claude Code (`claude`)** or **Codex (`codex`)**

---

## Dynamic One-Command Setup (First Time)

1. **Clone the repository and enter the directory:**
   ```bash
   git clone <your-repo-url>
   cd cs-with-shorts
   ```
   *(The `concepts/` and `tutorials/` folders are pre-created via `.gitkeep` so everything is ready out of the box.)*

2. **Run the cross-platform dynamic setup script:**
   ```bash
   node scripts/setup.mjs
   ```
   *(Or `npm run setup` — works on Windows, macOS and Linux. It checks FFmpeg and Chrome/Edge, installs `node_modules`, creates `.venv` and installs `edge-tts` automatically. Even if you skip this step, Antigravity, Claude Code and Codex are all instructed to run `node scripts/setup.mjs` automatically on first use.)*

3. **Test the pipeline with the bundled Kruskal's Algorithm example:**
   ```bash
   node scripts/build.mjs concepts/kruskal-algorithm
   ```
   Play your generated 1080p Short:
   - **Windows**: `start tutorials\kruskal-algorithm.mkv`
   - **macOS**: `open tutorials/kruskal-algorithm.mkv`
   - **Linux**: `xdg-open tutorials/kruskal-algorithm.mkv`

---

## Generating a Video for Any CS Keyword

Open `cs-with-shorts` with your preferred AI coding agent and pass any CS concept keyword:

### 1. Antigravity (`agy`)
Automatically loads `AGENTS.md` and `.agents/skills/cs-short/SKILL.md`.
```bash
cd cs-with-shorts
agy "binary search tree"
```
*(Or simply type `binary search tree` inside the Antigravity chat while this workspace is open.)*

### 2. Claude Code (`claude`)
Automatically loads `CLAUDE.md` and `.claude/skills/cs-short/SKILL.md`.
```bash
cd cs-with-shorts
claude "binary search tree"
```
*(Inside an interactive `claude` session, you can also run `/cs-short binary search tree` or just type `binary search tree`.)*

### 3. OpenAI Codex (`codex`)
Automatically loads `AGENTS.md` and `.agents/skills/cs-short/SKILL.md`.
```bash
cd cs-with-shorts
codex "binary search tree"
```

### What Happens Automatically
1. The agent verifies the topic is Computer Science (`guardrails.csOnly: true` — unrelated topics are politely refused).
2. If `node_modules/` or `.venv/` is missing, it runs `node scripts/setup.mjs` automatically.
3. It creates a dedicated concept folder `concepts/binary-search-tree/` containing:
   - `script.json` — spoken narration (**15–45 seconds**), `"domain": "cs"`, valid CS `"category"` and sound cues.
   - `scene.js` — custom animated Canvas simulation for that topic.
4. It runs `node scripts/build.mjs concepts/binary-search-tree`:
   - `scripts/build.mjs` enforces the `csOnly` guardrail flag.
   - `scripts/tts.py` generates neural voiceover + word-level timestamps and enforces the **15–45s** duration window.
   - `scripts/sfx.py` synthesizes subtle transition and step sound effects.
   - `scripts/render.mjs` renders every frame at `1920x1080` (16:9, 30 fps) with captions enabled by default and encodes `tutorials/binary-search-tree.mkv`.
5. Both `concepts/<new-slug>/` and `tutorials/*.mkv` are **gitignored**, so generating new videos never clutters `git status`.

---

## Manual CLI Usage (Re-render or Customize)

If you edit an existing concept's `script.json`, `scene.js` or `config.json`, re-render anytime:

```bash
node scripts/build.mjs concepts/<slug>
```

Or specify a custom output path:

```bash
node scripts/build.mjs concepts/<slug> --out tutorials/my-review.mkv
```

---

## Configuration (`config.json`)

Default settings in `config.json`:
- **Resolution & Container**: `1920x1080` (1080p landscape 16:9), 30 fps, H.264 + AAC inside `.mkv`
- **Topic Guardrail**: `guardrails.csOnly: true` — rejects any topic unrelated to Computer Science (enforced in `AGENTS.md`, `CLAUDE.md` and `scripts/build.mjs`)
- **Duration Bounds**: `minDurationSec: 15`, `maxDurationSec: 45`
- **Captions**: `showCaptions: true` (word-synced karaoke captions on by default)
- **Voice**: `en-US-AndrewMultilingualNeural` via `edge-tts` (change `voice.name` or `voice.rate` anytime)

---

## Project Structure

```text
cs-with-shorts/
├── AGENTS.md                     # Auto-trigger rule for Antigravity & Codex
├── CLAUDE.md                     # Auto-trigger rule for Claude Code
├── .agents/skills/cs-short/      # Skill for Antigravity & Codex
├── .claude/skills/cs-short/      # Skill for Claude Code (/cs-short)
├── config.json                   # Video (1080p MKV, 15-45s), guardrails, voice & captions
├── scripts/
│   ├── setup.mjs                 # Dynamic cross-platform setup bootstrapper
│   ├── tts.py                    # Neural voiceover, word timestamps & 15-45s duration guard
│   ├── sfx.py                    # Subtle procedural UI/step sound effects
│   ├── render.mjs                # Deterministic headless Chrome -> FFmpeg MKV renderer
│   └── build.mjs                 # End-to-end orchestrator + csOnly guardrail check
├── engine/
│   ├── stage.html                # Landscape 16:9 stage shell
│   ├── stage.css                 # Dark-mode CS aesthetic, typography and captions
│   ├── stage.js                  # Timeline engine, easing and word-synced captions
│   └── widgets.js                # Reusable CS visuals (graphs, arrays, code, complexity)
├── concepts/
│   ├── .gitkeep                  # Ensures concepts/ exists on fresh clone
│   └── kruskal-algorithm/        # Bundled reference example (new concepts are gitignored)
└── tutorials/
    └── .gitkeep                  # Ensures tutorials/ exists on fresh clone (*.mkv gitignored)
```
