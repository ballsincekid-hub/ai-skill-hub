import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export function parseGitHubRepo(repoUrl) {
  if (typeof repoUrl !== 'string') {
    throw new Error('Invalid repository URL.');
  }
  const cleaned = repoUrl.trim().replace(/\.git$/, '').replace(/\/+$/, '');
  const match = cleaned.match(/^https:\/\/github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)$/i);
  if (!match || match[1] === '.' || match[1] === '..' || match[2] === '.' || match[2] === '..') {
    throw new Error(`Unsupported GitHub URL (must be https://github.com/owner/repo): ${repoUrl}`);
  }
  return { owner: match[1], repo: match[2], safeUrl: `https://github.com/${match[1]}/${match[2]}` };
}

export function validateBranchName(branch) {
  if (typeof branch !== 'string' || !branch || branch.startsWith('-') || branch.includes('..') || !/^[a-zA-Z0-9._/-]+$/.test(branch)) {
    throw new Error(`Invalid branch name: ${branch}`);
  }
  return branch;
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
  const { owner, repo, safeUrl } = parseGitHubRepo(repoUrl);
  const safeBranch = validateBranchName(branch);
  fs.mkdirSync(tempBaseDir, { recursive: true });
  const targetDir = path.join(tempBaseDir, `repo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  if (await hasGit()) {
    await execFileAsync('git', ['clone', '--depth', '1', '--branch', safeBranch, '--', safeUrl, targetDir], {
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
  const zipUrl = `https://codeload.github.com/${owner}/${repo}/zip/refs/heads/${encodeURIComponent(safeBranch)}`;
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
  const { owner, repo, safeUrl } = parseGitHubRepo(repoUrl);
  const safeBranch = validateBranchName(branch);
  if (await hasGit()) {
    try {
      const { stdout } = await execFileAsync('git', ['ls-remote', '--', safeUrl, `refs/heads/${safeBranch}`], {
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

  const apiUrl = `https://api.github.com/repos/${owner}/${repo}/commits/${encodeURIComponent(safeBranch)}`;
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
