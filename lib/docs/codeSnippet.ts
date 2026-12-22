import fs from 'node:fs';
import path from 'node:path';

/**
 * Helpers for the /docs pages: read a slice of one of this repo's own source files so the docs show
 * the real code (and cannot drift from it). Server-only (uses fs).
 *
 * Only files named in DOCS_SOURCE_FILES can be read. Callers pass hard-coded paths, never request
 * input, and the allow-list is checked anyway so a typo or later refactor cannot open the door to
 * other files (such as .env).
 */
export const DOCS_SOURCE_FILES = [
  'next.config.ts',
  'proxy.ts',
  'app/[locale]/layout.tsx',
  'app/[locale]/[[...slug]]/page.tsx',
  'app/_components/RootDocument.tsx',
  'app/_components/SiteChrome.tsx',
  'app/preview/page.tsx',
  'app/admin/layout.tsx',
  'cms/registry.ts',
  'cms/Page.tsx',
  'cms/RichText.tsx',
  'lib/cms/content.ts',
  'lib/locales.ts',
  'lib/site.ts',
] as const;

export type DocsSourceFile = (typeof DOCS_SOURCE_FILES)[number];

/** An inclusive range of 1-based line numbers. */
export type LineRange = readonly [from: number, to: number];

export function isDocsSourceFile(file: string): file is DocsSourceFile {
  return (DOCS_SOURCE_FILES as readonly string[]).includes(file);
}

/** Lines `from`..`to` (1-based, inclusive) of `source`, clamped to the file. Throws on an empty or reversed range. */
export function sliceLines(source: string, from: number, to: number): string {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const start = Math.max(1, Math.floor(from));
  const end = Math.min(lines.length, Math.floor(to));
  if (!(start <= end)) throw new Error(`Invalid line range ${from}-${to}`);
  return lines.slice(start - 1, end).join('\n');
}

/** True when `line` falls inside any of the ranges. */
export function isFocused(line: number, ranges: readonly LineRange[]): boolean {
  return ranges.some(([from, to]) => line >= from && line <= to);
}

/**
 * A place in a file, found by its text rather than a line number so the docs keep pointing at the
 * right code when the file changes: the first line at or after `after` (1-based) containing `text`.
 * A `text` that starts with `^` must instead match the start of the line (`^}` finds a closing brace
 * at column 0, which ends a top-level function).
 */
export function findLine(source: string, text: string, after = 1): number {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  for (let i = Math.max(1, after) - 1; i < lines.length; i++) {
    const hit = text.startsWith('^') ? lines[i].startsWith(text.slice(1)) : lines[i].includes(text);
    if (hit) return i + 1;
  }
  throw new Error(`Text not found in source: ${text}`);
}

/**
 * Read a whole allow-listed file, relative to the project root.
 *
 * The path is built from a variable, so Turbopack cannot tell which files this reads and, left to
 * itself, copies the whole project (every source file and public/) into the server build; `next build`
 * warns about it. `turbopackIgnore` switches that tracing off for this call. That is safe only while the
 * /docs pages are static: they are rendered once during `next build`, when the files are on disk, and
 * never read at runtime. If a /docs page ever becomes dynamic (reads cookies or headers, or uses
 * `export const dynamic = 'force-dynamic'`), the listed files would be missing from the deployed server
 * and that page would fail: then list them with `outputFileTracingIncludes` in next.config.ts instead.
 */
export function readSourceFile(file: string, root = process.cwd()): string {
  if (!isDocsSourceFile(file)) throw new Error(`Not a documented source file: ${file}`);
  return fs.readFileSync(path.join(/*turbopackIgnore: true*/ root, file), 'utf8');
}

/** Read lines `from`..`to` of an allow-listed file, relative to the project root. */
export function readSourceLines(file: string, from: number, to: number, root = process.cwd()): string {
  return sliceLines(readSourceFile(file, root), from, to);
}
