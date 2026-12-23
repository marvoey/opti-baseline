import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  areaOf,
  buildFingerprint,
  checkEnv,
  describeDrift,
  diffFingerprints,
  fingerprintTemplate,
  fingerprintType,
  formatCheck,
  isDemoOwned,
  parseNameStatus,
  parseNumstat,
  pickBase,
  summarizeChanges,
  unprefixedKeys,
} from '../scripts/lib/site-check-core.mjs';

/**
 * site:check (scripts/site-check.ts): which files a demo changed outside site/ (information) and whether the
 * CMS definition of a shared type changed (the one failure). The git calls live in the script; everything that
 * decides something is here and pure.
 */

// ---- files --------------------------------------------------------------------------------------------------

test('demo-owned files: site/, public/, .env and the favicon; everything else is the base', () => {
  for (const p of ['site/site.config.ts', 'site/pages/home.json', 'public/logo.svg', '.env', '.env.local', 'app/favicon.ico']) assert.equal(isDemoOwned(p), true, p);
  for (const p of ['cms/StdHero.tsx', 'app/layout.tsx', 'package.json', 'sitemap/site.ts', 'public-api/x.ts', 'app/favicon.icon']) assert.equal(isDemoOwned(p), false, p);
});

test('areas: the core blocks are told apart from other cms files, the rest are grouped by folder', () => {
  assert.equal(areaOf('cms/StdHero.tsx'), 'core blocks (cms/Std*)');
  assert.equal(areaOf('cms/stdShared.ts'), 'core blocks (cms/Std*)');
  assert.equal(areaOf('cms/Page.tsx'), 'cms types and renderers');
  assert.equal(areaOf('app/_components/Footer.tsx'), 'app');
  assert.equal(areaOf('lib/siteConfig.ts'), 'lib');
  assert.equal(areaOf('scripts/cms-push.mjs'), 'scripts');
  assert.equal(areaOf('tests/cmsGuard.test.ts'), 'tests');
  assert.equal(areaOf('PLAYBOOK.md'), 'docs');
  assert.equal(areaOf('package.json'), 'config and root files');
});

test('git output is parsed: name-status without renames, numstat with binary files', () => {
  assert.deepEqual(parseNameStatus('M\tcms/StdHero.tsx\nA\tsite/pages/home.json\nD\told file.txt\n'), [
    { status: 'M', path: 'cms/StdHero.tsx' },
    { status: 'A', path: 'site/pages/home.json' },
    { status: 'D', path: 'old file.txt' },
  ]);
  const n = parseNumstat('14\t3\tcms/StdHero.tsx\n-\t-\tpublic/logo.png\n');
  assert.deepEqual(n.get('cms/StdHero.tsx'), { added: 14, deleted: 3 });
  assert.deepEqual(n.get('public/logo.png'), { added: null, deleted: null });
});

test('changes: base files come first, untracked files are included, sizes are attached', () => {
  const rows = summarizeChanges({
    tracked: parseNameStatus('M\tsite/theme.css\nM\tcms/StdHero.tsx\nM\tapp/layout.tsx'),
    untracked: ['site/pages/home.json', 'lib/new.ts'],
    numstat: parseNumstat('5\t1\tcms/StdHero.tsx'),
  });
  assert.deepEqual(rows.map((r) => r.path), ['app/layout.tsx', 'cms/StdHero.tsx', 'lib/new.ts', 'site/pages/home.json', 'site/theme.css']);
  assert.equal(rows.find((r) => r.path === 'cms/StdHero.tsx')!.added, 5);
  assert.equal(rows.find((r) => r.path === 'lib/new.ts')!.untracked, true);
  assert.equal(rows.filter((r) => r.demo).length, 2);
});

test('base branch: the candidate with the fewest commits since the merge base wins; no merge base is skipped', () => {
  const picked = pickBase([
    { ref: 'main', mergeBase: 'aaa', ahead: 31 },
    { ref: 'cleanup/v2', mergeBase: 'bbb', ahead: 4 },
    { ref: 'origin/main', mergeBase: null, ahead: Infinity },
  ]);
  assert.equal(picked!.ref, 'cleanup/v2');
  assert.equal(pickBase([{ ref: 'main', mergeBase: null, ahead: Infinity }]), null);
  assert.equal(pickBase([]), null);
});

