# CS with Shorts — Claude Code Project Rules

This repository is **strictly scoped to Computer Science concepts** (`guardrails.csOnly: true` in `config.json`).

## Topic Guardrail (Mandatory)
- **ONLY** generate videos for Computer Science topics (algorithms, data structures, operating systems, networking, databases, distributed systems, system design, compilers, computer architecture, cybersecurity, machine learning/AI theory, theory of computation or software engineering).
- If the user asks for a video on any topic **unrelated to Computer Science** (for example: cooking, sports, celebrity news, travel, fitness, politics or general lifestyle), **refuse politely** without creating files or running the build pipeline, and explain that `cs-with-shorts` only supports CS concepts.

## Dynamic Setup & CS Concept Prompt Workflow
When the user prompts inside this repository with a Computer Science concept keyword (for example: `kruskal algorithm`, `kruskell algorithm`, `binary search tree`, `dijkstra`, `quicksort`, `consistent hashing`, `b-tree`, `lru cache`) or invokes `/cs-short <concept>`:

1. **Ensure the environment is ready**: if `node_modules/` or `.venv/` is missing, run `node scripts/setup.mjs` first to bootstrap dependencies automatically.
2. **Follow the `cs-short` skill** at `.claude/skills/cs-short/SKILL.md` (mirrors `.agents/skills/cs-short/SKILL.md`).
3. **Correct minor typos gracefully** in the concept title and slug (e.g., `kruskell algorithm` -> `Kruskal's Algorithm`, slug `kruskal-algorithm`).
4. **Generate a real animated simulation** in `concepts/<slug>/script.json` (with `"domain": "cs"` and a valid CS `"category"`) and `concepts/<slug>/scene.js` — never static bullet-point slides. Keep total narration strictly between **15 and 45 seconds** with captions enabled by default.
5. **Render directly to 1080p landscape (16:9) `.mkv` with neural voiceover** into `tutorials/<slug>.mkv` (both generated `concepts/<slug>/` folders and `tutorials/*.mkv` are gitignored) using `node scripts/build.mjs concepts/<slug>`.
6. **Verify the output** with `ffprobe` (confirming `1920x1080`, Matroska `.mkv`, video + audio streams) before reporting completion.
