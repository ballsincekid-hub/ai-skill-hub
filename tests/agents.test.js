import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { detectAgents } from '../src/agents.js';

test('detectAgents finds only installed agents and excludes ~/.agents/skills', () => {
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-agents-'));
  try {
    fs.mkdirSync(path.join(tmpHome, '.gemini', 'config'), { recursive: true });
    fs.mkdirSync(path.join(tmpHome, '.claude'), { recursive: true });
    fs.mkdirSync(path.join(tmpHome, '.agents', 'skills'), { recursive: true });

    const agents = detectAgents(tmpHome);
    const ids = agents.map((a) => a.id);

    assert.deepEqual(ids, ['antigravity', 'claude']);
    assert.equal(agents[0].skillsDir, path.join(tmpHome, '.gemini', 'config', 'skills'));
    assert.equal(agents[0].pluginsDir, path.join(tmpHome, '.gemini', 'config', 'plugins'));
  } finally {
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});