// ---- definitions --------------------------------------------------------------------------------------------

const hero = () => ({
  key: 'StdHero',
  baseType: '_component',
  displayName: '[STD] Hero',
  compositionBehaviors: ['sectionEnabled', 'elementEnabled'],
  mayContainTypes: [] as string[],
  properties: {
    Headline: { type: 'string', displayName: 'Headline', description: 'The h1', isLocalized: true, sortOrder: 20 },
    Image: { type: 'contentReference', allowedTypes: ['_image'] },
    Cards: { type: 'array', items: { type: 'component', contentType: { key: 'StdCardItem' } } },
    Width: { type: 'string', enum: [{ value: 'full', displayName: 'Full' }, { value: 'narrow', displayName: 'Narrow' }] },
  },
});
const heroStyles = () => ({
  key: 'StdHeroStyles',
  contentType: 'StdHero',
  isDefault: true,
  settings: { layout: { displayName: 'Layout', editor: 'select', choices: { imageRight: { displayName: 'Image right' }, centered: { displayName: 'Centered' } } } },
});
const fp = (type = hero(), tpl = heroStyles()) => buildFingerprint({ contentTypes: [type], displayTemplates: [tpl] });

test('fingerprint: what other demos depend on is in it, labels and ordering are not', () => {
  const t = fingerprintType(hero());
  assert.equal(t.baseType, '_component');
  assert.deepEqual(t.behaviors, ['elementEnabled', 'sectionEnabled'], 'sorted');
  assert.deepEqual(t.mayContain, [], 'an explicit empty list is kept: it is not the same as unset');
  assert.deepEqual(t.properties.Headline, { type: 'string', localized: true });
  assert.deepEqual(t.properties.Image, { type: 'contentReference', allowed: ['_image'] });
  assert.equal(t.properties.Cards.items, 'component:StdCardItem', 'an item type given as an object or as a key reads the same');
  assert.deepEqual(t.properties.Width.enum, ['full', 'narrow']);
  const tpl = fingerprintTemplate(heroStyles());
  assert.deepEqual(tpl.settings.layout, { editor: 'select', choices: ['centered', 'imageRight'] });
});

test('no difference: labels, descriptions and sort order can change freely', () => {
  const relabelled = hero();
  relabelled.displayName = 'Hero banner';
  relabelled.properties.Headline.displayName = 'Title';
  relabelled.properties.Headline.sortOrder = 99;
  const relabelledTpl = heroStyles();
  relabelledTpl.settings.layout.displayName = 'Arrangement';
  assert.deepEqual(diffFingerprints(fp(), fp(relabelled, relabelledTpl)), []);
});

test('drift: a removed field, a changed type, a dropped style choice, a new required flag and a narrowed allowed list are all caught', () => {
  const removed = hero();
  delete (removed.properties as Record<string, unknown>).Headline;
  assert.deepEqual(diffFingerprints(fp(), fp(removed)).map((d) => `${d.kind} ${d.path}`), ['removed types.StdHero.properties.Headline']);

  const retyped = hero();
  retyped.properties.Headline.type = 'richText';
  assert.deepEqual(diffFingerprints(fp(), fp(retyped)).map((d) => `${d.kind} ${d.path}`), ['changed types.StdHero.properties.Headline.type']);

  const tpl = heroStyles();
  delete (tpl.settings.layout.choices as Record<string, unknown>).centered;
  assert.deepEqual(diffFingerprints(fp(), fp(hero(), tpl)).map((d) => d.kind), ['changed'], 'the choice list changed');

  const required = hero();
  (required.properties.Headline as Record<string, unknown>).isRequired = true;
  assert.equal(diffFingerprints(fp(), fp(required))[0].kind, 'added', 'making a field required is a new fact about it');

  const narrowed = hero();
  narrowed.mayContainTypes = ['StdHero'];
  assert.equal(diffFingerprints(fp(), fp(narrowed)).length, 1);
});

