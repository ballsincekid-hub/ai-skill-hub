import { parseGitHubRepo } from './github-fetcher.js';

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const trendingCache = new Map();

export function getTrendingQueryDate(period, now = new Date()) {
  const daysMap = {
    day: 1,
    week: 7,
    month: 30,
    year: 365
  };
  const days = daysMap[period] || 7;
  const target = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return target.toISOString().slice(0, 10);
}

/**
 * Fetches Top 10 trending AI skill repositories from GitHub Search API.
 */
export async function fetchTrendingSkills(period = 'week', { forceRefresh = false } = {}) {
  const validPeriod = ['day', 'week', 'month', 'year'].includes(period) ? period : 'week';
  const cached = trendingCache.get(validPeriod);
  if (!forceRefresh && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached;
  }

  const sinceDate = getTrendingQueryDate(validPeriod);
  const query = `topic:agent-skills created:>=${sinceDate}`;
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=10`;

  const res = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ai-skill-hub'
    }
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub Search API error (${res.status}): ${errText.slice(0, 160)}`);
  }

  const json = await res.json();
  const items = (json.items || []).map((repo, idx) => ({
    rank: idx + 1,
    id: repo.name.toLowerCase().replace(/[^a-z0-9-_]/g, '-'),
    name: repo.name,
    fullName: repo.full_name,
    repoUrl: repo.html_url,
    branch: repo.default_branch || 'main',
    stars: repo.stargazers_count || 0,
    description: repo.description || 'ไม่มีคำอธิบายจากผู้พัฒนา',
    createdAt: repo.created_at,
    updatedAt: repo.pushed_at || repo.updated_at,
    topics: repo.topics || []
  }));

  const payload = {
    period: validPeriod,
    sinceDate,
    fetchedAt: Date.now(),
    items
  };
  trendingCache.set(validPeriod, payload);
  return payload;
}

const searchCache = new Map();

function mapGitHubRepoItem(repo, idx = 0) {
  return {
    rank: idx + 1,
    id: repo.name.toLowerCase().replace(/[^a-z0-9-_]/g, '-'),
    name: repo.name,
    fullName: repo.full_name,
    repoUrl: repo.html_url,
    branch: repo.default_branch || 'main',
    stars: repo.stargazers_count || 0,
    description: repo.description || 'ไม่มีคำอธิบายจากผู้พัฒนา',
    createdAt: repo.created_at,
    updatedAt: repo.pushed_at || repo.updated_at,
    topics: repo.topics || []
  };
}

/**
 * Searches all of GitHub for AI skill repositories matching a keyword (`topic:agent-skills` + `topic:skills`, or exact `owner/repo`).
 */
