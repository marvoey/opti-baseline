import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { DOCS_SOURCE_FILES, findLine, isDocsSourceFile, isFocused, readSourceFile, sliceLines } from '@/lib/docs/codeSnippet';

test('sliceLines returns an inclusive 1-based range and clamps to the file', () => {
  assert.equal(sliceLines('a\nb\nc\nd', 2, 3), 'b\nc');
  assert.equal(sliceLines('a\r\nb\r\nc', 1, 2), 'a\nb');
  assert.equal(sliceLines('a\nb', 2, 99), 'b');
  assert.throws(() => sliceLines('a\nb', 3, 2));
  assert.throws(() => sliceLines('a\nb', 5, 9));
});

test('isFocused checks every range, ends included', () => {
  assert.equal(isFocused(5, [[1, 2], [5, 6]]), true);
  assert.equal(isFocused(6, [[5, 6]]), true);
  assert.equal(isFocused(7, [[5, 6]]), false);
  assert.equal(isFocused(1, []), false);
});

test('only allow-listed files can be read', () => {
  assert.equal(isDocsSourceFile('proxy.ts'), true);
  for (const bad of ['.env', '.env.example', '../secrets.txt', 'C:/Windows/win.ini', '/etc/passwd', 'proxy.ts/../.env']) {
    assert.equal(isDocsSourceFile(bad), false, bad);
    assert.throws(() => readSourceFile(bad), /Not a documented source file/);
  }
});

test('readSourceFile reads the real file', () => {
  // Found by its text, not a fixed line number, so editing a comment in proxy.ts does not break this test.
  const source = readSourceFile('proxy.ts');
  const line = findLine(source, 'export function proxy');
  assert.match(sliceLines(source, line, line), /^export function proxy\(/);
});

test('the allow-list holds exactly the files the /docs pages show', () => {
  // A file a page shows but the list lacks fails the build (readSourceFile throws while the static
  // page renders). This catches the other direction: a listed file no page shows any more, which
  // would stay readable for nothing.
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? walk(join(dir, name)) : [join(dir, name)]));
  const pages = walk(join(process.cwd(), 'app', 'docs')).filter((f) => f.endsWith('.tsx')).map((f) => readFileSync(f, 'utf8')).join('\n');
  const unused = DOCS_SOURCE_FILES.filter((file) => !pages.includes(`'${file}'`));
  assert.deepEqual(unused, []);
});

test('findLine finds the first matching line at or after a start line', () => {
  const src = 'a\nfoo\nb\nfoo bar';
  assert.equal(findLine(src, 'foo'), 2);
  assert.equal(findLine(src, 'foo', 3), 4);
  assert.throws(() => findLine(src, 'missing'), /not found/);
});

test('findLine treats a leading ^ as "line starts with"', () => {
  const src = 'function f() {\n  if (x) {\n  }\n}';
  assert.equal(findLine(src, '}'), 3);
  assert.equal(findLine(src, '^}'), 4);
});