test('drift: a new field or a whole new type shows as added (allowed in the base, never in a demo)', () => {
  const more = hero();
  (more.properties as Record<string, unknown>).Badge = { type: 'string', isLocalized: true };
  assert.deepEqual(diffFingerprints(fp(), fp(more)).map((d) => `${d.kind} ${d.path}`), ['added types.StdHero.properties.Badge']);
  const extra = buildFingerprint({ contentTypes: [hero(), { ...hero(), key: 'StdOther' }], displayTemplates: [heroStyles()] });
  assert.deepEqual(diffFingerprints(fp(), extra).map((d) => `${d.kind} ${d.path}`), ['added types.StdOther']);
});

test('drift is described one line per difference', () => {
  const retyped = hero();
  retyped.properties.Headline.type = 'richText';
  const lines = describeDrift(diffFingerprints(fp(), fp(retyped)));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /changed types\.StdHero\.properties\.Headline\.type  \("string" -> "richText"\)/);
});

// ---- the worktree -------------------------------------------------------------------------------------------

const GOOD_ENV = { SITE_BRANCH: 'acme', SITE_PREFIX: 'Acme', PORT: '3040', DEPLOYED_URL: 'http://localhost:3040', HOME_PAGE_CONTENT_ID: 'a', ASSET_BASE_FOLDER_ID: 'b' };

test('.env: a proper site worktree gives no warning; a missing key, another branch or a bad prefix does', () => {
  assert.deepEqual(checkEnv(GOOD_ENV, 'acme'), []);
  assert.match(checkEnv({ ...GOOD_ENV, PORT: '' }, 'acme')[0], /missing PORT/);
  assert.match(checkEnv(GOOD_ENV, 'corel')[0], /SITE_BRANCH is "acme" but the checked-out branch is "corel"/);
  assert.deepEqual(checkEnv(GOOD_ENV, 'HEAD'), [], 'a detached HEAD cannot be compared');
  assert.match(checkEnv({ ...GOOD_ENV, SITE_PREFIX: '9x' }, 'acme')[0], /SITE_PREFIX/);
});

test('type keys: everything a demo defines starts with its prefix', () => {
  assert.deepEqual(unprefixedKeys(['AcmeHero', 'AcmeHeroStyles'], 'Acme'), []);
  assert.deepEqual(unprefixedKeys(['AcmeHero', 'Hero', 'StdHero'], 'Acme'), ['Hero', 'StdHero']);
  assert.deepEqual(unprefixedKeys(['Hero'], null), [], 'no prefix, nothing to compare');
});

// ---- the report ---------------------------------------------------------------------------------------------

test('report: files outside site/ are listed, shared drift fails, and a clean branch says OK', () => {
  const changes = summarizeChanges({ tracked: parseNameStatus('M\tcms/StdHero.tsx\nM\tsite/theme.css'), numstat: parseNumstat('5\t1\tcms/StdHero.tsx') });
  const clean = formatCheck({ site: 'acme', branch: 'acme', base: { ref: 'cleanup/v2', mergeBase: 'abcdef123456', ahead: 3 }, changes, safety: ['✓ shared type definitions unchanged'], env: [], failures: 0 });
  assert.match(clean, /Changed files: 2  \(1 in site\/, public\/ or favicon; 1 outside\)/);
  assert.match(clean, /M  cms\/StdHero\.tsx\s+\+5 -1\s+core blocks \(cms\/Std\*\)/);
  assert.match(clean, /cut from cleanup\/v2 at abcdef1, 3 commit\(s\) since/);
  assert.match(clean, /OK: no shared CMS definition changed\./);
  const failed = formatCheck({ branch: 'acme', changes, safety: ['✗ a shared type differs'], env: ['SITE_PREFIX missing'], failures: 2 });
  assert.match(failed, /FAILED: 2 problem\(s\)/);
  assert.match(failed, /! SITE_PREFIX missing/);
});
