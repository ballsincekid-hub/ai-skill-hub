import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyRepoPaths, getTrendingQueryDate } from '../src/trending.js';

test('getTrendingQueryDate returns distinct dates for day, week, month, year', () => {
  const fixedNow = new Date('2026-12-16T12:00:00.000Z');
  const day = getTrendingQueryDate('day', fixedNow);
  const week = getTrendingQueryDate('week', fixedNow);
  const month = getTrendingQueryDate('month', fixedNow);
  const year = getTrendingQueryDate('year', fixedNow);

  assert.equal(day, '2026-12-15');
  assert.equal(week, '2026-12-09');
  assert.equal(month, '2026-11-16');
  assert.equal(year, '2025-12-16');
});

test('classifyRepoPaths detects single, per-agent, pack, and invalid repos', () => {
  const invalid = classifyRepoPaths(['README.md', 'src/index.js'], 'x');
  assert.equal(invalid.valid, false);

  const single = classifyRepoPaths(['SKILL.md', 'README.md'], 'my-skill');
  assert.equal(single.valid, true);
  assert.equal(single.strategy, 'single');
  assert.equal(single.subpath, '.');

  const perAgent = classifyRepoPaths([
    '.gemini/skills/impeccable/SKILL.md',
    '.claude/skills/impeccable/SKILL.md',
    '.agents/skills/impeccable/SKILL.md'
  ], 'impeccable');
  assert.equal(perAgent.valid, true);
  assert.equal(perAgent.strategy, 'per-agent');
  assert.equal(perAgent.agentSubpaths.antigravity, '.gemini/skills/impeccable');

  const pack = classifyRepoPaths([
    'skills/engineering/tdd/SKILL.md',
    'skills/productivity/grill-me/SKILL.md'
  ], 'mattpocock-skills');
  assert.equal(pack.valid, true);
  assert.equal(pack.strategy, 'pack');
  assert.equal(pack.packSkillsDir, 'skills');
  assert.deepEqual(pack.knownPackSkills, ['tdd', 'grill-me']);
});
