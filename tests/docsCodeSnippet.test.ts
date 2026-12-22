import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findLine, isDocsSourceFile, isFocused, readSourceFile, readSourceLines, sliceLines } from '@/lib/docs/codeSnippet';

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
    assert.throws(() => readSourceLines(bad, 1, 2), /Not a documented source file/);
  }
});

test('readSourceLines reads the real file', () => {
  // Found by its text, not a fixed line number, so editing a comment in proxy.ts does not break this test.
  const line = findLine(readSourceFile('proxy.ts'), 'export function proxy');
  assert.match(readSourceLines('proxy.ts', line, line), /^export function proxy\(/);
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
