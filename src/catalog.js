import fs from 'node:fs';
import path from 'node:path';

const VALID_STRATEGIES = new Set(['single', 'per-agent', 'pack']);

/**
 * Loads and validates catalog.json.
 */
export function loadCatalog(catalogPath = path.resolve(process.cwd(), 'catalog.json')) {
  const raw = fs.readFileSync(catalogPath, 'utf8');
  const data = JSON.parse(raw);
  validateCatalog(data);
  return data;
}

export function validateCatalog(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Catalog must be a JSON object.');
  }
  if (!Array.isArray(data.categories) || data.categories.length === 0) {
    throw new Error('Catalog must contain a non-empty "categories" array.');
  }
  if (!Array.isArray(data.skills)) {
    throw new Error('Catalog must contain a "skills" array.');
  }

  const categoryIds = new Set();
  for (const cat of data.categories) {
    if (!cat.id || !cat.name) {
      throw new Error('Each category must have "id" and "name".');
    }
    if (categoryIds.has(cat.id)) {
      throw new Error(`Duplicate category id: ${cat.id}`);
    }
    categoryIds.add(cat.id);
  }

  const skillIds = new Set();
  for (const skill of data.skills) {
    if (!skill.id || !skill.name || !skill.category || !skill.repoUrl || !skill.branch) {
      throw new Error(`Skill "${skill.id || 'unknown'}" is missing required fields.`);
    }
    if (skillIds.has(skill.id)) {
      throw new Error(`Duplicate skill id: ${skill.id}`);
    }
    skillIds.add(skill.id);

    if (!categoryIds.has(skill.category)) {
      throw new Error(`Skill "${skill.id}" references unknown category "${skill.category}".`);
    }
    if (!VALID_STRATEGIES.has(skill.strategy)) {
      throw new Error(`Skill "${skill.id}" has invalid strategy "${skill.strategy}".`);
    }
    if (skill.strategy === 'per-agent' && (!skill.agentSubpaths && !skill.defaultSubpath)) {
      throw new Error(`Skill "${skill.id}" (per-agent) must define agentSubpaths or defaultSubpath.`);
    }
    if (skill.strategy === 'pack' && !skill.packSkillsDir) {
      throw new Error(`Skill "${skill.id}" (pack) must define packSkillsDir.`);
    }
  }
}
