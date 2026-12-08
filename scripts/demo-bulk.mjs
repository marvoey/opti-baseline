/**
 * demo:bulk: ULI's request "archive several items from one site in bulk, and show how to create a
 * redirect", on the ULI Atlanta chapter site (run scripts/seed-uli-chapter.mjs first).
 *
 *   yarn demo:bulk status      Where the four retired pages stand: CMS, Graph, redirect, and what the
 *                              old URL answers on the chapter site right now.
 *   yarn demo:bulk archive     Stop publishing all four pages at once (an expiry date, so the content
 *                              is kept and can be republished) and create a [ULI] Redirect for each,
 *                              then wait until Graph has dropped the pages and the old URLs answer 301.
 *   yarn demo:bulk restore     Undo: republish the pages and delete the redirects (for rehearsals).
 *
 * Which site answers the old-URL check is chosen with --target <local|deployed> or DEMO_TARGET in
 * .env (local when unset): local = atlanta.localhost:<port> (needs yarn dev), deployed =
 * atlanta.uli.optimoey.com. The CMS and Graph are the same in both: only the check differs.
 *
 * Archiving is done the way the CMS supports it: a new version with an expiry date in the past is
 * published (a published version itself cannot be edited). RFP 5.2.6 lists bulk operations as
 * custom: this is the "reusable script or agent, always with human review" it describes, and the
 * same job can be given to Agent Platform. In the editor, select the pages in the tree and use Move
 * to Trash for a manual bulk action, then create the [ULI] Redirect items in "ULI Redirects (demo)".
 *
 * Options: --no-verify (skip the waiting and checking), --target <local|deployed>.
 */
import { assertSiteContext, c, createCms, fatal, graphQuery, normKey, parseArgs, siteBanner, sleep } from './lib/cms-api.mjs';
import { CHAPTER, LEGACY, REDIRECT_TO, makeHelpers, resolveTarget, wrap } from './lib/uli-demo.mjs';

