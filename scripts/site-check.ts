// `yarn site:check`: what did this demo branch change outside site/, and is the CMS definition of every shared
// type still the base's? Read only. Runs under tsx because it loads the type definitions in cms/.
//
//   yarn site:check                    the report (exit 1 only when a shared definition or a type key breaks the rules)
//   yarn site:check --json             the same as JSON
//   yarn site:check --base <ref>       compare with this branch instead of detecting it
//   yarn site:check --update-snapshot  (main and cleanup/* only) re-pin tests/fixtures/sharedTypes.json after an
//                                      additive change to a shared type; refuses removals and changes unless --force
//
// Files outside site/ are information, not failures: a demo may change base code (a block's render code, the
// chrome) when the brand needs it. The CMS definition of a shared type may not change from a demo: one CMS
// instance serves every demo (see AGENTS.md, "CMS safety"). The definitions are compared with the snapshot the
// base had when this branch was cut from it (git show <merge base>:tests/fixtures/sharedTypes.json), so editing
// the snapshot file in a demo cannot hide a change.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { siteBlocks } from '@/site/blocks';
import { BASE_BRANCH, ROOT, c, git, isBaselineBranch, parseArgs, siteContext } from './lib/cms-api.mjs';
import {
  checkEnv,
  describeDrift,
  diffFingerprints,
  formatCheck,
  parseNameStatus,
  parseNumstat,
  pickBase,
  summarizeChanges,
  unprefixedKeys,
} from './lib/site-check-core.mjs';
import { SNAPSHOT_PATH, currentFingerprint, sharedContentTypes } from './lib/shared-types';

const args = parseArgs() as unknown as Record<string, unknown>;
const ctx = siteContext();
const branch: string | null = ctx.branch;
const baseline = isBaselineBranch(branch);
const current = currentFingerprint();
const snapshotFile = join(ROOT, SNAPSHOT_PATH);
const counts = `${Object.keys(current.types).length} types, ${Object.keys(current.templates).length} display templates`;

/** Stable JSON: the fingerprint is built with sorted keys already. */
const serialise = (value: unknown) => JSON.stringify(value, null, 2) + '\n';

function updateSnapshot(): void {
  if (!baseline) {
    console.error(c.red(`site:check --update-snapshot: only on main or cleanup/*. This is "${branch}": a demo never changes the snapshot of the shared types.`));
    process.exitCode = 1;
    return;
  }
  const existing = existsSync(snapshotFile) ? JSON.parse(readFileSync(snapshotFile, 'utf8')) : null;
  const diffs = existing ? diffFingerprints(existing, current) : [];
  const breaking = diffs.filter((d: { kind: string }) => d.kind !== 'added');
  if (breaking.length && !args.force) {
    console.error(c.red('Refusing to re-pin: these changes remove or alter something other demos use (keys, field names and types are permanent):'));
    for (const line of describeDrift(breaking)) console.error(`  ${line}`);
    console.error('If you are sure (nothing was ever published with it), repeat with --force.');
    process.exitCode = 1;
    return;
  }
  writeFileSync(snapshotFile, serialise(current));
  console.log(`${c.green('✓')} ${SNAPSHOT_PATH} written (${counts}).`);
  for (const line of describeDrift(diffs)) console.log(`  ${line}`);
  if (!diffs.length) console.log('  no change.');
}

function candidateRefs(): string[] {
  if (typeof args.base === 'string') return [args.base];
  const cleanup = (git(['for-each-ref', '--format=%(refname:short)', 'refs/heads/cleanup/', 'refs/remotes/origin/cleanup/']) ?? '').split('\n').filter(Boolean);
  return [...new Set([BASE_BRANCH, `origin/${BASE_BRANCH}`, ...cleanup])].filter((r) => r !== branch && r !== `origin/${branch}`);
}

