#!/usr/bin/env node
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectAgents } from './agents.js';
import { loadCatalog, validateCatalog } from './catalog.js';
import { fetchRepoToTemp, getRemoteCommitSha, parseGitHubRepo, validateBranchName } from './github-fetcher.js';
import { assertSafeSkillId, inspectMatrix, installSkillForAgent, uninstallSkillForAgent } from './installer.js';
import { fetchTrendingSkills, inspectGitHubRepoStructure, searchGitHubSkills } from './trending.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

const CATALOG_STARS_TTL_MS = 60 * 60 * 1000; // 1 hour
const STARS_CACHE_FILE = path.join(os.tmpdir(), 'ai-skill-hub-stars-cache.json');

function readStarsCache() {
  try {
    if (fs.existsSync(STARS_CACHE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STARS_CACHE_FILE, 'utf8'));
      if (parsed && typeof parsed.stars === 'object') {
        return { fetchedAt: parsed.fetchedAt || 0, stars: parsed.stars };
      }
    }
  } catch {
    // ignore
  }
  return { fetchedAt: 0, stars: {} };
}

function writeStarsCache(cache) {
  try {
    fs.writeFileSync(STARS_CACHE_FILE, JSON.stringify(cache), 'utf8');
  } catch {
    // ignore
  }
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;
    req.on('data', (chunk) => {
      if (settled) return;
      totalBytes += chunk.length;
      if (totalBytes > 2 * 1024 * 1024) {
        settled = true;
        req.destroy();
        reject(new Error('Request body too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      try {
        const body = Buffer.concat(chunks).toString('utf8');
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

function isLocalHostHeader(hostHeader) {
  if (!hostHeader) return false;
  try {
    const parsed = new URL(`http://${hostHeader}`);
    return parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost' || parsed.hostname === '[::1]';
  } catch {
    return false;
  }
}

function isLocalOrigin(originHeader) {
  if (!originHeader) return true; // Non-browser clients (curl/tests) may omit Origin
  try {
    const parsed = new URL(originHeader);
    return (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost') && parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function writeCatalogAtomic(catalogPath, catalog) {
  const tmpPath = `${catalogPath}.tmp-${Date.now()}`;
  fs.writeFileSync(tmpPath, JSON.stringify(catalog, null, 2), 'utf8');
  fs.renameSync(tmpPath, catalogPath);
}

function getPrefsPath(homeDir) {
  return path.join(homeDir, '.ai-skill-hub-prefs.json');
}

function readPrefs(homeDir) {
  const prefsPath = getPrefsPath(homeDir);
  if (!fs.existsSync(prefsPath)) return { visibleAgentIds: null };
  try {
    const data = JSON.parse(fs.readFileSync(prefsPath, 'utf8'));
    return {
      visibleAgentIds: Array.isArray(data.visibleAgentIds) ? data.visibleAgentIds : null
    };
  } catch {
    return { visibleAgentIds: null };
  }
}

function writePrefs(homeDir, prefs) {
  const prefsPath = getPrefsPath(homeDir);
  const tmpPath = `${prefsPath}.tmp-${Date.now()}`;
  fs.writeFileSync(tmpPath, JSON.stringify(prefs, null, 2), 'utf8');
  fs.renameSync(tmpPath, prefsPath);
}

function buildStatePayload(catalogPath = path.join(ROOT_DIR, 'catalog.json'), homeDir = os.homedir()) {
  const catalog = loadCatalog(catalogPath);
  const agents = detectAgents(homeDir);
  const matrix = inspectMatrix(catalog, agents);
  const prefs = readPrefs(homeDir);
  return {
    agents: agents.map(({ id, name, fullName, displayPath }) => ({ id, name, fullName, displayPath })),
    categories: catalog.categories,
    skills: catalog.skills,
    matrix,
    prefs
  };
}

export function createAppServer({ catalogPath = path.join(ROOT_DIR, 'catalog.json'), homeDir = os.homedir() } = {}) {
  return http.createServer(async (req, res) => {
    const urlPath = (req.url || '/').split('?')[0];

    try {
      // DNS rebinding & CSRF protection
      if (!isLocalHostHeader(req.headers.host)) {
        return sendJson(res, 403, { error: 'Forbidden Host header' });
      }
      if (req.method === 'POST') {
        if (!isLocalOrigin(req.headers.origin)) {
          return sendJson(res, 403, { error: 'Forbidden cross-origin POST' });
        }
        const contentType = (req.headers['content-type'] || '').toLowerCase();
        if (!contentType.startsWith('application/json')) {
          return sendJson(res, 415, { error: 'Content-Type must be application/json' });
        }
      }

      // API: GET /api/state
      if (req.method === 'GET' && urlPath === '/api/state') {
        const state = buildStatePayload(catalogPath, homeDir);
        return sendJson(res, 200, state);
      }

      // API: GET /api/catalog/stars (batch query via Search API, cached 1h on disk)
      if (req.method === 'GET' && urlPath === '/api/catalog/stars') {
        const cache = readStarsCache();
        const catalog = loadCatalog(catalogPath);
        const missingIds = catalog.skills.filter((s) => typeof cache.stars[s.id] !== 'number');

        if (missingIds.length === 0 && Date.now() - cache.fetchedAt < CATALOG_STARS_TTL_MS) {
          return sendJson(res, 200, { stars: cache.stars, cached: true });
        }

        const toFetch = Date.now() - cache.fetchedAt >= CATALOG_STARS_TTL_MS ? catalog.skills : missingIds;
        const freshStars = { ...cache.stars };
        let fetchedAny = false;

        // Batch up to 20 repos per GitHub Search API request (1 call instead of 17+)
        const repoMap = new Map();
        for (const skill of toFetch) {
          try {
            const { owner, repo } = parseGitHubRepo(skill.repoUrl);
            repoMap.set(`${owner}/${repo}`.toLowerCase(), skill.id);
          } catch {
            // skip invalid URLs
          }
        }

        const slugs = Array.from(repoMap.keys());
        for (let i = 0; i < slugs.length; i += 20) {
          const chunk = slugs.slice(i, i + 20);
          const q = chunk.map((slug) => `repo:${slug}`).join(' ');
          try {
            const resGh = await fetch(
              `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&per_page=30`,
              { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'ai-skill-hub' } }
            );
            if (resGh.ok) {
              const json = await resGh.json();
              for (const item of json.items || []) {
                const skillId = repoMap.get((item.full_name || '').toLowerCase());
                if (skillId && typeof item.stargazers_count === 'number') {
                  freshStars[skillId] = item.stargazers_count;
                  fetchedAny = true;
                }
              }
            }
          } catch {
            // Ignore network errors
          }
        }

        const nextCache = {
          fetchedAt: fetchedAny ? Date.now() : cache.fetchedAt,
          stars: freshStars
        };
        if (fetchedAny) writeStarsCache(nextCache);
        return sendJson(res, 200, { stars: freshStars, cached: !fetchedAny });
      }

      // API: POST /api/prefs
      if (req.method === 'POST' && urlPath === '/api/prefs') {
        const body = await readJsonBody(req);
        if (!Array.isArray(body.visibleAgentIds) || !body.visibleAgentIds.every((id) => typeof id === 'string')) {
          return sendJson(res, 400, { error: 'visibleAgentIds must be an array of strings' });
        }
        const prefs = { visibleAgentIds: body.visibleAgentIds };
        writePrefs(homeDir, prefs);
        return sendJson(res, 200, { ok: true, prefs });
      }

      // API: POST /api/sync
      if (req.method === 'POST' && urlPath === '/api/sync') {
        const body = await readJsonBody(req);
        const changes = Array.isArray(body.changes) ? body.changes : [];
        if (changes.length > 100) {
          return sendJson(res, 400, { error: 'Too many changes in a single sync request (max 100).' });
        }
        const catalog = loadCatalog(catalogPath);
        const agents = detectAgents(homeDir);
        const skillMap = new Map(catalog.skills.map((s) => [s.id, s]));
        const agentMap = new Map(agents.map((a) => [a.id, a]));

        const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-skill-hub-'));
        const fetchedRepos = new Map();
        const results = [];

        try {
          // Fetch each unique repo required for installs once
          for (const change of changes) {
            if (change.action !== 'install' && change.action !== 'update') continue;
            const skill = skillMap.get(change.skillId);
            if (!skill) continue;
            const key = `${skill.repoUrl}#${skill.branch}`;
            if (!fetchedRepos.has(key)) {
              const fetched = await fetchRepoToTemp(skill.repoUrl, skill.branch, tempRoot);
              fetchedRepos.set(key, fetched);
            }
          }

          for (const change of changes) {
            const skill = skillMap.get(change.skillId);
            const agent = agentMap.get(change.agentId);
            if (!skill || !agent) {
              results.push({ ...change, ok: false, error: 'Invalid skillId or agentId' });
              continue;
            }

            try {
              if (change.action === 'install' || change.action === 'update') {
                const key = `${skill.repoUrl}#${skill.branch}`;
                const { repoDir, commitSha } = fetchedRepos.get(key);
                await installSkillForAgent(skill, agent, repoDir, commitSha);
                results.push({ ...change, ok: true, commitSha });
              } else if (change.action === 'uninstall') {
                await uninstallSkillForAgent(skill, agent);
                results.push({ ...change, ok: true });
              } else {
                results.push({ ...change, ok: false, error: `Unknown action: ${change.action}` });
              }
            } catch (err) {
              results.push({ ...change, ok: false, error: err.message });
            }
          }
        } finally {
          await fsp.rm(tempRoot, { recursive: true, force: true });
        }

        const state = buildStatePayload(catalogPath, homeDir);
        return sendJson(res, 200, { results, state });
      }

      // API: POST /api/check-updates
      if (req.method === 'POST' && urlPath === '/api/check-updates') {
        const catalog = loadCatalog(catalogPath);
        const agents = detectAgents(homeDir);
        const matrix = inspectMatrix(catalog, agents);
        const updates = {};

        await Promise.all(
          catalog.skills.map(async (skill) => {
            const agentStates = matrix[skill.id] || {};
            const anyInstalled = Object.values(agentStates).some((st) => st.installed && !st.externalMarketplace);
            if (!anyInstalled) return;

            try {
              const remoteSha = await getRemoteCommitSha(skill.repoUrl, skill.branch);
              const hasUpdateMap = {};
              for (const agent of agents) {
                const st = agentStates[agent.id];
                if (st && st.installed && !st.externalMarketplace) {
                  hasUpdateMap[agent.id] = !st.commitSha || st.commitSha !== remoteSha;
                } else {
                  hasUpdateMap[agent.id] = false;
                }
              }
              updates[skill.id] = { remoteSha, hasUpdateMap };
            } catch (err) {
              updates[skill.id] = { error: err.message, hasUpdateMap: {} };
            }
          })
        );

        return sendJson(res, 200, { updates });
      }

      // API: GET /api/trending?period=day|week|month|year&refresh=1
      if (req.method === 'GET' && urlPath === '/api/trending') {
        const parsedUrl = new URL(req.url, 'http://127.0.0.1');
        const period = parsedUrl.searchParams.get('period') || 'week';
        const forceRefresh = parsedUrl.searchParams.get('refresh') === '1';
        const trending = await fetchTrendingSkills(period, { forceRefresh });
        const catalog = loadCatalog(catalogPath);
        const existingUrls = new Set(catalog.skills.map((s) => s.repoUrl.replace(/\.git$/, '').toLowerCase()));

        return sendJson(res, 200, {
          ...trending,
          items: trending.items.map((item) => ({
            ...item,
            inCatalog: existingUrls.has(item.repoUrl.replace(/\.git$/, '').toLowerCase())
          }))
        });
      }

      // API: GET /api/github/search?q=keyword
      if (req.method === 'GET' && urlPath === '/api/github/search') {
        const parsedUrl = new URL(req.url, 'http://127.0.0.1');
        const q = parsedUrl.searchParams.get('q') || '';
        const searchRes = await searchGitHubSkills(q);
        const catalog = loadCatalog(catalogPath);
        const existingUrls = new Set(catalog.skills.map((s) => s.repoUrl.replace(/\.git$/, '').toLowerCase()));

        return sendJson(res, 200, {
          ...searchRes,
          items: searchRes.items.map((item) => ({
            ...item,
            inCatalog: existingUrls.has(item.repoUrl.replace(/\.git$/, '').toLowerCase())
          }))
        });
      }

      // API: POST /api/catalog/add
      if (req.method === 'POST' && urlPath === '/api/catalog/add') {
        const body = await readJsonBody(req);
        const { repoUrl, branch = 'main', name, description, category = 'workflow' } = body;
        if (!repoUrl || !name) {
          return sendJson(res, 400, { error: 'กรุณาระบุ repoUrl และ name' });
        }
        let safeUrl, safeBranch, baseId;
        try {
          safeUrl = parseGitHubRepo(repoUrl).safeUrl;
          safeBranch = validateBranchName(branch);
          const rawId = name.toLowerCase().replace(/[^a-z0-9-_]/g, '-').replace(/^-+/, '');
          baseId = assertSafeSkillId(rawId || `skill-${Date.now().toString(36)}`);
        } catch (valErr) {
          return sendJson(res, 400, { error: valErr.message });
        }

        const catalog = loadCatalog(catalogPath);
        const cleanUrl = safeUrl.toLowerCase();
        if (catalog.skills.some((s) => s.repoUrl.replace(/\.git$/, '').toLowerCase() === cleanUrl)) {
          return sendJson(res, 409, { error: 'สกิลนี้อยู่ใน catalog.json แล้ว' });
        }

        const uniqueId = catalog.skills.some((s) => s.id === baseId) ? `${baseId}-${Date.now().toString(36).slice(-4)}` : baseId;
        assertSafeSkillId(uniqueId);

        const structure = await inspectGitHubRepoStructure(safeUrl, safeBranch, uniqueId);
        if (!structure.valid) {
          return sendJson(res, 422, { error: structure.reason || 'ไม่พบไฟล์ SKILL.md ใน Repo นี้' });
        }

        const targetCat = catalog.categories.some((c) => c.id === category) ? category : catalog.categories[0].id;
        const newSkill = {
          id: uniqueId,
          name,
          category: targetCat,
          description: description || `สกิลจาก ${safeUrl}`,
          repoUrl: safeUrl,
          branch: safeBranch,
          strategy: structure.strategy,
          ...(structure.subpath ? { subpath: structure.subpath } : {}),
          ...(structure.packSkillsDir ? { packSkillsDir: structure.packSkillsDir } : {}),
          ...(structure.detectMarkerSkills ? { detectMarkerSkills: structure.detectMarkerSkills } : {}),
          ...(structure.knownPackSkills ? { knownPackSkills: structure.knownPackSkills } : {}),
          ...(structure.agentSubpaths ? { agentSubpaths: structure.agentSubpaths } : {}),
          ...(structure.defaultSubpath ? { defaultSubpath: structure.defaultSubpath } : {})
        };

        catalog.skills.push(newSkill);
        validateCatalog(catalog);
        writeCatalogAtomic(catalogPath, catalog);

        const state = buildStatePayload(catalogPath, homeDir);
        return sendJson(res, 200, { ok: true, skill: newSkill, state });
      }

      // API: POST /api/trending/install
      if (req.method === 'POST' && urlPath === '/api/trending/install') {
        const body = await readJsonBody(req);
        const { repoUrl, branch = 'main', name, description, agentIds } = body;
        if (!repoUrl || !name) {
          return sendJson(res, 400, { error: 'กรุณาระบุ repoUrl และ name' });
        }
        let safeUrl, safeBranch, baseId;
        try {
          safeUrl = parseGitHubRepo(repoUrl).safeUrl;
          safeBranch = validateBranchName(branch);
          const rawId = name.toLowerCase().replace(/[^a-z0-9-_]/g, '-').replace(/^-+/, '');
          baseId = assertSafeSkillId(rawId || `skill-${Date.now().toString(36)}`);
        } catch (valErr) {
          return sendJson(res, 400, { error: valErr.message });
        }
        const structure = await inspectGitHubRepoStructure(safeUrl, safeBranch, baseId);
        if (!structure.valid) {
          return sendJson(res, 422, { error: structure.reason || 'ไม่พบไฟล์ SKILL.md ใน Repo นี้' });
        }

        const tempSkill = {
          id: baseId,
          name,
          description: description || name,
          repoUrl: safeUrl,
          branch: safeBranch,
          strategy: structure.strategy,
          ...(structure.subpath ? { subpath: structure.subpath } : {}),
          ...(structure.packSkillsDir ? { packSkillsDir: structure.packSkillsDir } : {}),
          ...(structure.detectMarkerSkills ? { detectMarkerSkills: structure.detectMarkerSkills } : {}),
          ...(structure.knownPackSkills ? { knownPackSkills: structure.knownPackSkills } : {}),
          ...(structure.agentSubpaths ? { agentSubpaths: structure.agentSubpaths } : {}),
          ...(structure.defaultSubpath ? { defaultSubpath: structure.defaultSubpath } : {})
        };

        const allAgents = detectAgents(homeDir);
        const targetAgents = Array.isArray(agentIds) && agentIds.length > 0
          ? allAgents.filter((a) => agentIds.includes(a.id))
          : allAgents;

        const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-skill-hub-trend-'));
        const results = [];
        try {
          const { repoDir, commitSha } = await fetchRepoToTemp(safeUrl, safeBranch, tempRoot);
          for (const agent of targetAgents) {
            try {
              await installSkillForAgent(tempSkill, agent, repoDir, commitSha);
              results.push({ skillId: tempSkill.id, agentId: agent.id, ok: true });
            } catch (err) {
              results.push({ skillId: tempSkill.id, agentId: agent.id, ok: false, error: err.message });
            }
          }
        } finally {
          await fsp.rm(tempRoot, { recursive: true, force: true });
        }

        const state = buildStatePayload(catalogPath, homeDir);
        return sendJson(res, 200, { ok: true, results, state });
      }

      // Static files
      const safeRel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const filePath = path.resolve(PUBLIC_DIR, safeRel);
      if (!filePath.startsWith(PUBLIC_DIR + path.sep) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Not Found');
      }

      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    } catch (err) {
      const status = Number.isInteger(err.statusCode) ? err.statusCode : 500;
      sendJson(res, status, { error: err.message || 'Internal Server Error' });
    }
  });
}

function openBrowser(url) {
  if (process.platform === 'win32') {
    execFile('cmd', ['/c', 'start', '', url]);
  } else if (process.platform === 'darwin') {
    execFile('open', [url]);
  } else {
    execFile('xdg-open', [url]);
  }
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(__filename);
  } catch {
    return path.resolve(process.argv[1]) === __filename;
  }
})();

if (isMain) {
  const preferredPort = Number(process.env.PORT) || 3456;
  const invokedAsBin = path.basename(process.argv[1] || '').toLowerCase().includes('ai-skill-hub');
  const shouldOpen = !process.argv.includes('--no-open') && (process.argv.includes('--open') || invokedAsBin);
  const server = createAppServer();

  const startListening = (port) => {
    server.listen(port, '127.0.0.1', () => {
      const addr = server.address();
      const url = `http://127.0.0.1:${addr.port}`;
      console.log(`AI Skill Hub running at ${url}`);
      if (shouldOpen) openBrowser(url);
    });
  };

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && portInUseFallback) {
      portInUseFallback = false;
      startListening(0);
    } else {
      console.error(err);
      process.exit(1);
    }
  });

  let portInUseFallback = true;
  startListening(preferredPort);
}
