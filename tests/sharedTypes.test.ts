import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { stdContentTypes, stdDisplayTemplates } from '@/cms/stdRegistry';
import { describeDrift, diffFingerprints } from '../scripts/lib/site-check-core.mjs';
import { SNAPSHOT_PATH, currentFingerprint, sharedContentTypes, sharedDisplayTemplates } from '../scripts/lib/shared-types';

/**
 * The CMS definitions every demo shares are pinned in tests/fixtures/sharedTypes.json. `yarn site:check`
 * compares a demo with the snapshot its base had when it was cut, so a demo that renames a field is caught
 * there; this test makes the base itself change the snapshot on purpose (and in the same commit).
 */

const pinned = JSON.parse(readFileSync(join(process.cwd(), SNAPSHOT_PATH), 'utf8'));

test('the pinned snapshot equals the shared definitions in cms/', () => {
  const diffs = diffFingerprints(pinned, currentFingerprint());
  assert.deepEqual(
    describeDrift(diffs),
    [],
    'A shared CMS definition changed. Removing or changing a key, field, field type, enum value, style choice or allowed-types list is never allowed (every demo shares one CMS). ' +
      'If the change only ADDS a field or a type, run `yarn site:check --update-snapshot` and commit tests/fixtures/sharedTypes.json with it.',
  );
});

test('the snapshot covers the base types, the Std library and its display templates', () => {
  for (const key of ['BlankExperience', 'BlankSection', 'Page', 'RichTextBlock']) assert.ok(key in pinned.types, key);
  for (const t of stdContentTypes as unknown as { key: string }[]) assert.ok(t.key in pinned.types, t.key);
  for (const t of stdDisplayTemplates as unknown as { key: string }[]) assert.ok(t.key in pinned.templates, t.key);
  assert.equal(sharedContentTypes.length, Object.keys(pinned.types).length);
  assert.equal(sharedDisplayTemplates.length, Object.keys(pinned.templates).length);
});

test('the snapshot holds what a demo must not break: item types of lists, enums and the style choices', () => {
  assert.equal(pinned.types.StdCardGrid.properties.Cards.items, 'component:StdCardItem');
  assert.deepEqual(pinned.types.StdHero.properties.BlockWidth.enum, ['full', 'medium', 'narrow']);
  assert.deepEqual(pinned.templates.StdHeroStyles.settings.background.choices, ['brand', 'dark', 'light', 'muted']);
  assert.deepEqual(pinned.templates.StdHeroStyles.settings.layout.choices, ['centered', 'fullBleed', 'imageLeft', 'imageRight', 'textOnly']);
});

test('the snapshot is stable JSON: two writes of it are byte-identical', () => {
  assert.equal(JSON.stringify(currentFingerprint(), null, 2) + '\n', readFileSync(join(process.cwd(), SNAPSHOT_PATH), 'utf8').replace(/\r\n/g, '\n'));
});
