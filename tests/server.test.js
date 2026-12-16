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
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});
