import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { SITE_CONFIG_PATH, siteConfigSource } from '../scripts/lib/site-config-file.mjs';
import { DEFAULT_SITE_CONFIG, localizeConfig, resolveSiteConfig, type SiteConfigInput } from '@/lib/siteConfig';

/**
 * The site/site.config.ts that `yarn site:new` writes into a new demo (scripts/lib/site-config-file.mjs).
 * Each generated file is written to a temp folder and imported for real, so a name that breaks the
 * string literal fails here, not in a new demo's first `yarn dev`.
 */

const YEAR = new Date().getFullYear();

async function load(name: string): Promise<SiteConfigInput> {
  const dir = mkdtempSync(join(tmpdir(), 'site-config-'));
  try {
    const file = join(dir, 'site.config.ts');
    writeFileSync(file, siteConfigSource(name));
    const mod = (await import(pathToFileURL(file).href)) as { default: SiteConfigInput };
    return mod.default;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('site config file: the path is the one the app reads', () => {
  assert.equal(SITE_CONFIG_PATH, 'site/site.config.ts');
});

test('site config file: sets the name and nothing else', async () => {
  const config = await load('Acme Corp');
  assert.deepEqual(config, { name: 'Acme Corp' });
});

test('site config file: any name survives as a string literal', async () => {
  const names = [
    'Acme "Corp"',
    "O'Brien & Sons",
    'Back\\slash ${notATemplate}',
    'Zürich Försäkring Ab',
    'Line\u2028Separator',
    '</script><b>',
    '  Trimmed  ',
  ];
  for (const name of names) {
    const config = await load(name);
    assert.equal(config.name, name.trim(), `name ${JSON.stringify(name)}`);
  }
});

test('site config file: the name fills title, logo text, social alt and copyright; the rest is neutral', async () => {
  const resolved = resolveSiteConfig(await load('Acme Corp'));
  const en = localizeConfig(resolved, 'en', 'en');
  assert.equal(en.title, 'Acme Corp');
  assert.equal(en.logoAlt, 'Acme Corp');
  assert.equal(en.ogImage.alt, 'Acme Corp');
  assert.equal(en.footerLegal, `\u00A9 ${YEAR} Acme Corp`);
  assert.equal(resolved.logoSrc, '', 'no logo image: the header shows the name as text');
  assert.deepEqual(resolved.footerColumns, DEFAULT_SITE_CONFIG.footerColumns);
  assert.deepEqual(resolved.topNavLinks, DEFAULT_SITE_CONFIG.topNavLinks);
  assert.equal(resolved.brandColor, DEFAULT_SITE_CONFIG.brandColor);
});

test('site config file: carries none of the base sample brand', () => {
  const source = siteConfigSource('Acme Corp');
  assert.doesNotMatch(source, /Optimizely/);
  assert.match(source, /satisfies SiteConfigInput/);
  assert.match(source, /^import type \{ SiteConfigInput \} from '@\/lib\/siteConfig';/);
});

test('site config file: a missing name is refused', () => {
  assert.throws(() => siteConfigSource(''), /site name is required/);
  assert.throws(() => siteConfigSource('   '), /site name is required/);
  assert.throws(() => siteConfigSource(undefined), /site name is required/);
});
