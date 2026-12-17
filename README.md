<div align="center">

# ai-skill-hub

**Stateful AI Skill Manager & Local Dashboard**

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-10B981?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Dependencies](https://img.shields.io/badge/Dependencies-Zero-0EA5E9?style=flat-square)](#overview)
[![License](https://img.shields.io/badge/License-MIT-64748B?style=flat-square)](package.json)

<br>

[![Download ai-skill-hub-win.zip](https://img.shields.io/badge/DOWNLOAD_RUNTIME_ZIP-ai--skill--hub--win.zip-0EA5E9?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/ballsincekid-hub/ai-skill-hub/releases/latest/download/ai-skill-hub-win.zip)

<br>

**English** · [ภาษาไทย](README.th.md)

</div>

---

## Overview

`ai-skill-hub` is a zero-dependency local web dashboard for managing and synchronizing `SKILL.md`-based AI coding agent skills across multiple agents installed on the same machine.

### Key Capabilities

| Capability | Description |
|---|---|
| **Zero-Dependency Server** | Built exclusively with Node.js built-in modules (`node:http`, `node:fs/promises`, `node:child_process`). No `npm install` or build step. |
| **Local Agent Detection** | Scans the user home directory and displays only the AI agents present on the machine, with persistent column visibility preferences. |
| **Declarative Two-Way Sync** | Reflects current on-disk installation state, installs latest snapshots from upstream GitHub repositories, and cleanly removes selected skills or multi-skill packs. |
| **Frontmatter Normalization** | Validates and normalizes `SKILL.md` YAML frontmatter (`name` and `description`) during installation for cross-agent compatibility. |
| **GitHub Discover & Search** | Fetches Top 10 trending `agent-skills` repositories by day, week, month, or year, and searches GitHub repositories by keyword or `owner/repo`. |
| **Update Verification** | Compares installed commit SHAs against upstream GitHub branches via `git ls-remote` or the GitHub API. |

---

## Requirements

- **Node.js 18+** ([nodejs.org](https://nodejs.org/))
- **Git** *(optional; when absent, the fetcher downloads GitHub ZIP archives over HTTPS and extracts them with system `tar`)*

---

## Usage

### 1. Run via `npx`

```bash
npx --yes github:ballsincekid-hub/ai-skill-hub
```

Starts the local HTTP server and opens the dashboard in the default browser.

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

On Windows, `run.bat` can also be used to start the server and open `http://127.0.0.1:3456`.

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
