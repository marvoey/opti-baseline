import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Dynamic import: the module loads the CLI with top-level await, which `import` of a .mjs from a
// CommonJS test file cannot do, and importing it runs the same check the scripts rely on.
const load = () => import('../scripts/lib/cli-internals.mjs');

const UTILS = '@optimizely/cms-cli/dist/service/utils.js';
const MAPPER = '@optimizely/cms-cli/dist/mapper/contentToPackage.js';
const fn = () => undefined;
const goodModules = () => ({
  [UTILS]: { findMetaData: fn, readFromPath: fn, logList: fn },
  [MAPPER]: { mapContentToManifest: fn },
});

test('the installed CLI has everything the scripts need', async () => {
  const { loadCliInternals } = await load();
  const cli = await loadCliInternals();
  assert.equal(typeof cli.findMetaData, 'function');
  assert.equal(typeof cli.readFromPath, 'function');
  assert.equal(typeof cli.mapContentToManifest, 'function');
});

test('package.json pins the CLI to the exact version the scripts were tested with', async () => {
  const { TESTED_CLI_VERSION } = await load();
  const pkg = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8'));
  assert.match(TESTED_CLI_VERSION, /^\d+\.\d+\.\d+$/);
  assert.equal(pkg.devDependencies['@optimizely/cms-cli'], TESTED_CLI_VERSION, 'no ^ or ~: exact version only');
});

test('all functions present: no problems', async () => {
  const { cliInternalsProblems } = await load();
  assert.deepEqual(cliInternalsProblems(goodModules()), []);
});

test('a renamed function is reported by file and name', async () => {
  const { cliInternalsProblems } = await load();
  const modules = goodModules();
  modules[UTILS] = { readFromPath: fn, findMetaDataV2: fn } as never;
  assert.deepEqual(cliInternalsProblems(modules), ['dist/service/utils.js no longer exports findMetaData()']);
});

test('a moved file is reported as cannot be loaded, once, not once per function', async () => {
  const { cliInternalsProblems } = await load();
  const problems = cliInternalsProblems({ ...goodModules(), [UTILS]: null });
  assert.deepEqual(problems, ['dist/service/utils.js cannot be loaded (missing or moved)']);
});

test('the message names the installed version, every problem and the way back', async () => {
  const { describeCliProblems, TESTED_CLI_VERSION } = await load();
  const message = describeCliProblems(['dist/service/utils.js no longer exports findMetaData()'], '9.9.9');
  assert.match(message, /@optimizely\/cms-cli 9\.9\.9 does not have/);
  assert.match(message, /- dist\/service\/utils\.js no longer exports findMetaData\(\)/);
  assert.match(message, new RegExp(`yarn add -D -E @optimizely/cms-cli@${TESTED_CLI_VERSION.replace(/\./g, '\\.')}`));
  assert.match(message, /cms:push, cms:align, cms:e2e/);
});