const args = parseArgs();
const cmd = args._[0] ?? 'status';
const VERIFY = !args['no-verify'];
let target;
try {
  target = resolveTarget(args);
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
const norm = (p) => (p.length > 1 ? p.replace(/\/+$/, '') : p);

const PAGES_Q = `query($b:String){ _Page(where:{_metadata:{url:{base:{eq:$b}}}}, limit:100){ items{ _metadata{ key url{ default } } } } }`;
// Graph indexes the chapter under its real host, whichever target is chosen.
const livePaths = async () => new Set(((await graphQuery(PAGES_Q, { b: CHAPTER.graphBase }))?._Page?.items ?? []).map((i) => norm(i._metadata.url?.default ?? '')));

const unreachable = target.mode === 'local' ? 'dev server not reachable (yarn dev)' : 'site not reachable';

async function oldUrl(path) {
  try {
    const r = await target.request('chapter', path);
    return r.status >= 300 && r.status < 400 ? `${r.status} \u2192 ${r.location}` : String(r.status);
  } catch {
    return unreachable;
  }
}

const isExpired = (v) => Boolean(v?.expired) && Date.parse(v.expired) <= Date.now();

async function main() {
  const ctx = assertSiteContext({ write: cmd !== 'status' });
  const cms = createCms();
  const h = makeHelpers(cms);
  console.log(c.bold(`\ndemo:bulk ${cmd}`));
  console.log(siteBanner(ctx));
  console.log(`  target ${target.mode} \u00b7 chapter ${target.sites.chapter.origin}\n`);
  const assetsRoot = normKey(process.env.ASSET_BASE_FOLDER_ID ?? '');

  const redirectExists = async (l) => (await cms.get(`/v1/content/${l.redirectKey}`, { allow: [404] })).status !== 404;

  if (cmd === 'status') {
    const live = await livePaths();
    console.log(`  ${'page'.padEnd(28)} ${'CMS'.padEnd(12)} ${'Graph'.padEnd(8)} ${'redirect'.padEnd(9)} old URL on ${target.sites.chapter.host}`);
    for (const l of LEGACY) {
      const cur = await h.current(l.key);
      const cmsState = !cur ? 'missing' : isExpired(cur) ? 'archived' : 'published';
      console.log(`  ${l.title.padEnd(28)} ${cmsState.padEnd(12)} ${(live.has(norm(l.path)) ? 'live' : '-').padEnd(8)} ${((await redirectExists(l)) ? 'yes' : '-').padEnd(9)} ${await oldUrl(l.path)}`);
    }
    return;
  }

  if (cmd === 'archive') {
    console.log(c.bold('Plan'));
    for (const l of LEGACY) console.log(`  stop publishing  ${l.path}   ${c.dim(`+ redirect ${REDIRECT_TO} (301)`)}`);
    console.log('');

    const past = new Date(Date.now() - 1000).toISOString();
    for (const l of LEGACY) {
      const cur = await h.current(l.key);
      if (!cur) { console.log(`  ${c.yellow('!')} ${l.title}  not found (run seed:uli-chapter)`); continue; }
      if (isExpired(cur)) { console.log(`  = ${l.title}  ${c.dim('already archived')}`); continue; }
      const v = await h.publishNewVersion(l.key, cur, { expired: past });
      console.log(`  ${c.green('\u2713')} archived  ${l.title}  ${c.dim(`v${v}`)}`);
    }

    const folderMade = await h.ensureFolder(CHAPTER.redirectFolderKey, 'ULI Redirects (demo)', assetsRoot);
    if (folderMade) console.log(`  ${c.green('\u2713')} folder "ULI Redirects (demo)" created`);
    for (const l of LEGACY) {
      if ((await h.state(l.redirectKey)).published) { console.log(`  = redirect ${l.path}  ${c.dim('exists')}`); continue; }
      await h.createAndPublish(l.redirectKey, {
        contentType: 'UliRedirect',
        container: CHAPTER.redirectFolderKey,
        initialVersion: {
          displayName: `Redirect: ${l.title}`,
          locale: 'en',
          properties: wrap({ FromPath: l.path, ToPath: REDIRECT_TO, StatusCode: '301', Note: `Retired page: ${l.title}` }),
        },
      });
      console.log(`  ${c.green('\u2713')} redirect  ${l.path} \u2192 ${REDIRECT_TO} (301)`);
    }

    if (!VERIFY) return;
    const t0 = Date.now();
    console.log(c.dim(`\n  waiting for Graph and the redirect map (${target.mode})...`));
    let gone = false;
    let answers = false;
    let graphSecs = null;
    for (let i = 0; i < 60 && !(gone && answers); i++) {
      const live = await livePaths();
      if (!gone && LEGACY.every((l) => !live.has(norm(l.path)))) { gone = true; graphSecs = (Date.now() - t0) / 1000; }
      const probes = await Promise.all(LEGACY.map((l) => target.request('chapter', l.path).catch(() => null)));
      if (probes.every((r) => r === null)) { console.log(c.yellow(`  ${unreachable}, so the redirect itself was not checked`)); answers = true; break; }
      answers = probes.every((r) => r && (r.status === 301 || r.status === 302));
      if (!(gone && answers)) await sleep(2000);
    }
    const total = (Date.now() - t0) / 1000;
    console.log(`  Graph dropped the pages after ${graphSecs === null ? 'more than 120' : graphSecs.toFixed(1)} s; all four old URLs answered with a redirect after ${answers ? total.toFixed(1) : 'more than 120'} s`);
    for (const l of LEGACY) console.log(`    ${l.path.padEnd(44)} ${await oldUrl(l.path)}`);
    return;
  }

  if (cmd === 'restore') {
    for (const l of LEGACY) {
      const cur = await h.current(l.key);
      if (cur && isExpired(cur)) {
        const v = await h.publishNewVersion(l.key, cur);
        console.log(`  ${c.green('\u2713')} republished  ${l.title}  ${c.dim(`v${v}`)}`);
      } else console.log(`  = ${l.title}  ${c.dim(cur ? 'already published' : 'missing')}`);
      const r = await cms.get(`/v1/content/${l.redirectKey}`, { allow: [404] });
      if (r.status !== 404) {
        if (normKey(r.data?.container ?? '') !== CHAPTER.redirectFolderKey) { console.log(`  ${c.yellow('!')} ${l.redirectKey} is not in the redirect folder; left alone`); continue; }
        await cms.del(`/v1/content/${l.redirectKey}`, { headers: { 'cms-permanent-delete': 'true' }, allow: [404] });
        console.log(`  ${c.green('\u2713')} redirect deleted  ${l.path}`);
      }
    }
    if (VERIFY) {
      console.log(c.dim(`\n  waiting for Graph and the redirect map (${target.mode})...`));
      for (let i = 0; i < 60; i++) {
        const live = await livePaths();
        const codes = await Promise.all(LEGACY.map((l) => target.request('chapter', l.path).then((r) => r.status).catch(() => null)));
        if (LEGACY.every((l) => live.has(norm(l.path))) && codes.every((s) => s === 200 || s === null)) break;
        await sleep(2000);
      }
      for (const l of LEGACY) console.log(`    ${l.path.padEnd(44)} ${await oldUrl(l.path)}`);
    }
    return;
  }

  console.log('Usage: yarn demo:bulk status|archive|restore [--target local|deployed] [--no-verify]');
  process.exitCode = 1;
}

main().catch((err) => fatal('demo:bulk', err));
