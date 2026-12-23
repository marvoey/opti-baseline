import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { guardProblem, isBaselineBranch, isCleanupBranch } from '../scripts/lib/cms-api.mjs';

/**
 * The CMS write guard (scripts/lib/cms-api.mjs). All demos share ONE CMS, so the scripts refuse writes from
 * the wrong checkout. main is refused; cleanup/* may push missing types (cms:push, never with --all) and
 * nothing else; a site worktree may do what its own SITE_BRANCH says.
 */

const ctx = (branch: string, siteBranch: string | null = branch) => ({ branch, siteBranch, sitePrefix: null, deployedUrl: null });
const READ = {};
const WRITE = { write: true };
const PUSH_FROM_CLEANUP = { write: true, allowCleanup: true };

test('branches: main and cleanup/* are baseline; site branches are not', () => {
  assert.equal(isBaselineBranch('main', 'main'), true);
  assert.equal(isBaselineBranch('cleanup/v2', 'main'), true);
  assert.equal(isBaselineBranch('corel', 'main'), false);
  assert.equal(isBaselineBranch('wip/std-hero', 'main'), false);
  assert.equal(isBaselineBranch(null, 'main'), false);
  assert.equal(isCleanupBranch('cleanup/preview-route'), true);
  assert.equal(isCleanupBranch('cleanupv2'), false, 'the slash is part of the prefix');
  assert.equal(isCleanupBranch('my-cleanup/x'), false);
});

test('reading is allowed everywhere (cms:align without --fix-allowed, cms:push --dry)', () => {
  for (const branch of ['main', 'cleanup/v2', 'corel']) assert.equal(guardProblem(ctx(branch), READ, 'main'), null, branch);
});

test('main: every write is refused, even the one cleanup/* may do; --allow-main lifts it', () => {
  for (const opts of [WRITE, PUSH_FROM_CLEANUP]) assert.match(guardProblem(ctx('main'), opts, 'main') ?? '', /baseline branch "main"/);
  assert.equal(guardProblem(ctx('main'), { ...WRITE, allowMain: true }, 'main'), null);
});

test('cleanup/*: a plain write (cms:bulk, cms:align --fix-allowed) is refused, and the message says what is allowed', () => {
  const problem = guardProblem(ctx('cleanup/v2'), WRITE, 'main') ?? '';
  assert.match(problem, /baseline branch "cleanup\/v2"/);
  assert.match(problem, /Only "yarn cms:push"/);
});

test('cleanup/*: cms:push (allowCleanup) may write', () => {
  assert.equal(guardProblem(ctx('cleanup/v2'), PUSH_FROM_CLEANUP, 'main'), null);
  assert.equal(guardProblem(ctx('cleanup/anything-else'), PUSH_FROM_CLEANUP, 'main'), null);
});

test('cleanup/*: --allow-main is not needed, and still works', () => {
  assert.equal(guardProblem(ctx('cleanup/v2'), { ...WRITE, allowMain: true }, 'main'), null);
});

test('a site worktree writes on its own branch; the SITE_BRANCH check is unchanged', () => {
  assert.equal(guardProblem(ctx('corel'), WRITE, 'main'), null);
  assert.match(guardProblem(ctx('corel', 'ehealth'), READ, 'main') ?? '', /belongs to site "ehealth"/);
  assert.match(guardProblem(ctx('corel', 'ehealth'), WRITE, 'main') ?? '', /belongs to site "ehealth"/);
});

test('SITE_BRANCH must match on cleanup/* too: another site\'s .env cannot push from a cleanup branch', () => {
  assert.match(guardProblem(ctx('cleanup/v2', 'corel'), PUSH_FROM_CLEANUP, 'main') ?? '', /belongs to site "corel"/);
  assert.equal(guardProblem(ctx('cleanup/v2', null), PUSH_FROM_CLEANUP, 'main'), null, 'unset SITE_BRANCH is only a warning');
});

test('a detached HEAD skips the SITE_BRANCH comparison, as before', () => {
  assert.equal(guardProblem(ctx('HEAD', 'corel'), READ, 'main'), null);
});

test('the base branch can be renamed (SITE_BASE_BRANCH): the rules follow it', () => {
  assert.match(guardProblem(ctx('trunk'), WRITE, 'trunk') ?? '', /baseline branch "trunk"/);
  assert.equal(guardProblem(ctx('main'), WRITE, 'trunk'), null, 'main is then just another branch');
  assert.equal(guardProblem(ctx('cleanup/v2'), PUSH_FROM_CLEANUP, 'trunk'), null);
});

// ---- who may pass allowCleanup ------------------------------------------------------------------------------------

const script = (name: string) => readFileSync(join(process.cwd(), 'scripts', name), 'utf8');

test('only cms:push opts into cleanup/* writes, and never with --all (which would overwrite shared types)', () => {
  assert.match(script('cms-push.mjs'), /allowCleanup:\s*!ALL_MODE/);
  for (const other of ['cms-bulk.mjs', 'cms-align.mjs', 'cms-e2e.mjs', 'site-new.mjs', 'cms-pages.mjs', 'cms-assets.mjs']) {
    assert.doesNotMatch(script(other), /allowCleanup/, `${other} must stay refused on cleanup/*`);
  }
});

test('cms:pages and cms:assets write only from a site worktree: the guard runs before anything, and there is no way around it', () => {
  // A dry run and --pull only read, so they may run anywhere; every real write goes through the guard.
  assert.match(script('cms-pages.mjs'), /assertSiteContext\(\{\s*write:\s*!DRY && !PULL/);
  assert.match(script('cms-assets.mjs'), /assertSiteContext\(\{\s*write:\s*!DRY/);
  for (const name of ['cms-pages.mjs', 'cms-assets.mjs']) {
    assert.doesNotMatch(script(name), /allowMain|allow-main/, `${name} has no switch to write from the baseline branch`);
  }
});

test('brand:scan and site:check never reach the CMS: they read a public site and git', () => {
  for (const name of ['brand-scan.mjs', 'site-check.ts']) {
    assert.doesNotMatch(script(name), /createCms|OPTIMIZELY_CMS_CLIENT|\.post\(|\.patch\(|\.del\(/, `${name} must stay read only`);
  }
});
