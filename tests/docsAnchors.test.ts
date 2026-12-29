import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { findLine, readSourceFile } from '@/lib/docs/codeSnippet';

/**
 * The /docs/request-lifecycle page shows slices of this repo's real files, found by their TEXT (see
 * app/docs/_components/CodeFile.tsx). When code moves and the text the page looks for is gone, the page throws
 * while `next build` renders it: typecheck, lint and the other unit tests never run it, so the build was the first
 * place to notice. This test resolves every anchor of the page against the real files, the way CodeFile does, so
 * `yarn test` says which anchor broke and in which file.
 *
 * It reads the page's source: a `'file',` or `PAGE,` line starts a step, the first `{ start: ... }` after it is the
 * slice shown, and the ones after that are the parts lit up (searched for from the start of the slice).
 */

const PAGE_PATH = join('app', 'docs', 'request-lifecycle', 'page.tsx');
const source = readFileSync(join(process.cwd(), PAGE_PATH), 'utf8');

const PAGE_CONST = /const PAGE = '([^']+)'/.exec(source)?.[1];
const unescape = (text: string) => text.replace(/\\'/g, "'").replace(/\\\\/g, '\\');

// Groups: 1 a file name opening a step | 2 the PAGE constant opening a step | 3 and 4 the start and end of an anchor.
const TOKEN = /'([^'\n]+)',(?=\s*\{ start:)|\b(PAGE),(?=\s*\{ start:)|\{ start: '((?:[^'\\]|\\.)*)'(?:, end: '((?:[^'\\]|\\.)*)')? \}/g;

type Failure = string;

function checkAnchors(): { checked: number; failures: Failure[] } {
  const failures: Failure[] = [];
  let checked = 0;
  let file: string | null = null;
  let fileSource = '';
  let shown: number | null = null;

  for (const match of source.matchAll(TOKEN)) {
    const [, stepFile, stepPage, anchorStart, anchorEnd] = match;
    if (stepFile || stepPage) {
      file = stepFile ?? PAGE_CONST ?? null;
      shown = null;
      try {
        fileSource = file ? readSourceFile(file) : '';
      } catch (err) {
        failures.push(`${file}: ${(err as Error).message}`);
        file = null;
      }
      continue;
    }
    if (!file) continue;
    const start = unescape(anchorStart);
    const end = anchorEnd === undefined ? undefined : unescape(anchorEnd);
    const role = shown === null ? 'shown' : 'highlighted';
    try {
      const from = findLine(fileSource, start, shown ?? 1);
      if (end) findLine(fileSource, end, from);
      if (shown === null) shown = from;
      checked++;
    } catch {
      failures.push(`${file}: the ${role} part from ${JSON.stringify(start)}${end ? ` to ${JSON.stringify(end)}` : ''} is not in the file any more`);
      if (shown === null) file = null; // the rest of this step is measured against the slice that failed: skip it
    }
  }
  return { checked, failures };
}

test('the docs page really is read: its files and a good number of anchors are found', () => {
  assert.ok(PAGE_CONST, 'the PAGE constant is found');
  assert.ok(checkAnchors().checked >= 20, 'fewer than 20 anchors found: the page changed shape, update this test');
});

test('every anchor of /docs/request-lifecycle is still in the file it points at (the build renders this page)', () => {
  assert.deepEqual(checkAnchors().failures, []);
});
