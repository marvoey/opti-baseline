/**
 * cms:assets: upload the images of site/assets.json into this site's asset folder in the CMS, so pages can use
 * them as "asset:<id>". Idempotent: an image that already exists is left alone, so re-running is safe.
 *
 *   yarn cms:assets --dry          check everything, write nothing (do this first)
 *   yarn cms:assets                upload what is missing and publish it
 *
 * Options
 *   --spec <file>       the spec (default site/assets.json); its format is in scripts/lib/assets-core.mjs
 *   --only <id>         only this image
 *   --replace           upload existing images again as a new version
 *   --no-publish        leave the uploads as drafts
 *   --concurrency <n>   uploads in parallel (default 3)
 *   --json              the report as JSON
 *
 * An image comes from "file" (a path in this repo) or "url" (downloaded with a browser User-Agent). Each one is
 * checked by its first bytes, not its extension: a login page saved as hero.jpg is refused, not uploaded.
 * An existing image is left alone unless you pass --replace, which uploads the file again as a new version (the
 * key stays, so every page that uses the image shows the new picture). With --replace, use --only <id> unless
 * you mean to replace all of them.
 *
 * Writes only from a site worktree (the CMS guard refuses main and cleanup/*), and only inside
 * ASSET_BASE_FOLDER_ID. Never touches another site's assets.
 */

import { readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';

import { ROOT, assertSiteContext, c, createCms, fatal, finish, parseArgs, pool, siteBanner } from './lib/cms-api.mjs';
import { assetKey, buildMultipart, describeNonImage, fileNameFor, folderKey, parseAssetsSpec, sniffImage } from './lib/assets-core.mjs';
import { ensureFolder, postMultipart, publishVersion, siteKeys, versionsWhen } from './lib/cms-content.mjs';

const args = parseArgs();
const DRY = Boolean(args.dry);
const JSON_MODE = Boolean(args.json);
const CONCURRENCY = Math.max(1, Number(args.concurrency ?? 3));
const SHOULD_PUBLISH = !args['no-publish'];
const MAX_BYTES = 25 * 1024 * 1024;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const out = (...a) => {
  if (!JSON_MODE) console.log(...a);
};

/** A row as the JSON report shows it: without the file's bytes. */
function withoutBytes(row) {
  const copy = { ...row };
  delete copy.data;
  return copy;
}

async function readSource(img) {
  if (img.file) {
    const path = resolve(ROOT, img.file);
    if (!path.startsWith(ROOT + sep)) throw new Error('"file" leaves the repo');
    return readFileSync(path);
  }
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 30000);
  try {
    const res = await fetch(img.url, { headers: { 'user-agent': UA, accept: 'image/*,*/*;q=0.5' }, redirect: 'follow', signal: ctl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${img.url}`);
    const buf = Buffer.from(await res.arrayBuffer());
    return buf;
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const site = assertSiteContext({ write: !DRY, quiet: JSON_MODE });
  const { assets: assetsRoot } = siteKeys();
  const specPath = typeof args.spec === 'string' ? args.spec : 'site/assets.json';
  let spec;
  try {
    spec = JSON.parse(readFileSync(resolve(ROOT, specPath), 'utf8'));
  } catch (err) {
    throw new Error(`cannot read ${specPath}: ${err instanceof Error ? err.message : err}`);
  }
  const parsed = parseAssetsSpec(spec);
  let images = parsed.images;
  const problems = [...parsed.problems];
  if (typeof args.only === 'string') images = images.filter((i) => i.id === args.only);
  if (!parsed.problems.length && !images.length) problems.push(`--only ${args.only}: no such id in ${specPath}`);

  const cms = createCms();
  const def = await cms.get('/v1/contenttypes/ImageMedia', { allow: [404] });
  if (def.status === 404) problems.push('the CMS has no ImageMedia content type');
  const allowed = new Set((def.data?.mediaFileExtensions ?? []).map((e) => e.toLowerCase().replace(/^\./, '')));

  out(c.bold(`\ncms:assets - ${images.length} image(s) from ${specPath}${DRY ? c.yellow('  [DRY RUN - no writes]') : ''}`));
  out(siteBanner(site));

  // 1. Read and check every source before anything is written.
  const rows = await pool(images, 4, async (img) => {
    const row = { id: img.id, name: img.name, folder: img.folder, key: assetKey(assetsRoot, img.folder, img.id), source: img.file ?? img.url, status: 'ok', note: '' };
    try {
      const data = await readSource(img);
      if (data.length > MAX_BYTES) throw new Error(`${(data.length / 1048576).toFixed(1)} MB is more than the ${MAX_BYTES / 1048576} MB limit`);
      const kind = sniffImage(data);
      if (!kind) throw new Error(`is ${describeNonImage(data)}, not an image`);
      const type = kind.type;
      if (allowed.size && !allowed.has(type) && !(type === 'jpg' && allowed.has('jpeg'))) throw new Error(`${type} is not allowed by ImageMedia (allowed: ${[...allowed].join(', ')})`);
      row.data = data;
      row.type = type;
      row.mime = kind.mime;
      row.bytes = data.length;
      if (data.length > 8 * 1048576) row.note = 'large file: consider resizing';
    } catch (err) {
      row.status = 'problem';
      row.note = err instanceof Error ? err.message : String(err);
      problems.push(`${img.id}: ${row.note}`);
    }
    return row;
  });

  // 2. What exists already.
  const folders = new Map();
  for (const img of images) {
    if (img.folder && !folders.has(img.folder)) folders.set(img.folder, { name: img.folder, key: folderKey(assetsRoot, img.folder), parent: assetsRoot });
  }
  await pool(rows, 4, async (row) => {
    if (row.status !== 'ok') return;
    const meta = await cms.get(`/v1/content/${row.key}`, { allow: [404] });
    if (meta.status === 404) {
      row.status = 'upload';
      return;
    }
    row.status = args.replace ? 'replace' : 'exists';
    if (meta.data?.contentType && meta.data.contentType !== 'ImageMedia') {
      row.status = 'problem';
      row.note = `the key is taken by a ${meta.data.contentType}`;
      problems.push(`${row.id}: ${row.note}`);
    }
  });

  const icon = { upload: c.cyan('+'), replace: c.yellow('~'), exists: c.dim('='), problem: c.red('x'), done: c.green('+') };
  const label = (row) => (DRY ? { upload: 'would upload', replace: 'would replace' }[row.status] : null) ?? row.status;
  for (const row of rows) {
    const size = row.bytes ? `${(row.bytes / 1024).toFixed(0)} KB ${row.type}` : '';
    out(`  ${icon[row.status] ?? ' '} asset:${row.id.padEnd(24)} ${label(row).padEnd(13)} ${size.padEnd(14)} ${c.dim(row.note || `cms://content/${row.key}`)}`);
  }
  for (const f of folders.values()) {
    const state = await ensureFolder(cms, f, { dry: true });
    out(c.dim(`  folder "${f.name}" -> ${f.key}  (${state.created ? 'will be created' : 'exists'})`));
  }

  if (problems.length) {
    out(c.red(`\n${problems.length} problem(s) - nothing was written:`));
    problems.slice(0, 25).forEach((p) => out(`  ${c.red('x')} ${p}`));
    process.exitCode = 1;
    if (JSON_MODE) console.log(JSON.stringify({ problems }, null, 2));
    return;
  }

  const toUpload = rows.filter((r) => r.status === 'upload' || r.status === 'replace');
  if (DRY) {
    out(`\n  ${toUpload.length} to upload or replace, ${rows.length - toUpload.length} already there. Dry run only: run without --dry to upload.`);
    if (JSON_MODE) console.log(JSON.stringify({ dry: true, images: rows.map(withoutBytes) }, null, 2));
    return;
  }

  // 3. Upload.
  for (const f of folders.values()) {
    const r = await ensureFolder(cms, f, {});
    if (r.created) out(c.dim(`  folder "${f.name}" created`));
  }
  const failures = [];
  await pool(toUpload, CONCURRENCY, async (row) => {
    try {
      const replacing = row.status === 'replace';
      const container = row.folder ? folderKey(assetsRoot, row.folder) : assetsRoot;
      // A replacement is a new version of the same item; the version before it tells us which one is new.
      const before = replacing ? Number((await versionsWhen(cms, row.key, null, (x) => Boolean(x?.latest)))?.latest?.version ?? 0) : 0;
      const { body, contentType } = buildMultipart({
        content: replacing ? { displayName: row.name } : { key: row.key, contentType: 'ImageMedia', container, initialVersion: { displayName: row.name } },
        filename: fileNameFor(row.id, row.type),
        mime: row.mime,
        data: row.data,
      });
      await postMultipart(cms, replacing ? `/v1/content/${row.key}/versions` : '/v1/content', { body, contentType });
      const latest = (await versionsWhen(cms, row.key, null, (x) => Boolean(x?.latest) && Number(x.latest.version) > before))?.latest;
      if (!latest || Number(latest.version) <= before) throw new Error('uploaded, but no new version was found to publish');
      if (SHOULD_PUBLISH && latest.status !== 'published') await publishVersion(cms, row.key, latest.version);
      row.status = 'done';
      row.action = replacing ? 'replaced' : 'uploaded';
      row.version = latest.version;
      out(`  ${icon.done} asset:${row.id.padEnd(24)} ${row.action}${SHOULD_PUBLISH ? ' and published' : ' (draft)'} v${latest.version}`);
    } catch (err) {
      row.status = 'problem';
      row.note = err instanceof Error ? err.message : String(err);
      failures.push(`${row.id}: ${row.note}`);
      out(`  ${icon.problem} asset:${row.id.padEnd(24)} FAILED: ${row.note}`);
    }
  });

  const n = (action) => rows.filter((r) => r.action === action).length;
  out(`\n  ${n('uploaded')} uploaded, ${n('replaced')} replaced, ${rows.filter((r) => r.status === 'exists').length} already there, ${failures.length} failed`);
  if (JSON_MODE) console.log(JSON.stringify({ images: rows.map(withoutBytes), failures }, null, 2));
  else finish('cms:assets', { failures: failures.length });
  if (failures.length) process.exitCode = 1;
}

main().catch((err) => fatal('cms:assets', err));
