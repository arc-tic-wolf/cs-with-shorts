# CS with Shorts — Workspace Agent Rules

When the user prompts inside this repository with a Computer Science concept, algorithm, data structure, OS, networking or system design keyword (for example: `kruskal algorithm`, `kruskell algorithm`, `dijkstra`, `quicksort`, `consistent hashing`, `b-tree`, `lru cache`):

1. **Automatically activate the `cs-short` skill** at `.agents/skills/cs-short/SKILL.md` and follow its full workflow.
2. **Correct minor typos gracefully** in the concept title and slug (e.g., `kruskell algorithm` -> `Kruskal's Algorithm`, slug `kruskal-algorithm`).
3. **Generate a real animated simulation** in `concepts/<slug>/script.json` and `concepts/<slug>/scene.js` — never static bullet-point slides.
4. **Render directly to 720p vertical `.mkv` with neural voiceover** into `tutorials/<slug>.mkv` (which is gitignored) using `node scripts/build.mjs concepts/<slug>`.
5. **Verify the output** with `ffprobe` (confirming `720x1280`, Matroska `.mkv`, video + audio streams) before reporting completion.
