# Project Guidelines (`ai-skill-hub`)

## Architecture & Runtime Rules
- **Zero Dependencies:** Use only Node.js built-in modules (`node:http`, `node:fs`, `node:fs/promises`, `node:child_process`, `node:os`, `node:path`). Do not add external `npm` dependencies.
- **Node.js 18+ ESM:** The project uses `"type": "module"`.
- **Windows Launcher (`run.bat`):** Keep `run.bat` in pure ASCII with CRLF (`\r\n`) line endings so Windows `cmd.exe` parses it reliably.

## Packaging & Releases
- **Runtime ZIP:** `.github/workflows/release.yml` automatically runs `npm test` and packages runtime files (`src/`, `catalog.json`, `package.json`, `run.bat`, `README.md`, `README.th.md`) into `ai-skill-hub-win.zip` on every push to `main`.
- **`npx` Distribution:** `package.json` `"files"` controls what `npx` downloads.
- If you add a new root-level file or directory required at runtime, add it to **both** `.github/workflows/release.yml` and `package.json` `"files"`.

## Security & Quality Requirements
- **Frontend (`src/public/app.js`):** Escape all dynamic/external strings with `escapeHtml()` and validate repository links with `safeGitHubUrl()` before inserting into `innerHTML`.
- **Backend (`src/server.js`):** Keep `Host` (`127.0.0.1` / `localhost` / `[::1]`), `Origin`, and `Content-Type: application/json` checks on `POST` routes. Validate GitHub URLs (`parseGitHubRepo`), branch names (`validateBranchName`), and skill IDs (`assertSafeSkillId`).
- **Filesystem (`src/installer.js`):** Use `resolveInside()` for path-boundary enforcement and `node:fs/promises` (`fsp.cp`, `fsp.rm`, `fsp.rename`) to keep the event loop non-blocking.

## Verification
- Run `npm test` (`node --test tests/*.test.js`) and ensure all tests pass before committing or pushing.
- Use `.agents/skills/add-hub-skill/SKILL.md` when adding new skills to `catalog.json`.
