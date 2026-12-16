import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createAppServer } from '../src/server.js';

test('GET /api/state returns detected agents, categories, skills, and matrix', async () => {
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-srv-'));
  fs.mkdirSync(path.join(tmpHome, '.cursor', 'skills'), { recursive: true });

  const server = createAppServer({
    catalogPath: path.resolve('catalog.json'),
    homeDir: tmpHome
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/state`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.agents.length, 1);
    assert.equal(data.agents[0].id, 'cursor');
    assert.ok(data.skills.length >= 3);
    assert.ok(data.matrix.superpowers.cursor);

    const htmlRes = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.match(html, /ai-skill-hub/);

    // CSRF / Content-Type / Origin checks
    const badCt = await fetch(`http://127.0.0.1:${port}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: '{}'
    });
    assert.equal(badCt.status, 415);

    const badOrigin = await fetch(`http://127.0.0.1:${port}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example.com' },
      body: JSON.stringify({ changes: [] })
    });
    assert.equal(badOrigin.status, 403);

    const okSync = await fetch(`http://127.0.0.1:${port}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ changes: [] })
    });
    assert.equal(okSync.status, 200);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});
