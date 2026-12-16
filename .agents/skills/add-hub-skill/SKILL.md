---
name: add-hub-skill
description: "Analyze a GitHub skill repository URL and add it to catalog.json in ai-skill-hub, choosing the right strategy (single, per-agent, or pack) and running catalog tests."
---

# Add Hub Skill

Use this skill when the user provides a GitHub repository URL and asks to add it to `ai-skill-hub`'s curated `catalog.json`.

## Workflow

1. **Inspect the target GitHub repository** (e.g. via `git ls-remote` / temporary shallow clone into `os.tmpdir()` or GitHub tree API):
   - Determine the default branch (`main` or `master`).
   - Check the directory structure to classify the `strategy`:
     - **`single`**: One `SKILL.md` at the repo root or a single subpath (e.g. `skills/my-skill`).
     - **`per-agent`**: Separate directories per AI agent (e.g. `.gemini/skills/<id>`, `.claude/skills/<id>`, `.cursor/skills/<id>`, `.github/skills/<id>`, `.agents/skills/<id>`).
     - **`pack`**: A parent directory containing multiple skill folders, each with its own `SKILL.md` (e.g. `skills/*` or `.claude/skills/*`). Collect all sub-skill folder names into `knownPackSkills` and pick 1–2 primary ones for `detectMarkerSkills`.

2. **Choose Category & Write Concise Thai Description**:
   - Check `catalog.json` `categories` and pick an existing category id (or add a new category if the user requested one).
   - Write a clear, concise Thai `description` explaining what the skill does.

3. **Update `catalog.json` & Verify**:
   - Append the new skill entry to `catalog.json` (ensure unique `id`).
   - Run `npm test` to verify `catalog.json` passes schema and validation checks.
   - Clean up any temporary clone directory.
