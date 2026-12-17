<div align="center">

# ai-skill-hub

**Stateful AI Skill Manager & Local Dashboard**

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-10B981?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Dependencies](https://img.shields.io/badge/Dependencies-Zero-0EA5E9?style=flat-square)](#overview)
[![License](https://img.shields.io/badge/License-MIT-64748B?style=flat-square)](LICENSE)

<br>

[![Download ai-skill-hub-win.zip](https://img.shields.io/badge/DOWNLOAD_RUNTIME_ZIP-ai--skill--hub--win.zip-0EA5E9?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/ballsincekid-hub/ai-skill-hub/releases/latest/download/ai-skill-hub-win.zip)

<br>

**English** · [ภาษาไทย](README.th.md)

<br><br>

<img src="docs/assets/dashboard-preview.png" alt="ai-skill-hub Precision HUD Dashboard" width="100%" />

</div>

---

## Overview

`ai-skill-hub` is a zero-dependency local web dashboard for managing and synchronizing `SKILL.md`-based AI coding agent skills across multiple agents installed on the same machine.

It scans global agent directories on your machine, compares them against a curated catalog (`catalog.json`), and lets you install, update, or cleanly uninstall skills across multiple AI tools from a single **Precision HUD** interface.

---

## Requirements

- **Node.js 18+** ([nodejs.org](https://nodejs.org/))
- **Git** *(optional; when absent, the fetcher downloads GitHub ZIP archives over HTTPS and extracts them using the system `tar` command)*

---

## Usage

### 1. Run via `npx`

```bash
npx --yes github:ballsincekid-hub/ai-skill-hub
```

Starts the local HTTP server and opens the dashboard in the default browser. Pass `--no-open` to start the server without opening a browser tab, or set `PORT=<number>` to specify a port.

### 2. Run from Runtime ZIP (Windows)

> **[Download `ai-skill-hub-win.zip` (Latest Release)](https://github.com/ballsincekid-hub/ai-skill-hub/releases/latest/download/ai-skill-hub-win.zip)** — *Runtime files only; excludes `docs/`, `tests/`, and `.agents/`.*

1. Extract the archive.
2. Run `run.bat`.

### 3. Run from Source

```bash
git clone https://github.com/ballsincekid-hub/ai-skill-hub.git
cd ai-skill-hub
npm start
```

On Windows, `run.bat` can also be used to start the server and open `http://127.0.0.1:3456` (if port `3456` is occupied, a free port is selected automatically).

---

## Dashboard Guide

### Tab 1: Manage Skills (`Catalog`)

- **Detected Agents & Visibility Filter:** The top HUD displays each AI agent detected on your machine along with its global skills path. Click **`⚙ Select Visible Agents`** to choose which agents appear in the matrix; preferences are saved to `~/.ai-skill-hub-prefs.json` and persist across restarts.
- **Matrix Cell States:**
  - **Solid `✓`** — Currently installed on disk.
  - **Green `+`** — Queued for installation (fetches latest snapshot from GitHub on Save).
  - **Red `−`** — Queued for removal (cleanly deletes managed files on Save).
  - **Dashed `✓` (`Installed via Plugin`)** — Detected in the agent's built-in plugin marketplace (Claude/Codex). Clicking opens a dialog with details and an option to install into `skills/` instead.
- **Bulk Actions & Filtering:** Search by skill name or description, filter by category, collapse or expand category groups, or toggle an entire row (all visible AIs), column (one AI), or category at once.
- **GitHub Stars & Update Checker:** Displays cached GitHub star counts (`15m` cache) next to each skill. Click **`⚡ Check Updates`** to compare installed commit SHAs against upstream GitHub branches.
- **Theme Toggle:** Switch between Dark and Light themes from the top bar (saved in browser `localStorage`).

### Tab 2: Search GitHub (`Discover`)

- **Global Skill Search:** Search GitHub repositories by keyword (`topic:agent-skills` and `topic:skills`) or enter an exact `owner/repo` slug (e.g., `obra/superpowers`).
- **Trending Top 10:** View the highest-starred `agent-skills` repositories created within the last **Day (24h)**, **Week (7d)**, **Month (30d)**, or **Year (365d)**.
- **Actions:**
  - **`+ Add to Catalog`** — Inspects the repository tree via GitHub API, classifies its structure (`single`, `per-agent`, or `pack`), and adds it to `catalog.json`.
  - **`Install to All AIs`** — Fetches and installs the skill directly to all detected agents on the machine.

---

## Included Curated Catalog (17 Skills)

<details>
<summary>View all 17 curated skills grouped by category</summary>

| Category | Skills |
|---|---|
| **Core Engineering & Workflow** | `superpowers` (`obra/superpowers`), `mattpocock-skills` (`mattpocock/skills`), `ponytail` (`DietrichGebert/ponytail`), `gstack` (`garrytan/gstack`), `anthropics-skills` (`anthropics/skills`), `vercel-agent-skills` (`vercel-labs/agent-skills`) |
| **UI/UX, Frontend & Diagrams** | `impeccable` (`pbakaus/impeccable`), `ui-ux-pro-max` (`nextlevelbuilder/ui-ux-pro-max-skill`), `taste-skill` (`Leonxlnx/taste-skill`), `open-pencil` (`open-pencil/open-pencil`), `diagram-design` (`cathrynlavery/diagram-design`) |
| **Codebase, Architecture & Research** | `archify` (`tt-a1i/archify`), `understand-anything` (`KnowifyLab/Understand-Anything`), `rea` (`morluto/rea`), `last30days-skill` (`mvanhorn/last30days-skill`) |
| **Testing & Integrations** | `mobile-agent-testers` (`pierridotite/mobile-agent-testers`), `aipass-bridge-coordinator` (`Naovaf1/aipass-bridge-coordinator`) |

</details>

---

## Supported AI Agents

| Agent | Detection Path | Global Skills Directory |
|---|---|---|
| **Antigravity / Gemini** | `~/.gemini/config` or `~/.gemini` | `~/.gemini/config/skills` *(and `plugins/` for packs)* |
| **Claude Code** | `~/.claude` | `~/.claude/skills` |
| **Codex** | `~/.codex` | `~/.codex/skills` |
| **Cursor** | `~/.cursor` | `~/.cursor/skills` |
| **GitHub Copilot** | `~/.copilot` | `~/.copilot/skills` |
| **Windsurf** | `~/.codeium/windsurf` | `~/.codeium/windsurf/skills` |
| **OpenCode** | `~/.config/opencode` | `~/.config/opencode/skills` |
| **ZCode (Z.ai)** | `~/.zcode` | `~/.zcode/skills` |
| **OpenClaw** | `~/.openclaw` | `~/.openclaw/skills` |
| **Cline / Roo Code / Kiro / Trae / Amp / Goose / Augment / Continue / Factory Droid** | `~/.cline`, `~/.roo`, `~/.kiro`, `~/.trae`, `~/.config/amp`, `~/.config/goose`, `~/.augment`, `~/.continue`, `~/.factory` | `<detectPath>/skills` |

---

## Technical Details & Safety

- **Atomic Non-Blocking Installs:** Repositories are cloned/extracted to `os.tmpdir()` once per sync, staged next to the target directory using `node:fs/promises`, normalized, and swapped atomically (with retry/copy fallback on Windows `EPERM`/`EBUSY` directory locks).
- **Frontmatter Normalization:** Ensures every installed `SKILL.md` contains valid YAML frontmatter (`name` matching the skill folder and a non-empty `description`, preserving multiline YAML scalars).
- **Clean Pack Uninstallation:** Tracks installed paths in `<skillsDir>/.ai-skill-hub.json` alongside `knownPackSkills` in `catalog.json` so multi-skill packs are removed cleanly without touching unrelated user skills.
- **Local Server Security:** Enforces `127.0.0.1` / `localhost` / `[::1]` `Host` headers, same-origin `POST` checks, `Content-Type: application/json`, path-boundary validation (`resolveInside`), and HTML/URL escaping in the UI.

---

## Project Structure

```text
ai-skill-hub/
├── run.bat                         # Windows launcher
├── catalog.json                    # Curated skill categories and upstream sources
├── package.json                    # Package metadata, bin entry, and file whitelist
├── AGENTS.md                       # Repository engineering and release guidelines
├── src/
│   ├── server.js                   # Local HTTP server and JSON API
│   ├── agents.js                   # Global AI agent detector
│   ├── catalog.js                  # Catalog loader and schema validator
│   ├── github-fetcher.js           # Upstream GitHub fetch and commit SHA checker
│   ├── trending.js                 # GitHub Trending, search, and repo classifier
│   ├── installer.js                # Async atomic installer, normalizer, uninstaller
│   └── public/                     # Precision HUD web dashboard (Vanilla HTML/CSS/JS)
├── .agents/skills/add-hub-skill/   # Project skill for adding entries to catalog.json
├── .github/workflows/release.yml   # Automated runtime ZIP build and release workflow
└── tests/                          # Automated unit and integration tests
```

---

## Testing

```bash
npm test
```

---

## Disclaimer

- The skills listed in `catalog.json` belong to their respective authors and are governed by the licenses in their own repositories. This project only lists them and fetches them directly from GitHub onto your machine; it does not host or redistribute their files.
- Agent names and logos are trademarks of their respective owners, used only to identify compatible tools. This project is not affiliated with or endorsed by them.
- Skills are instructions that your AI agent will follow. Review a skill before installing it. The software is provided "as is", without warranty (see [LICENSE](LICENSE)).
