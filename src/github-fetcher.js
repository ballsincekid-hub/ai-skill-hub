import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export function parseGitHubRepo(repoUrl) {
  const cleaned = repoUrl.replace(/\.git$/, '').replace(/\/+$/, '');
  const match = cleaned.match(/github\.com[:/]([^/]+)\/([^/]+)$/i);
  if (!match) {
    throw new Error(`Unsupported GitHub URL: ${repoUrl}`);
  }
  return { owner: match[1], repo: match[2] };
}

async function hasGit() {
  try {
    await execFileAsync('git', ['--version']);
    return true;
  } catch {
    return false;
  }
}

/**
 * Fetches the latest branch snapshot of a GitHub repo into a temporary directory.
 * Uses `git clone --depth 1` primarily, with HTTPS ZIP + `tar.exe` fallback if git is missing.
 */
export async function fetchRepoToTemp(repoUrl, branch, tempBaseDir) {
  fs.mkdirSync(tempBaseDir, { recursive: true });
  const targetDir = path.join(tempBaseDir, `repo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  if (await hasGit()) {
    await execFileAsync('git', ['clone', '--depth', '1', '--branch', branch, repoUrl, targetDir], {
      timeout: 60000
    });
    let commitSha = null;
    try {
      const { stdout } = await execFileAsync('git', ['-C', targetDir, 'rev-parse', 'HEAD']);
      commitSha = stdout.trim();
    } catch {
      commitSha = null;
    }
    return { repoDir: targetDir, commitSha };
  }

  // Fallback: codeload ZIP + Windows tar.exe
  const { owner, repo } = parseGitHubRepo(repoUrl);
  const zipUrl = `https://codeload.github.com/${owner}/${repo}/zip/refs/heads/${encodeURIComponent(branch)}`;
  const res = await fetch(zipUrl);
  if (!res.ok) {
    throw new Error(`Failed to download ZIP (${res.status}) from ${zipUrl}`);
  }

  const zipPath = `${targetDir}.zip`;
  const extractDir = `${targetDir}-extract`;
  fs.mkdirSync(extractDir, { recursive: true });
  const buffer = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(zipPath, buffer);

  await execFileAsync('tar', ['-xf', zipPath, '-C', extractDir], { timeout: 60000 });
  fs.rmSync(zipPath, { force: true });

  const entries = fs.readdirSync(extractDir, { withFileTypes: true }).filter((d) => d.isDirectory());
  if (entries.length === 0) {
    throw new Error('Extracted ZIP archive is empty.');
  }

  const repoDir = path.join(extractDir, entries[0].name);
  const commitSha = await getRemoteCommitSha(repoUrl, branch).catch(() => null);
  return { repoDir, commitSha };
}

/**
 * Gets the latest remote commit SHA for a branch via `git ls-remote` or GitHub API fallback.
 */
export async function getRemoteCommitSha(repoUrl, branch) {
  if (await hasGit()) {
    try {
      const { stdout } = await execFileAsync('git', ['ls-remote', repoUrl, `refs/heads/${branch}`], {
        timeout: 15000
      });
      const firstToken = stdout.trim().split(/\s+/)[0];
      if (firstToken && /^[0-9a-f]{40}$/i.test(firstToken)) {
        return firstToken;
      }
    } catch {
      // Fall through to GitHub API
    }
  }

  const { owner, repo } = parseGitHubRepo(repoUrl);
  const apiUrl = `https://api.github.com/repos/${owner}/${repo}/commits/${encodeURIComponent(branch)}`;
  const res = await fetch(apiUrl, {
    headers: {
      Accept: 'application/vnd.github.sha',
      'User-Agent': 'ai-skill-hub'
    }
  });
  if (!res.ok) {
    throw new Error(`GitHub API error (${res.status}) checking ${owner}/${repo}`);
  }
  return (await res.text()).trim();
}
