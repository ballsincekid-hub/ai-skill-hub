import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const STATE_FILENAME = '.ai-skill-hub.json';

function exists(p) {
  try {
    return fs.existsSync(p);
  } catch {
    return false;
  }
}

export function resolveInside(baseDir, relPath) {
  const base = path.resolve(baseDir);
  const resolved = path.resolve(base, relPath);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) {
    throw new Error(`Path traversal detected: "${relPath}" escapes "${baseDir}"`);
  }
  return resolved;
}

export function assertSafeSkillId(skillId) {
  if (typeof skillId !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9-_]*$/.test(skillId)) {
    throw new Error(`Invalid skill id: "${skillId}"`);
  }
  return skillId;
}

export function readHubState(skillsDir) {
  const filePath = path.join(skillsDir, STATE_FILENAME);
  if (!exists(filePath)) {
    return { version: 1, managed: {} };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return {
      version: parsed.version || 1,
      managed: parsed.managed && typeof parsed.managed === 'object' ? parsed.managed : {}
    };
  } catch {
    return { version: 1, managed: {} };
  }
}

export function writeHubState(skillsDir, state) {
  fs.mkdirSync(skillsDir, { recursive: true });
  const filePath = path.join(skillsDir, STATE_FILENAME);
  const tmpPath = `${filePath}.tmp-${Date.now()}`;
  fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

/**
 * Ensures SKILL.md has valid YAML frontmatter with `name` matching `folderName`
 * and a non-empty `description` (preserving multiline YAML descriptions).
 */
export function normalizeSkillFrontmatter(content, folderName, fallbackDesc = 'Curated AI skill.') {
  const normalizedLineEndings = content.replace(/\r\n/g, '\n');
  const safeDesc = (fallbackDesc || 'Curated AI skill.').replace(/\r?\n/g, ' ').trim();
  const match = normalizedLineEndings.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);

  if (!match) {
    return `---\nname: ${folderName}\ndescription: ${JSON.stringify(safeDesc)}\n---\n\n${normalizedLineEndings}`;
  }

  const rawFrontmatter = match[1];
  const body = match[2];
  const lines = rawFrontmatter.split('\n');
  let hasName = false;
  let hasDesc = false;

  const updatedLines = lines.map((line, idx) => {
    if (/^name\s*:/.test(line)) {
      hasName = true;
      return `name: ${folderName}`;
    }
    if (/^description\s*:/.test(line)) {
      const val = line.replace(/^description\s*:\s*/, '').trim();
      hasDesc = true;
      // Support YAML multiline block scalars (| or >) if next line is indented
      if (val === '|' || val === '>' || val === '|-' || val === '>-') {
        const nextLine = lines[idx + 1] || '';
        if (/^\s+\S/.test(nextLine)) return line;
      }
      if (val && val !== '""' && val !== "''") {
        return line;
      }
      return `description: ${JSON.stringify(safeDesc)}`;
    }
    return line;
  });

  if (!hasName) updatedLines.unshift(`name: ${folderName}`);
  if (!hasDesc) updatedLines.push(`description: ${JSON.stringify(safeDesc)}`);

  return `---\n${updatedLines.join('\n')}\n---\n${body}`;
}

function normalizeSkillFolder(skillDir, folderName, fallbackDesc) {
  const skillMdPath = path.join(skillDir, 'SKILL.md');
  if (exists(skillMdPath)) {
    const raw = fs.readFileSync(skillMdPath, 'utf8');
    const fixed = normalizeSkillFrontmatter(raw, folderName, fallbackDesc);
    if (fixed !== raw) {
      fs.writeFileSync(skillMdPath, fixed, 'utf8');
    }
  }
}

function findSkillDirs(rootDir) {
  const results = [];
  if (!exists(rootDir)) return results;

  const walk = (dir) => {
    if (exists(path.join(dir, 'SKILL.md'))) {
      results.push({ name: path.basename(dir), dir });
      return;
    }
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory() && entry.name !== '.git') {
        walk(path.join(dir, entry.name));
      }
    }
  };

  walk(rootDir);
  return results;
}
async function copyDirFiltered(src, dest) {
  await fsp.cp(src, dest, {
    recursive: true,
    filter: (sourcePath) => path.basename(sourcePath) !== '.git'
  });
}

async function renameWithWindowsFallback(src, dest) {
  const delays = [80, 200, 400];
  for (let i = 0; i <= delays.length; i++) {
    try {
      await fsp.rename(src, dest);
      return;
    } catch (err) {
      const isWinLock = err && (err.code === 'EPERM' || err.code === 'EBUSY' || err.code === 'EACCES');
      if (!isWinLock) throw err;
      if (i < delays.length) {
        await new Promise((r) => setTimeout(r, delays[i]));
      } else {
        // Fallback when Windows Defender / IDE file watcher locks directory rename
        await fsp.cp(src, dest, { recursive: true, force: true });
        return;
      }
    }
  }
}

