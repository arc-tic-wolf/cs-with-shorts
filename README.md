# CS with Shorts

Generate concise, animated **720p vertical Shorts (`.mkv`)** with neural voiceover and step-by-step simulations for Computer Science interview concepts — directly from a single prompt in Antigravity (`agy`).

Inspired by [petergyang/video-explainer](https://github.com/petergyang/video-explainer), tailored specifically for rapid CS interview revision.

## How It Works

Open this repository in Antigravity (`agy`) and prompt with any CS concept:

```text
kruskal algorithm
```

or

```text
consistent hashing
```

Antigravity automatically:
1. Breaks the concept into a tight 40–60 second interview-focused script (Hook → Visual Intuition → Step-by-Step Simulation → Complexity & Takeaway).
2. Synthesizes a clear neural voiceover with word-level timestamps (`edge-tts`).
3. Builds an interactive HTML5/Canvas/SVG simulation scene timed to the exact spoken words.
4. Renders every frame deterministically at `720x1280` (30 fps) via headless Chrome and encodes the final video + audio + subtle SFX into `tutorials/<concept-slug>.mkv`.

> All generated videos live inside `tutorials/`, which is gitignored by default.

## Prerequisites

- **Node.js 20+**
- **Python 3.10+**
- **FFmpeg** on `PATH`
- **Google Chrome** or **Microsoft Edge** installed locally

## Setup

```powershell
npm install
python -m venv .venv
.\.venv\Scripts\python -m pip install edge-tts
```

## Project Structure

```text
cs-with-shorts/
├── AGENTS.md                     # Auto-trigger rule for Antigravity prompts
├── .agents/skills/cs-short/      # Antigravity skill defining the video workflow
├── config.json                   # Video (720p MKV), voice and theme defaults
├── scripts/
│   ├── tts.py                    # Neural voiceover + word-level timestamp extraction
│   ├── sfx.py                    # Subtle procedural UI/step sound effects
│   ├── render.mjs                # Deterministic headless Chrome -> FFmpeg MKV renderer
│   └── build.mjs                 # End-to-end orchestrator (script -> TTS -> SFX -> MKV)
├── engine/
│   ├── stage.html                # Vertical 720x1280 Shorts stage shell
│   ├── stage.css                 # Dark-mode CS aesthetic, typography and captions
│   ├── stage.js                  # Timeline engine, easing and word-synced captions
│   └── widgets.js                # Reusable CS visuals (graphs, arrays, code, badges)
├── concepts/                     # Reusable concept scene definitions
│   └── kruskal-algorithm/        # Example animated simulation
└── tutorials/                    # Output directory for generated .mkv files (gitignored)
```

## Manual CLI Usage

You can also render any concept folder directly:

```powershell
node scripts/build.mjs concepts/kruskal-algorithm
```

Output is saved to `tutorials/kruskal-algorithm.mkv`.