export async function searchGitHubSkills(keyword = '') {
  const q = keyword.trim();
  if (!q) return { keyword: '', totalCount: 0, items: [] };

  const cacheKey = q.toLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached;
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'ai-skill-hub'
  };

  const mergedMap = new Map();
  let totalCount = 0;

  // 1. Direct owner/repo lookup if user typed "owner/repo"
  if (/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(q)) {
    const directRes = await fetch(`https://api.github.com/repos/${q}`, { headers });
    if (directRes.ok) {
      const repo = await directRes.json();
      mergedMap.set(repo.full_name.toLowerCase(), mapGitHubRepoItem(repo));
      totalCount = 1;
    }
  } else {
    // 2. Search across both topic:agent-skills and topic:skills
    const queries = [`${q} topic:agent-skills`, `${q} topic:skills`];
    const responses = await Promise.all(
      queries.map(async (query) => {
        const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=15`;
        const res = await fetch(url, { headers });
        if (!res.ok) return { total_count: 0, items: [] };
        return res.json();
      })
    );

    for (const json of responses) {
      totalCount = Math.max(totalCount, json.total_count || 0);
      for (const repo of json.items || []) {
        const key = repo.full_name.toLowerCase();
        if (!mergedMap.has(key)) {
          mergedMap.set(key, mapGitHubRepoItem(repo));
        }
      }
    }
  }

  const items = Array.from(mergedMap.values())
    .sort((a, b) => b.stars - a.stars)
    .slice(0, 15)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));

  const payload = {
    keyword: q,
    totalCount: Math.max(totalCount, items.length),
    fetchedAt: Date.now(),
    items
  };
  searchCache.set(cacheKey, payload);
  return payload;
}

/**
 * Classifies a repository's file path list into single, per-agent, or pack strategy.
 */
export function classifyRepoPaths(paths, skillId) {
  const normalized = paths.map((p) => p.replace(/\\/g, '/'));
  const skillMdPaths = normalized.filter((p) => p === 'SKILL.md' || p.endsWith('/SKILL.md'));

  if (skillMdPaths.length === 0) {
    return { valid: false, reason: 'ไม่พบไฟล์ SKILL.md ใน Repository นี้' };
  }

  // Check per-agent layout (.gemini/skills/<name>/SKILL.md, .claude/skills/<name>/SKILL.md, etc.)
  const agentPrefixes = {
    antigravity: '.gemini/skills/',
    claude: '.claude/skills/',
    cursor: '.cursor/skills/',
    copilot: '.github/skills/',
    opencode: '.opencode/skills/'
  };
  const agentSubpaths = {};
  for (const [agentId, prefix] of Object.entries(agentPrefixes)) {
    const match = skillMdPaths.find((p) => p.startsWith(prefix));
    if (match) {
      agentSubpaths[agentId] = match.slice(0, -'/SKILL.md'.length);
    }
  }
  const defaultMatch = skillMdPaths.find((p) => p.startsWith('.agents/skills/'));
  if (Object.keys(agentSubpaths).length >= 2) {
    return {
      valid: true,
      strategy: 'per-agent',
      agentSubpaths,
      defaultSubpath: defaultMatch ? defaultMatch.slice(0, -'/SKILL.md'.length) : Object.values(agentSubpaths)[0]
    };
  }

  // Check pack layout (multiple SKILL.md inside skills/ or .claude/skills/)
  if (skillMdPaths.length > 1) {
    const packCandidates = ['skills', '.claude/skills', '.agents/skills'];
    let packSkillsDir = 'skills';
    for (const dir of packCandidates) {
      if (skillMdPaths.some((p) => p.startsWith(`${dir}/`))) {
        packSkillsDir = dir;
        break;
      }
    }
    const knownPackSkills = Array.from(
      new Set(
        skillMdPaths
          .filter((p) => p.startsWith(`${packSkillsDir}/`))
          .map((p) => {
            const parts = p.split('/');
            return parts[parts.length - 2];
          })
          .filter(Boolean)
      )
    );
    if (knownPackSkills.length > 1) {
      return {
        valid: true,
        strategy: 'pack',
        packSkillsDir,
        detectMarkerSkills: knownPackSkills.slice(0, 2),
        knownPackSkills
      };
    }
  }

  // Fallback: single skill
  const first = skillMdPaths[0];
  const subpath = first === 'SKILL.md' ? '.' : first.slice(0, -'/SKILL.md'.length);
  return {
    valid: true,
    strategy: 'single',
    subpath
  };
}

/**
 * Inspects a GitHub repo tree via GitHub API to classify its skill structure.
 */
export async function inspectGitHubRepoStructure(repoUrl, branch = 'main', skillId = 'skill') {
  const { owner, repo } = parseGitHubRepo(repoUrl);
  const url = `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ai-skill-hub'
    }
  });
  if (!res.ok) {
    throw new Error(`ไม่สามารถอ่านโครงสร้าง Repo ได้ (${res.status})`);
  }
  const data = await res.json();
  const paths = (data.tree || []).map((item) => item.path);
  return classifyRepoPaths(paths, skillId);
}
