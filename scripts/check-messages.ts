// `yarn messages:check`: which UI text is missing or wrong, for the languages enabled in the CMS
// (lib/locales.generated.ts, refreshed by `yarn dev` / `yarn build` / `yarn gen:locales`).
//
// Missing text is not an error: the page shows the fallback language (see lib/i18n/t.ts). The exit
// code is 1 only for errors: a misspelled key, placeholders that differ from English, a value that
// is not text. `yarn test` fails on the same errors, so CI catches them too.

import { checkConfigText, checkMessages } from '@/lib/i18n/checkMessages';
import { BASE_MESSAGES, SITE_MESSAGES } from '@/lib/i18n/messages';
import { DEFAULT_LOCALE, LOCALES } from '@/lib/locales';
import { siteConfig } from '@/lib/siteConfig';

const MAX_LISTED = 12;

const report = checkMessages({ base: BASE_MESSAGES, site: SITE_MESSAGES }, LOCALES.map((l) => l.key), DEFAULT_LOCALE);

console.log(`UI text for the ${LOCALES.length} language(s) enabled in the CMS (default: ${DEFAULT_LOCALE})\n`);
for (const { key, displayName } of LOCALES) {
  const missing = report.missing[key] ?? [];
  const label = `  ${key.padEnd(6)} ${displayName.padEnd(14)}`;
  if (!missing.length) {
    console.log(`${label} complete`);
    continue;
  }
  const shown = missing.slice(0, MAX_LISTED).join(', ') + (missing.length > MAX_LISTED ? `, and ${missing.length - MAX_LISTED} more` : '');
  console.log(`${label} ${missing.length} missing, shown in the fallback language: ${shown}`);
}

const hasOwnFile = (key: string) => [key, key.split('-')[0]].some((c) => c in BASE_MESSAGES || c in SITE_MESSAGES);
const noFile = LOCALES.filter((l) => !hasOwnFile(l.key));
if (noFile.length) {
  console.log(
    `\n  No message file for: ${noFile.map((l) => l.key).join(', ')}. Add site/messages/<code>.json and list it in site/messages/index.ts.`,
  );
}

// Text in site/site.config.ts that is written per language (a plain string is the same in every language).
const config = checkConfigText(siteConfig, LOCALES.map((l) => l.key));
const configLines = LOCALES.filter((l) => config.missing[l.key]?.length).map((l) => {
  const paths = config.missing[l.key];
  const shown = paths.slice(0, MAX_LISTED).join(', ') + (paths.length > MAX_LISTED ? `, and ${paths.length - MAX_LISTED} more` : '');
  return `  ${l.key.padEnd(6)} ${paths.length} missing, shown in the default language: ${shown}`;
});
if (configLines.length || config.unused.length) {
  console.log('\nsite/site.config.ts text written per language:');
  for (const line of configLines) console.log(line);
  for (const { path, language } of config.unused) {
    console.log(`  "${path}" has text for "${language}", which is not a language enabled in the CMS (a typo?)`);
  }
}

if (report.errors.length) {
  console.log(`\n${report.errors.length} error(s):`);
  for (const { file, key, problem } of report.errors) console.log(`  ${file}: "${key}" ${problem}`);
  process.exitCode = 1;
} else {
  console.log('\nNo errors.');
}
