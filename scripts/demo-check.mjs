/**
 * demo:check: does the demo respond the way it should? Reads both sites of the chosen target.
 *
 *   yarn demo:check                       target from DEMO_TARGET in .env (local when unset)
 *   yarn demo:check --target deployed     uli.optimoey.com and atlanta.uli.optimoey.com
 *   yarn demo:check --target local        localhost:<port> and atlanta.localhost:<port> (needs yarn dev)
 *
 * Read-only: it only requests pages. Only visible text counts (scripts and styles are ignored), and
 * markers are matched case-insensitively. Exit code 1 when any check fails.
 */
import { c, fatal, finish, parseArgs } from './lib/cms-api.mjs';
import { resolveTarget } from './lib/uli-demo.mjs';

const args = parseArgs();
let target;
try {
  target = resolveTarget(args);
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ');

// [site, path, must contain, must NOT contain]
const CHECKS = [
  ['global', '/', ['Find your people'], ['a local network of the Urban Land Institute']],
  ['global', '/research', ['Latest research', 'Europe 2027'], []],
  ['global', '/research/emerging-trends-us-canada-2027', ['Jordan Ellis', 'PwC', 'Members only'], []],
  ['global', '/events', ['ULI Events', 'ULI Chicago: Mixed-Use'], []],
  ['global', '/es', ['La red mundial'], []],
  ['global', '/content-model.html.html', ['content model'], []],
  ['chapter', '/', ['ULI Atlanta', 'a local network of the Urban Land Institute', 'ULI Global'], []],
  ['chapter', '/events', ['ULI Atlanta Events', 'Young Leaders Group Social', 'ULI Chicago: Mixed-Use'], []],
  ['chapter', '/past-programs', ['Past Programs'], []],
];

async function main() {
  console.log(c.bold(`\ndemo:check: target ${target.mode}`));
  console.log(`  ULI Global   ${target.sites.global.origin}\n  ULI Atlanta  ${target.sites.chapter.origin}\n`);
  let failures = 0;
  for (const [site, path, must, mustNot] of CHECKS) {
    const t0 = Date.now();
    let res = null;
    let error = null;
    for (let attempt = 0; attempt < (target.mode === 'local' ? 2 : 1) && !res; attempt++) {
      try { res = await target.request(site, path); } catch (e) { error = e.cause?.code ?? e.message; }
    }
    const label = `${site.padEnd(8)} ${path.padEnd(44)}`;
    if (!res) {
      failures++;
      const why = target.mode === 'local' && /ECONNREFUSED/.test(String(error)) ? 'dev server not running (yarn dev)' : error;
      console.log(`  ${c.red('BAD')} ${label} ${c.red(why)}`);
      continue;
    }
    const text = strip(res.body).toLowerCase();
    const missing = must.filter((m) => !text.includes(m.toLowerCase()));
    const unexpected = mustNot.filter((m) => text.includes(m.toLowerCase()));
    const ok = res.status === 200 && !missing.length && !unexpected.length;
    if (!ok) failures++;
    const notes = [res.status !== 200 ? `HTTP ${res.status}` : '', missing.length ? `missing: ${missing.join(' | ')}` : '', unexpected.length ? `unexpected: ${unexpected.join(' | ')}` : ''].filter(Boolean).join('; ');
    console.log(`  ${ok ? c.green('ok ') : c.red('BAD')} ${label} ${String(Date.now() - t0).padStart(5)} ms ${notes ? c.red(notes) : ''}`);
  }
  finish('demo:check', { failures });
}

main().catch((err) => fatal('demo:check', err));