async function atomicReplaceDir(srcDir, destDir, normalizeFolderName, fallbackDesc) {
  const parent = path.dirname(destDir);
  await fsp.mkdir(parent, { recursive: true });
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const stagingDir = `${destDir}.staging-${suffix}`;
  const backupDir = `${destDir}.backup-${suffix}`;

  try {
    await copyDirFiltered(srcDir, stagingDir);
    if (normalizeFolderName) {
      normalizeSkillFolder(stagingDir, normalizeFolderName, fallbackDesc);
    }

    const hadTarget = exists(destDir);
    if (hadTarget) {
      await renameWithWindowsFallback(destDir, backupDir);
      if (exists(destDir)) {
        await fsp.rm(destDir, { recursive: true, force: true });
      }
    }
    try {
      await renameWithWindowsFallback(stagingDir, destDir);
      if (hadTarget && exists(backupDir)) {
        await fsp.rm(backupDir, { recursive: true, force: true }).catch(() => {});
      }
    } catch (swapErr) {
      if (hadTarget && exists(backupDir) && !exists(destDir)) {
        await renameWithWindowsFallback(backupDir, destDir).catch(() => {});
      }
      throw swapErr;
    }
  } finally {
    if (exists(stagingDir)) {
      await fsp.rm(stagingDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}

function detectExternalMarketplace(skill, agent) {
  if (agent.id === 'claude' && agent.installedPluginsPath && exists(agent.installedPluginsPath)) {
    try {
      const data = JSON.parse(fs.readFileSync(agent.installedPluginsPath, 'utf8'));
      const plugins = data.plugins || data;
      const keys = Object.keys(plugins || {});
      const matched = keys.find((k) => k === skill.id || k.startsWith(`${skill.id}@`) || k.includes(`/${skill.id}`));
      if (matched) {
        return {
          installed: true,
          externalMarketplace: true,
          externalHint: `ติดตั้งผ่าน Claude Marketplace เดิม (${matched}) — หากต้องการให้ ai-skill-hub จัดการแทน ให้รัน /plugin uninstall ${matched} ใน Claude Code`
        };
      }
    } catch {
      // Ignore malformed external file
    }
  }

  if (agent.id === 'codex' && agent.pluginsCacheDir && exists(agent.pluginsCacheDir)) {
    try {
      const entries = fs.readdirSync(agent.pluginsCacheDir, { withFileTypes: true });
      const matched = entries.find((e) => e.isDirectory() && e.name.toLowerCase().includes(skill.id.toLowerCase()));
      if (matched) {
        return {
          installed: true,
          externalMarketplace: true,
          externalHint: `ติดตั้งผ่าน Codex Plugin Cache เดิม (${matched.name})`
        };
      }
    } catch {
      // Ignore
    }
  }

  return null;
}

/**
 * Inspects current on-disk installation state across all detected agents and catalog skills.
 */
export function inspectMatrix(catalog, detectedAgents) {
  const matrix = {};

  for (const skill of catalog.skills) {
    matrix[skill.id] = {};

    for (const agent of detectedAgents) {
      const hubState = readHubState(agent.skillsDir);
      const managedEntry = hubState.managed[skill.id] || null;
      let installed = false;
      let managed = Boolean(managedEntry);

      if (skill.strategy === 'single' || skill.strategy === 'per-agent') {
        const directSkillMd = path.join(agent.skillsDir, skill.id, 'SKILL.md');
        if (exists(directSkillMd)) {
          installed = true;
        }
      } else if (skill.strategy === 'pack') {
        if (managedEntry && Array.isArray(managedEntry.installedPaths)) {
          installed = managedEntry.installedPaths.some((p) => exists(p));
        }
        if (!installed && agent.id === 'antigravity' && agent.pluginsDir) {
          if (exists(path.join(agent.pluginsDir, skill.id))) {
            installed = true;
          }
        }
        if (!installed && Array.isArray(skill.detectMarkerSkills)) {
          installed = skill.detectMarkerSkills.some((marker) =>
            exists(path.join(agent.skillsDir, marker, 'SKILL.md'))
          );
        }
      }

      if (!installed) {
        const ext = detectExternalMarketplace(skill, agent);
        if (ext) {
          matrix[skill.id][agent.id] = {
            installed: true,
            managed: false,
            commitSha: null,
            installedAt: null,
            externalMarketplace: true,
            externalHint: ext.externalHint
          };
          continue;
        }
      }

      matrix[skill.id][agent.id] = {
        installed,
        managed,
        commitSha: managedEntry?.commitSha || null,
        installedAt: managedEntry?.installedAt || null,
        externalMarketplace: false,
        externalHint: null
      };
    }
  }

  return matrix;
}

/**
 * Installs a skill from a fetched temporary repo directory to a specific agent (non-blocking).
 */
export async function installSkillForAgent(skill, agent, repoDir, commitSha) {
  assertSafeSkillId(skill.id);
  const installedPaths = [];

  if (skill.strategy === 'single' || skill.strategy === 'per-agent') {
    const subpath =
      skill.strategy === 'single'
        ? skill.subpath || '.'
        : (skill.agentSubpaths && skill.agentSubpaths[agent.id]) || skill.defaultSubpath || '.';
    const srcDir = resolveInside(repoDir, subpath);
    if (!exists(srcDir)) {
      throw new Error(`Source subpath "${subpath}" not found in repo for ${skill.id}`);
    }
    const destDir = resolveInside(agent.skillsDir, skill.id);
    await atomicReplaceDir(srcDir, destDir, skill.id, skill.description);
    installedPaths.push(destDir);
  } else if (skill.strategy === 'pack') {
    if (agent.id === 'antigravity' && agent.pluginsDir) {
      const pluginDest = resolveInside(agent.pluginsDir, skill.id);
      await atomicReplaceDir(repoDir, pluginDest, null, skill.description);

      // Ensure plugin.json exists for Antigravity
      const pluginJsonPath = path.join(pluginDest, 'plugin.json');
      if (!exists(pluginJsonPath)) {
        await fsp.writeFile(
          pluginJsonPath,
          JSON.stringify({ name: skill.id, version: '1.0.0', description: skill.description || skill.name }, null, 2),
          'utf8'
        );
      }

      // Ensure skills/ at plugin root contains flat <subSkillName>/SKILL.md for Antigravity
      const packSkillsPath = resolveInside(repoDir, skill.packSkillsDir);
      const destSkillsRoot = path.join(pluginDest, 'skills');
      const foundSkills = findSkillDirs(packSkillsPath);
      const hasNestedSkills = foundSkills.some((f) => path.dirname(f.dir) !== packSkillsPath);

      if (hasNestedSkills) {
        await fsp.rm(destSkillsRoot, { recursive: true, force: true });
        await fsp.mkdir(destSkillsRoot, { recursive: true });
        for (const found of foundSkills) {
          assertSafeSkillId(found.name);
          const flatDest = resolveInside(destSkillsRoot, found.name);
          await copyDirFiltered(found.dir, flatDest);
          normalizeSkillFolder(flatDest, found.name, skill.description);
        }
      } else {
        const destPackSkills = resolveInside(pluginDest, skill.packSkillsDir);
        for (const found of findSkillDirs(destPackSkills)) {
          normalizeSkillFolder(found.dir, found.name, skill.description);
        }
      }
      installedPaths.push(pluginDest);
    } else {
      const packSrcRoot = resolveInside(repoDir, skill.packSkillsDir);
      if (!exists(packSrcRoot)) {
        throw new Error(`Pack directory "${skill.packSkillsDir}" not found in repo for ${skill.id}`);
      }
      const subSkills = findSkillDirs(packSrcRoot);
      for (const sub of subSkills) {
        assertSafeSkillId(sub.name);
        const subDest = resolveInside(agent.skillsDir, sub.name);
        await atomicReplaceDir(sub.dir, subDest, sub.name, skill.description);
        installedPaths.push(subDest);
      }
    }
  }

  const hubState = readHubState(agent.skillsDir);
  hubState.managed[skill.id] = {
    installedAt: new Date().toISOString(),
    commitSha: commitSha || null,
    installedPaths
  };
  writeHubState(agent.skillsDir, hubState);

  return installedPaths;
}

/**
 * Cleanly uninstalls a skill (and all sub-skills for packs) for a specific agent (non-blocking).
 */
export async function uninstallSkillForAgent(skill, agent) {
  const hubState = readHubState(agent.skillsDir);
  const managedEntry = hubState.managed[skill.id];
  const pathsToRemove = new Set();

  if (managedEntry && Array.isArray(managedEntry.installedPaths)) {
    for (const p of managedEntry.installedPaths) {
      pathsToRemove.add(p);
    }
  }

  if (skill.strategy === 'single' || skill.strategy === 'per-agent') {
    pathsToRemove.add(path.join(agent.skillsDir, skill.id));
  } else if (skill.strategy === 'pack') {
    if (agent.id === 'antigravity' && agent.pluginsDir) {
      pathsToRemove.add(path.join(agent.pluginsDir, skill.id));
    }
    const known = new Set([
      ...(Array.isArray(skill.knownPackSkills) ? skill.knownPackSkills : []),
      ...(Array.isArray(skill.detectMarkerSkills) ? skill.detectMarkerSkills : [])
    ]);
    for (const subName of known) {
      pathsToRemove.add(path.join(agent.skillsDir, subName));
    }
  }

  const removed = [];
  for (const target of pathsToRemove) {
    if (exists(target)) {
      await fsp.rm(target, { recursive: true, force: true });
      removed.push(target);
    }
  }

  if (hubState.managed[skill.id]) {
    delete hubState.managed[skill.id];
    writeHubState(agent.skillsDir, hubState);
  }

  return removed;
}
