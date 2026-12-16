import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { loadCatalog, validateCatalog } from '../src/catalog.js';

test('catalog.json loads and validates cleanly', () => {
  const catalog = loadCatalog(path.resolve('catalog.json'));
  assert.ok(catalog.categories.length >= 2);
  assert.ok(catalog.skills.length >= 3);
  const ids = catalog.skills.map((s) => s.id);
  assert.ok(ids.includes('superpowers'));
  assert.ok(ids.includes('impeccable'));
  assert.ok(ids.includes('ui-ux-pro-max'));
});

test('validateCatalog rejects unknown category reference', () => {
  assert.throws(
    () =>
      validateCatalog({
        categories: [{ id: 'workflow', name: 'Workflow' }],
        skills: [
          {
            id: 'x',
            name: 'x',
            category: 'missing',
            repoUrl: 'https://github.com/a/b',
            branch: 'main',
            strategy: 'single'
          }
        ]
      }),
    /unknown category/i
  );
});
