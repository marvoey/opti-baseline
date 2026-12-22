import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * The boundary between the base and a demo. A demo edits only site/** (plus assets in public/ and
 * .env); the app reads site/ through the seams below and nowhere else. If a new file needs something
 * from site/, extend the seam list here on purpose, in the same change, so the rule stays true.
 */

/** Files outside site/ that import from site/, and exactly what each imports. */
const SEAMS: Record<string, string[]> = {
  'lib/siteConfig.ts': ['site.config'], // the demo's settings, merged over the defaults
  'app/_components/SiteChrome.tsx': ['overrides'], // replaces TopNav / MainNav / Footer
  'app/_components/NotFoundContent.tsx': ['overrides'], // replaces the 404 message
  'app/_components/RootDocument.tsx': ['fonts'], // the typefaces
  'cms/registry.ts': ['blocks'], // the demo's own content types
  'lib/i18n/messages.ts': ['messages'], // the demo's UI text, laid over the base text
  'app/globals.css': ['theme.css'], // the demo's colours and CSS (@import)
};

const ROOT = process.cwd();

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === 'node_modules' || name === '.next') return [];
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const sources = [
  ...['app', 'lib', 'cms'].flatMap((d) => walk(join(ROOT, d))),
  join(ROOT, 'proxy.ts'),
  join(ROOT, 'next.config.ts'),
].filter((f) => /\.(ts|tsx|css)$/.test(f));

/**
 * What a file imports from site/, as the part after site/: `@/site/x` or a relative `../site/x`,
 * as `import ... from`, a bare `import '...'` (side effect), a dynamic `import('...')` or a CSS
 * `@import "..."`.
 */
function siteImports(source: string): string[] {
  const pattern = /(?:from\s+|import\s*\(?\s*)['"](?:@\/|(?:\.\.?\/)+)site\/([^'"]+)['"]/g;
  return [...new Set([...source.matchAll(pattern)].map((m) => m[1]))].sort();
}

test('the app reaches site/ only through the named seams', () => {
  const found: Record<string, string[]> = {};
  for (const file of sources) {
    const imports = siteImports(readFileSync(file, 'utf8'));
    if (imports.length) found[relative(ROOT, file).replaceAll('\\', '/')] = imports;
  }
  assert.deepEqual(found, SEAMS);
});

test('client components never import the server-only seams (overrides, blocks)', () => {
  const offenders = sources
    .filter((file) => /^\s*['"]use client['"]/.test(readFileSync(file, 'utf8')))
    .filter((file) => siteImports(readFileSync(file, 'utf8')).some((name) => name === 'overrides' || name.startsWith('blocks')))
    .map((file) => relative(ROOT, file));
  assert.deepEqual(offenders, []);
});
