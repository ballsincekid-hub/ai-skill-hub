import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  assertSafeSkillId,
  inspectMatrix,
  installSkillForAgent,
  normalizeSkillFrontmatter,
  resolveInside,
  uninstallSkillForAgent
} from '../src/installer.js';
import { parseGitHubRepo, validateBranchName } from '../src/github-fetcher.js';

test('normalizeSkillFrontmatter adds or fixes name and description', () => {
  const rawNoFm = '# Hello\nBody text';
  const fixed1 = normalizeSkillFrontmatter(rawNoFm, 'my-skill', 'Does things');
  assert.match(fixed1, /^---\nname: my-skill\ndescription: "Does things"\n---/);

  const rawMismatch = '---\nname: wrong-name\ndescription: ""\n---\nBody';
  const fixed2 = normalizeSkillFrontmatter(rawMismatch, 'my-skill', 'Fallback');
  assert.match(fixed2, /name: my-skill/);
  assert.match(fixed2, /description: "Fallback"/);
});

test('installSkillForAgent and uninstallSkillForAgent preserve unrelated skills', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-install-'));
  try {
    const skillsDir = path.join(tmp, '.codex', 'skills');
    const unrelatedDir = path.join(skillsDir, 'user-custom-skill');
    fs.mkdirSync(unrelatedDir, { recursive: true });
    fs.writeFileSync(path.join(unrelatedDir, 'SKILL.md'), '---\nname: user-custom-skill\ndescription: keep\n---\n');

    const repoDir = path.join(tmp, 'repo');
    fs.mkdirSync(path.join(repoDir, 'skills', 'sub-a'), { recursive: true });
    fs.mkdirSync(path.join(repoDir, 'skills', 'sub-b'), { recursive: true });
    fs.writeFileSync(path.join(repoDir, 'skills', 'sub-a', 'SKILL.md'), '# Sub A');
    fs.writeFileSync(path.join(repoDir, 'skills', 'sub-b', 'SKILL.md'), '# Sub B');

    const agent = { id: 'codex', name: 'Codex', skillsDir };
    const skill = {
      id: 'demo-pack',
      name: 'demo-pack',
      description: 'Demo pack',
      strategy: 'pack',
      packSkillsDir: 'skills',
      detectMarkerSkills: ['sub-a'],
      knownPackSkills: ['sub-a', 'sub-b']
    };

    await installSkillForAgent(skill, agent, repoDir, 'abc123');
    assert.ok(fs.existsSync(path.join(skillsDir, 'sub-a', 'SKILL.md')));
    assert.ok(fs.existsSync(path.join(skillsDir, 'sub-b', 'SKILL.md')));

    await uninstallSkillForAgent(skill, agent);
    assert.ok(!fs.existsSync(path.join(skillsDir, 'sub-a')));
    assert.ok(!fs.existsSync(path.join(skillsDir, 'sub-b')));
    assert.ok(fs.existsSync(path.join(unrelatedDir, 'SKILL.md')));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('inspectMatrix detects Claude external marketplace plugins as read-only', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-ext-'));
  try {
    const claudeDir = path.join(tmp, '.claude');
    fs.mkdirSync(path.join(claudeDir, 'plugins'), { recursive: true });
    fs.writeFileSync(
      path.join(claudeDir, 'plugins', 'installed_plugins.json'),
      JSON.stringify({ plugins: { 'superpowers@obra': { version: '1.0.0' } } })
    );

    const agent = {
      id: 'claude',
      name: 'Claude Code',
      skillsDir: path.join(claudeDir, 'skills'),
      installedPluginsPath: path.join(claudeDir, 'plugins', 'installed_plugins.json')
    };
    const catalog = {
      skills: [
        {
          id: 'superpowers',
          strategy: 'pack',
          packSkillsDir: 'skills',
          detectMarkerSkills: ['using-superpowers']
        }
      ]
    };

    const matrix = inspectMatrix(catalog, [agent]);
    assert.equal(matrix.superpowers.claude.installed, true);
    assert.equal(matrix.superpowers.claude.externalMarketplace, true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('security validators block path traversal, bad repo URLs, and flag-like branches', () => {
  assert.throws(() => resolveInside('/tmp/repo', '../etc/passwd'), /Path traversal/i);
  assert.throws(() => assertSafeSkillId('..'), /Invalid skill id/i);
  assert.throws(() => parseGitHubRepo('file:///etc/passwd'), /Unsupported GitHub URL/i);
  assert.throws(() => validateBranchName('--upload-pack=evil'), /Invalid branch name/i);

  const multiYaml = '---\nname: test\ndescription: |\n  Multi-line description\n---\nBody';
  const normalized = normalizeSkillFrontmatter(multiYaml, 'test', 'Fallback');
  assert.match(normalized, /Multi-line description/);
});