function check() {
  const safety: string[] = [];
  let failures = 0;
  let changes = null;
  let base = null;

  if (baseline) {
    // On the base itself there is nothing to be cut from: the code must simply equal the committed snapshot.
    const pinned = existsSync(snapshotFile) ? JSON.parse(readFileSync(snapshotFile, 'utf8')) : null;
    if (!pinned) safety.push(`! ${SNAPSHOT_PATH} does not exist: run yarn site:check --update-snapshot`);
    else {
      const diffs = diffFingerprints(pinned, current);
      if (diffs.length) {
        safety.push(`! the shared definitions differ from ${SNAPSHOT_PATH} (yarn test fails on this). If the change is deliberate and only adds, run yarn site:check --update-snapshot:`);
        for (const line of describeDrift(diffs).slice(0, 25)) safety.push(`    ${line}`);
      } else safety.push(`${c.green('✓')} shared definitions equal the pinned snapshot (${counts})`);
    }
  } else {
    const refs = candidateRefs().map((ref) => {
      const mergeBase = git(['merge-base', 'HEAD', ref]);
      return { ref, mergeBase, ahead: mergeBase ? Number(git(['rev-list', '--count', `${mergeBase}..HEAD`])) : Infinity };
    });
    base = pickBase(refs);
    if (!base) {
      safety.push(`! no base branch found to compare with (looked for ${refs.map((r) => r.ref).join(', ') || 'nothing'}). Pass --base <branch>.`);
    } else {
      const q = ['-c', 'core.quotepath=false'];
      const tracked = parseNameStatus(git([...q, 'diff', '--name-status', '--no-renames', base.mergeBase]));
      const numstat = parseNumstat(git([...q, 'diff', '--numstat', '--no-renames', base.mergeBase]));
      const untracked = (git([...q, 'ls-files', '--others', '--exclude-standard']) ?? '').split('\n').filter(Boolean);
      changes = summarizeChanges({ tracked, untracked, numstat });

      const pinnedText = git(['show', `${base.mergeBase}:${SNAPSHOT_PATH}`]);
      if (!pinnedText) {
        safety.push(`! ${base.ref} had no ${SNAPSHOT_PATH} when this branch was cut: shared definitions not compared. Run yarn cms:align (it compares with the live CMS).`);
      } else {
        const diffs = diffFingerprints(JSON.parse(pinnedText), current);
        if (diffs.length) {
          failures += diffs.length;
          safety.push(`${c.red('✗')} the CMS definition of a shared type differs from the base (${diffs.length} difference(s)). Never change these from a demo:`);
          for (const line of describeDrift(diffs).slice(0, 25)) safety.push(`    ${line}`);
          if (diffs.length > 25) safety.push(`    ... and ${diffs.length - 25} more`);
          safety.push('  Restore the definition (contentType() and displayTemplate() in cms/). To change how a block looks, override it in site/blocks/index.ts instead.');
          safety.push('  A missing field belongs in the base, added once on cleanup/v2 (later main), never only in a demo.');
        } else safety.push(`${c.green('✓')} shared type definitions unchanged since the base (${counts})`);
        // git() trims its output, so compare trimmed, with line endings made equal.
        const norm = (s: string) => s.replace(/\r\n/g, '\n').trim();
        if (existsSync(snapshotFile) && norm(readFileSync(snapshotFile, 'utf8')) !== norm(pinnedText)) {
          safety.push(`! ${SNAPSHOT_PATH} differs from the base's: only the base may change it`);
        }
      }
    }

    const siteKeys = [...siteBlocks.contentTypes, ...siteBlocks.displayTemplates].map((t) => (t as { key: string }).key);
    const shared = new Set(sharedContentTypes.map((t) => t.key));
    const clashes = siteKeys.filter((k) => shared.has(k));
    const unprefixed = unprefixedKeys(siteKeys, ctx.sitePrefix);
    if (clashes.length) {
      failures += clashes.length;
      safety.push(`${c.red('✗')} site/blocks redefines shared type(s): ${clashes.join(', ')}. Override the component in the resolver instead.`);
    }
    if (unprefixed.length) {
      failures += unprefixed.length;
      safety.push(`${c.red('✗')} type key(s) in site/blocks that do not start with SITE_PREFIX "${ctx.sitePrefix}": ${unprefixed.join(', ')}`);
    }
    if (!clashes.length && !unprefixed.length) {
      safety.push(`${c.green('✓')} site/blocks: ${siteKeys.length ? `${siteKeys.length} key(s), all prefixed${ctx.sitePrefix ? ` with ${ctx.sitePrefix}` : ''}` : 'no content types of its own'}`);
    }
  }

  return {
    site: ctx.siteBranch ?? undefined,
    branch,
    base,
    baselineMode: baseline,
    changes,
    safety,
    env: baseline ? [] : checkEnv(process.env, branch),
    failures,
  };
}

if (args['update-snapshot']) updateSnapshot();
else {
  const result = check();
  if (args.json) console.log(JSON.stringify(result, null, 2));
  else console.log(formatCheck(result));
  if (result.failures) process.exitCode = 1;
}
