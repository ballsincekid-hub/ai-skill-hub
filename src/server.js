import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectAgents } from './agents.js';
import { loadCatalog } from './catalog.js';
import { fetchRepoToTemp, getRemoteCommitSha } from './github-fetcher.js';
import { inspectMatrix, installSkillForAgent, uninstallSkillForAgent } from './installer.js';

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

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 2 * 1024 * 1024) {
        reject(new Error('Request body too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function buildStatePayload(catalogPath = path.join(ROOT_DIR, 'catalog.json'), homeDir = os.homedir()) {
  const catalog = loadCatalog(catalogPath);
  const agents = detectAgents(homeDir);
  const matrix = inspectMatrix(catalog, agents);
  return {
    agents: agents.map(({ id, name, fullName, displayPath }) => ({ id, name, fullName, displayPath })),
    categories: catalog.categories,
    skills: catalog.skills,
    matrix
  };
}

export function createAppServer({ catalogPath = path.join(ROOT_DIR, 'catalog.json'), homeDir = os.homedir() } = {}) {
  return http.createServer(async (req, res) => {
    const urlPath = (req.url || '/').split('?')[0];

    try {
      // API: GET /api/state
      if (req.method === 'GET' && urlPath === '/api/state') {
        const state = buildStatePayload(catalogPath, homeDir);
        return sendJson(res, 200, state);
      }

      // API: POST /api/sync
      if (req.method === 'POST' && urlPath === '/api/sync') {
        const body = await readJsonBody(req);
        const changes = Array.isArray(body.changes) ? body.changes : [];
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
                installSkillForAgent(skill, agent, repoDir, commitSha);
                results.push({ ...change, ok: true, commitSha });
              } else if (change.action === 'uninstall') {
                uninstallSkillForAgent(skill, agent);
                results.push({ ...change, ok: true });
              } else {
                results.push({ ...change, ok: false, error: `Unknown action: ${change.action}` });
              }
            } catch (err) {
              results.push({ ...change, ok: false, error: err.message });
            }
          }
        } finally {
          fs.rmSync(tempRoot, { recursive: true, force: true });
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

      // Static files
      const safeRel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const filePath = path.resolve(PUBLIC_DIR, safeRel);
      if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Not Found');
      }

      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    } catch (err) {
      sendJson(res, 500, { error: err.message || 'Internal Server Error' });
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

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const preferredPort = Number(process.env.PORT) || 3456;
  const shouldOpen = process.argv.includes('--open');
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
