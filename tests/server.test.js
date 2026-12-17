import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createAppServer } from '../src/server.js';

async function withTestServer(fn) {
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-srv-'));
  fs.mkdirSync(path.join(tmpHome, '.cursor', 'skills'), { recursive: true });

  const server = createAppServer({
    catalogPath: path.resolve('catalog.json'),
    homeDir: tmpHome
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    await fn({ baseUrl, tmpHome });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
}

test('GET /api/state returns detected agents, categories, skills, and matrix', async () => {
  await withTestServer(async ({ baseUrl }) => {
    const res = await fetch(`${baseUrl}/api/state`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.agents.length, 1);
    assert.equal(data.agents[0].id, 'cursor');
    assert.ok(data.skills.length >= 3);
    assert.ok(data.matrix.superpowers.cursor);

    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.match(html, /ai-skill-hub/);
  });
});

test('POST /api/sync enforces CSRF/Content-Type and performs clean uninstall', async () => {
  await withTestServer(async ({ baseUrl, tmpHome }) => {
    const badCt = await fetch(`${baseUrl}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: '{}'
    });
    assert.equal(badCt.status, 415);

    const badOrigin = await fetch(`${baseUrl}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example.com' },
      body: JSON.stringify({ changes: [] })
    });
    assert.equal(badOrigin.status, 403);

    const installedSkillDir = path.join(tmpHome, '.cursor', 'skills', 'impeccable');
    fs.mkdirSync(installedSkillDir, { recursive: true });
    fs.writeFileSync(path.join(installedSkillDir, 'SKILL.md'), '---\nname: impeccable\ndescription: test\n---\n');

    const uninstallRes = await fetch(`${baseUrl}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ changes: [{ skillId: 'impeccable', agentId: 'cursor', action: 'uninstall' }] })
    });
    assert.equal(uninstallRes.status, 200);
    const uninstallData = await uninstallRes.json();
    assert.equal(uninstallData.results[0].ok, true);
    assert.equal(fs.existsSync(installedSkillDir), false);
  });
});

test('POST /api/catalog/add validates repoUrl and branch with HTTP 400', async () => {
  await withTestServer(async ({ baseUrl }) => {
    const badRepoAdd = await fetch(`${baseUrl}/api/catalog/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ repoUrl: 'file:///etc/passwd', branch: 'main', name: 'evil' })
    });
    assert.equal(badRepoAdd.status, 400);

    const badBranchAdd = await fetch(`${baseUrl}/api/catalog/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ repoUrl: 'https://github.com/obra/superpowers', branch: '--evil', name: 'evil' })
    });
    assert.equal(badBranchAdd.status, 400);
  });
});

test('POST /api/prefs persists visibleAgentIds across GET /api/state', async () => {
  await withTestServer(async ({ baseUrl }) => {
    const saveRes = await fetch(`${baseUrl}/api/prefs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visibleAgentIds: ['cursor'] })
    });
    assert.equal(saveRes.status, 200);

    const stateRes = await fetch(`${baseUrl}/api/state`);
    const stateData = await stateRes.json();
    assert.deepEqual(stateData.prefs.visibleAgentIds, ['cursor']);
  });
});
