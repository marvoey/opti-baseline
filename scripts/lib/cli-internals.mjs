/**
 * The ONE place this repo reaches into private files of @optimizely/cms-cli.
 *
 * cms:push, cms:align and cms:e2e read the content types defined in cms/*.tsx the same way the
 * CLI's own `config push` does, by calling two of its internal modules:
 *
 *   dist/service/utils.js             readFromPath(), findMetaData()
 *   dist/mapper/contentToPackage.js   mapContentToManifest()
 *
 * The CLI publishes no public API for this, so any release can move or rename them. To keep that
 * from showing up as a confusing stack trace in the middle of a script:
 *
 *   - every script imports these functions from here, never from the CLI directly;
 *   - package.json pins @optimizely/cms-cli to an exact version (TESTED_CLI_VERSION below), so the
 *     CLI only changes when someone chooses to change it;
 *   - this file checks on load that each function is there. If one is missing it stops with a
 *     message that names what is missing and how to get back to a working state. (An upgrade that
 *     keeps the functions works, with a one-line reminder to update TESTED_CLI_VERSION.)
 *
 * `yarn test` also runs the check, so an upgrade that breaks the scripts fails there first.
 */
import { createRequire } from 'node:module';

/** The CLI version these scripts were written and tested against. package.json pins the same. */
export const TESTED_CLI_VERSION = '3.1.0';

const UTILS = '@optimizely/cms-cli/dist/service/utils.js';
const MAPPER = '@optimizely/cms-cli/dist/mapper/contentToPackage.js';

/** Module specifier -> the functions the scripts call from it. */
export const REQUIRED_EXPORTS = {
  [UTILS]: ['findMetaData', 'readFromPath'],
  [MAPPER]: ['mapContentToManifest'],
};

/** Thrown by loadCliInternals() when the CLI no longer has what the scripts need. */
export class CliInternalsError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CliInternalsError';
  }
}

/** The installed CLI's version, or 'unknown' when it cannot be read. */
export function installedCliVersion() {
  try {
    return createRequire(import.meta.url)('@optimizely/cms-cli/package.json').version ?? 'unknown';
  } catch {
    return 'unknown';
  }
}

/**
 * What is wrong with the CLI modules, one line each (empty when all is well). Pure.
 * @param {Record<string, Record<string, unknown> | null | undefined>} modules
 *   specifier -> the loaded module, or null/undefined when it could not be imported
 * @returns {string[]}
 */
export function cliInternalsProblems(modules) {
  const problems = [];
  for (const [specifier, names] of Object.entries(REQUIRED_EXPORTS)) {
    const file = specifier.replace('@optimizely/cms-cli/', '');
    const mod = modules[specifier];
    if (!mod) {
      problems.push(`${file} cannot be loaded (missing or moved)`);
      continue;
    }
    for (const name of names) {
      if (typeof mod[name] !== 'function') problems.push(`${file} no longer exports ${name}()`);
    }
  }
  return problems;
}

/** The message for a broken CLI, including how to get back to a working state. Pure. */
export function describeCliProblems(problems, installedVersion) {
  return [
    `@optimizely/cms-cli ${installedVersion} does not have what scripts/lib/cli-internals.mjs needs:`,
    ...problems.map((p) => `  - ${p}`),
    '',
    'The CMS scripts (cms:push, cms:align, cms:e2e) use private files of the CLI, which can change in',
    `any release. They were written for @optimizely/cms-cli ${TESTED_CLI_VERSION}.`,
    `Fix: yarn add -D -E @optimizely/cms-cli@${TESTED_CLI_VERSION}   (or update scripts/lib/cli-internals.mjs for the new version)`,
  ].join('\n');
}

/**
 * Loads the CLI functions the scripts need, or throws a CliInternalsError saying what is missing.
 * @returns {Promise<{ findMetaData: Function, readFromPath: Function, mapContentToManifest: Function, version: string }>}
 */
export async function loadCliInternals() {
  const modules = {};
  for (const specifier of Object.keys(REQUIRED_EXPORTS)) {
    modules[specifier] = await import(specifier).catch(() => null);
  }
  const version = installedCliVersion();
  const problems = cliInternalsProblems(modules);
  if (problems.length) throw new CliInternalsError(describeCliProblems(problems, version));
  return {
    findMetaData: modules[UTILS].findMetaData,
    readFromPath: modules[UTILS].readFromPath,
    mapContentToManifest: modules[MAPPER].mapContentToManifest,
    version,
  };
}

// What the scripts import. A broken CLI stops them here with the message above, not with a stack trace.
let loaded;
try {
  loaded = await loadCliInternals();
} catch (err) {
  if (!(err instanceof CliInternalsError)) throw err;
  console.error(`\n\x1b[31m${err.message}\x1b[0m\n`);
  process.exit(1);
}

if (loaded.version !== TESTED_CLI_VERSION) {
  console.warn(
    `[cli-internals] @optimizely/cms-cli ${loaded.version} is installed; these scripts were tested with ` +
      `${TESTED_CLI_VERSION}. The functions they need are present. After checking that cms:push --dry and ` +
      'cms:align still work, update TESTED_CLI_VERSION in scripts/lib/cli-internals.mjs.',
  );
}

export const { findMetaData, readFromPath, mapContentToManifest } = loaded;
