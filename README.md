<div align="center">

# ai-skill-hub

**Stateful AI Skill Manager & Local Dashboard for syncing curated AI coding agent skills across your machine.**

English | [ภาษาไทย](README.th.md)

</div>

---

## Overview

If you use multiple AI coding agents on the same machine (Antigravity / Gemini, Claude Code, Codex, Cursor, GitHub Copilot, Windsurf, OpenCode), keeping your favorite skills in sync across all of them manually is tedious.

**`ai-skill-hub`** solves this with a zero-dependency local web dashboard. Clone the repository, double-click `run.bat` (or run `npm start`), and manage your curated skill catalog from a single **Precision HUD Matrix**:

- **Zero-Dependency & Instant Launch:** Built purely with Node.js built-in modules (`node:http`, `node:fs`, `node:child_process`). No `npm install` or build step required.
- **Real Local Detection:** Automatically scans your home directory and displays only the AI agents actually installed on your machine.
- **Declarative Two-Way Sync:**
  - Pre-checks skills that are already installed on disk.
  - Check to install the latest version directly from each skill's upstream GitHub repository.
  - Uncheck to cleanly uninstall (including multi-skill packs like `superpowers` or `ui-ux-pro-max`) without leaving orphaned files or touching unrelated skills.
- **Frontmatter Compatibility Normalizer:** Automatically ensures `SKILL.md` YAML frontmatter includes valid `name` and `description` fields for cross-agent compatibility.
- **GitHub Discover (Trending Top 10 & Search):** Browse top 10 trending AI agent skills on GitHub by Day / Week / Month / Year, or search all of GitHub by keyword or `owner/repo` (`topic:agent-skills` + `topic:skills`), then add to your catalog or install immediately.
- **Update Checker:** Compare installed commit SHAs against upstream GitHub branches with one click.

---

## Supported AI Agents

| Agent | Detection Path | Global Skills Directory |
|---|---|---|
| **Antigravity / Gemini** | `~/.gemini/config` or `~/.gemini` | `~/.gemini/config/skills` (plus `plugins/` for packs) |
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

## Prerequisites

- **Node.js 18+** ([Download Node.js](https://nodejs.org/))
- **Git** (recommended for fast shallow clones; falls back automatically to HTTPS ZIP + Windows `tar` if Git is not installed)

---

## Quick Start

All methods launch the exact same **Precision HUD Dashboard** locally on your machine:

### Option 1: One-Line Run via `npx` (No Clone, No ZIP)
```bash
npx --yes github:ballsincekid-hub/ai-skill-hub
```
Starts the local server and opens your browser automatically.

### Option 2: Download Runtime ZIP (No Git, Windows One-Click)
1. [**Download `ai-skill-hub-win.zip` (Latest Runtime)**](https://github.com/ballsincekid-hub/ai-skill-hub/releases/latest/download/ai-skill-hub-win.zip) *(contains only runtime files — excludes `docs/`, `tests/`, and `.agents/`)*
2. Extract the ZIP folder.
3. Double-click **`run.bat`** — it starts the local server and opens your browser automatically.

### Option 3: Git Clone (Recommended for Contributors / Curators)
```bash
git clone https://github.com/ballsincekid-hub/ai-skill-hub.git
cd ai-skill-hub
```
- **Windows:** Double-click **`run.bat`**
- **CLI / Cross-platform:** `npm start` (then open `http://127.0.0.1:3456`)

---

## Project Structure

```text
ai-skill-hub/
├── run.bat                         # One-click Windows launcher
├── catalog.json                    # Curated skill categories & upstream GitHub sources
├── package.json                    # Project metadata & scripts (zero dependencies)
├── src/
│   ├── server.js                   # Local HTTP server & JSON API
│   ├── agents.js                   # Global AI agent detector
│   ├── catalog.js                  # Catalog loader & validator
│   ├── github-fetcher.js           # Upstream GitHub fetch & SHA checker
│   ├── trending.js                 # GitHub Trending Top 10, search & repo classifier
│   ├── installer.js                # Atomic install, frontmatter normalizer, uninstall
│   └── public/                     # Precision HUD web dashboard (Vanilla HTML/CSS/JS)
├── .agents/skills/add-hub-skill/   # Project skill for adding new skills to catalog.json
└── tests/                          # Automated unit & integration tests
```

---

## Adding New Skills to the Catalog

This repository includes a built-in project skill at [`.agents/skills/add-hub-skill/SKILL.md`](.agents/skills/add-hub-skill/SKILL.md). When opening this repo in an AI coding agent, simply paste a GitHub skill URL and ask it to add the skill to `catalog.json`, then commit and push.

---

## Running Tests

```bash
npm test
```
