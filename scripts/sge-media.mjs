/**
 * cms:media — upload the Seneca images into the CMS as built-in ImageMedia items (folder "Seneca Images"
 * under this site's asset folder) and point the page specs at them. Same approach as cms:media on the
 * urban-land-institute branch, with the Seneca page specs as the source of the images.
 *
 * Sources: every legacy image URL in the specs (scripts/specs/sge-pages-home.json, sge-pages-site.json,
 * sge-shared-blocks.json), in these fields:
 *
 *     ImageUrl -> ImageMedia      LogoUrl -> LogoMedia      Slides (list) -> SlidesMedia (list)
 *
 * Each image is downloaded from the Seneca CDN, converted to WebP (max 1920 px wide) and uploaded once.
 * Behind a TLS-inspecting proxy that Node does not trust, download the originals another way first:
 *   --list <file>   write "<id><TAB><url>" for every image and stop (no CMS access needed)
 *   --from <dir>    read each original from <dir>/<id> when that file exists, instead of downloading it
 *
 * Idempotent: every item has a deterministic key (hash of folder + file name), so re-running never creates
 * a second copy. For an item that already exists the file in the CMS (authenticated media endpoint,
 * SHA-256) is compared with the converted file:
 *     same bytes -> nothing is written (or the draft is published, if it was left as a draft)
 *     new bytes  -> a new version is uploaded and published (the media URL stays the same)
 *
 * Writes scripts/specs/sge-media-map.json (legacy URL -> media key).
 *
 * --link   also writes the media references into the spec files, next to the legacy URL, which stays as
 *          the fallback. Then apply the specs as usual:
 *            yarn cms:bulk --spec scripts/specs/sge-shared-blocks.json
 *            node --env-file=.env scripts/sge-pages.mjs --spec scripts/specs/sge-pages-home.json
 *            node --env-file=.env scripts/sge-pages.mjs --spec scripts/specs/sge-pages-site.json
 *
 * Usage
 *   node --env-file=.env scripts/sge-media.mjs --dry       plan only, nothing is written (CMS or specs)
 *   node --env-file=.env scripts/sge-media.mjs [--link]    upload / update / publish [and link the specs]
 *   --only <text>   only images whose file name contains <text>
 *   --no-publish    leave created / updated items as drafts
 *
 * Rights: the images belong to Seneca Gaming Corporation (senecaniagaracasino.com) and are used for a private demo. Media is
 * uploaded as plain assets, so it is public on the CMS host.
 */

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

import { ROOT, assertSiteContext, c, createCms, deterministicKey, fatal, finish, normKey, parseArgs, pool, siteBanner, slugify, sleep } from './lib/cms-api.mjs';

const args = parseArgs();
const DRY = Boolean(args.dry);
const PUBLISH = !args['no-publish'];
const LINK = Boolean(args.link);
const FOLDER_NAME = 'Seneca Images';
const MAP_FILE = join(ROOT, 'scripts/specs/sge-media-map.json');
const SPEC_FILES = [
  'scripts/specs/sge-pages-home.json',
  'scripts/specs/sge-pages-site.json',
  'scripts/specs/sge-shared-blocks.json',
  'scripts/specs/snc-shared-blocks.json',
];
/** Legacy URL field -> media field next to it. */
const FIELDS = { ImageUrl: 'ImageMedia', LogoUrl: 'LogoMedia', Slides: 'SlidesMedia' };
const MAX_WIDTH = 1920;
const UA = 'Mozilla/5.0 (seneca-media-import; internal demo)';
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
/** Stable id of a source URL, used as the file name in --list / --from. */
const urlId = (url) => createHash('sha1').update(url).digest('hex').slice(0, 20);
const FROM = typeof args.from === 'string' ? args.from : null;
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

// ── what to upload ──────────────────────────────────────────────────────────────────────────────
function readSpecs() {
  return SPEC_FILES.map((file) => ({ file, json: JSON.parse(readFileSync(join(ROOT, file), 'utf8')) }));
}

/** Every legacy image URL in the specs. */
function collectUrls(specs) {
  const urls = new Set();
  const walk = (node) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!isObj(node)) return;
    for (const [k, v] of Object.entries(node)) {
      if (k in FIELDS) {
        for (const u of Array.isArray(v) ? v : [v]) if (typeof u === 'string' && /^https?:\/\//.test(u)) urls.add(u);
      }
      walk(v);
    }
  };
  specs.forEach((s) => walk(s.json));
  return [...urls].sort();
}

/** A readable, unique file name per URL: last path segment, decoded and slugified, as .webp. */
function nameFiles(urls) {
  const used = new Set();
  const out = new Map();
  for (const url of urls) {
    let base;
    try {
      base = decodeURIComponent(new URL(url).pathname.split('/').pop() ?? 'image');
    } catch {
      base = url.split('/').pop() ?? 'image';
    }
    const stem = slugify(base.replace(/\.[a-z0-9]+$/i, '')).slice(0, 80).replace(/-+$/, '') || 'image';
    let name = `${stem}.webp`;
    for (let i = 2; used.has(name); i++) name = `${stem}-${i}.webp`;
    used.add(name);
    out.set(url, name);
  }
  return out;
}

async function loadAsWebp(url) {
  let original;
  const cached = FROM ? join(FROM, urlId(url)) : null;
  if (cached && existsSync(cached)) original = readFileSync(cached);
  else {
    const res = await fetch(url, { headers: { 'user-agent': UA } });
    if (!res.ok) throw new Error(`download ${res.status} for ${url}`);
    original = Buffer.from(await res.arrayBuffer());
  }
  return sharp(original)
    .rotate()
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: 80, effort: 5 })
    .toBuffer();
}

// ── spec linking ────────────────────────────────────────────────────────────────────────────────
/** Insert <X>Media right after each known legacy field. Returns the number of references set. */
function linkSpec(json, mapImages) {
  let count = 0;
  const ref = (url) => (mapImages[url] ? `cms://content/${mapImages[url].key}` : null);
  const walk = (node) => {
    if (Array.isArray(node)) return node.map(walk);
    if (!isObj(node)) return node;
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      if (k in FIELDS) {
        out[k] = v;
        const target = FIELDS[k];
        const want = Array.isArray(v) ? v.map(ref) : ref(v);
        const complete = Array.isArray(want) ? want.length > 0 && want.every(Boolean) : Boolean(want);
        if (complete && JSON.stringify(node[target]) !== JSON.stringify(want)) count++;
        if (complete) out[target] = want;
        else if (target in node) out[target] = node[target];
        continue;
      }
      if (Object.values(FIELDS).includes(k) && Object.keys(FIELDS).some((legacy) => legacy in node)) continue; // placed next to its legacy field
      out[k] = walk(v);
    }
    return out;
  };
  return { json: walk(json), count };
}

// ── CMS helpers ─────────────────────────────────────────────────────────────────────────────────
function multipart(contentObj, fileBuf, filename) {
  const boundary = `----sge${Date.now().toString(16)}${Math.random().toString(16).slice(2, 8)}`;
  const CRLF = '\r\n';
  const head =
    `--${boundary}${CRLF}Content-Disposition: form-data; name="content"${CRLF}Content-Type: application/json${CRLF}${CRLF}${JSON.stringify(contentObj)}${CRLF}` +
    `--${boundary}${CRLF}Content-Disposition: form-data; name="file"; filename="${filename}"${CRLF}Content-Type: image/webp${CRLF}${CRLF}`;
  return { body: Buffer.concat([Buffer.from(head), fileBuf, Buffer.from(`${CRLF}--${boundary}--${CRLF}`)]), type: `multipart/form-data; boundary=${boundary}` };
}

async function main() {
  if (typeof args.list === 'string') {
    const urls = collectUrls(readSpecs());
    writeFileSync(args.list, urls.map((u) => `${urlId(u)}\t${u}`).join('\n') + '\n');
    console.log(`wrote ${urls.length} image URL(s) to ${args.list}`);
    return;
  }
  const ctx = assertSiteContext({ write: !DRY });
  const cms = createCms();
  console.log(c.bold(`\ncms:media — ${DRY ? 'DRY RUN, no writes' : 'LIVE'}${LINK ? ' + link specs' : ''}`));
  console.log(siteBanner(ctx) + '\n');

  const parent = normKey(process.env.ASSET_BASE_FOLDER_ID);
  if (!parent) throw new Error('ASSET_BASE_FOLDER_ID is not set in .env');
  const folderKey = deterministicKey('folder', parent, FOLDER_NAME);

  const upload = async (method, path, contentObj, buf, name) => {
    for (let attempt = 0; ; attempt++) {
      const mp = multipart(contentObj, buf, name);
      const res = await fetch(cms.base + path, {
        method,
        headers: { authorization: `Bearer ${await cms.getToken()}`, accept: 'application/json', 'content-type': mp.type },
        body: mp.body,
      });
      if ((res.status === 429 || res.status >= 500) && attempt < 4) {
        await sleep(800 * 2 ** attempt);
        continue;
      }
      const text = await res.text();
      if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${text.slice(0, 300)}`);
      return res.status;
    }
  };
  const versionRows = async (key) => (await cms.get(`/v1/content/${key}/versions`, { query: { pageSize: 50 }, allow: [404] })).data?.items ?? [];
  const newest = (rows) => [...rows].sort((a, b) => Number(b.version) - Number(a.version))[0];
  const waitFor = async (key, ok) => {
    for (let i = 0; i < 12; i++) {
      const hit = ok(await versionRows(key));
      if (hit) return hit;
      await sleep(700 * (i + 1));
    }
    throw new Error(`${key}: the expected version did not appear`);
  };
  const publish = async (key, version) => {
    await cms.post(`/v1/content/${key}/versions/${version}:publish`, {});
    await waitFor(key, (rows) => rows.find((r) => String(r.version) === String(version) && r.status === 'published'));
  };
  /** SHA-256 of the file stored for a version (authenticated media endpoint), or null if unreadable. */
  const cmsSha = async (key, version) => {
    try {
      const res = await fetch(`${cms.base}/v1/content/${key}/versions/${version}/media`, {
        headers: { authorization: `Bearer ${await cms.getToken()}`, accept: '*/*' },
        redirect: 'follow',
      });
      if (!res.ok) return null;
      return sha256(Buffer.from(await res.arrayBuffer()));
    } catch {
      return null;
    }
  };

  // folder (SysContentFolder is non-localized: no locale)
  const folderMeta = await cms.get(`/v1/content/${folderKey}`, { allow: [404] });
  if (folderMeta.status === 404) {
    console.log(`  folder "${FOLDER_NAME}" ${c.dim(folderKey)} ${DRY ? 'would be created' : 'created'}`);
    if (!DRY) await cms.post('/v1/content', { key: folderKey, contentType: 'SysContentFolder', container: parent, initialVersion: { displayName: FOLDER_NAME } });
  } else console.log(`  folder "${FOLDER_NAME}" ${c.dim(folderKey)} exists`);

  const specs = readSpecs();
  const allUrls = collectUrls(specs);
  const names = nameFiles(allUrls);
  const lock = existsSync(MAP_FILE) ? JSON.parse(readFileSync(MAP_FILE, 'utf8')) : { images: {} };
  let images = allUrls.map((url) => ({ url, name: names.get(url) }));
  if (typeof args.only === 'string') images = images.filter((i) => i.name.includes(args.only));
  if (!images.length) throw new Error('no images to process');
  console.log(`  ${images.length} image(s) from ${SPEC_FILES.length} spec file(s)\n`);

  const results = await pool(images, 3, async (img) => {
    const res = { name: img.name, url: img.url, action: 'unchanged', detail: '' };
    try {
      const buf = await loadAsWebp(img.url);
      const sha = sha256(buf);
      const meta = await sharp(buf).metadata();
      const key = deterministicKey('ImageMedia', folderKey, img.name);
      Object.assign(res, { key, sha256: sha, bytes: buf.length, width: meta.width, height: meta.height });

      const existing = await cms.get(`/v1/content/${key}`, { allow: [404] });
      if (existing.status === 404) {
        res.action = DRY ? 'would-create' : 'created';
        if (DRY) return res;
        await upload('POST', '/v1/content', { key, contentType: 'ImageMedia', container: folderKey, initialVersion: { displayName: img.name } }, buf, img.name);
        if (PUBLISH) {
          const v = await waitFor(key, (rows) => newest(rows));
          await publish(key, v.version);
          res.detail = `published v${v.version}`;
        } else res.detail = 'left as draft';
        return res;
      }

      const latest = newest(await versionRows(key));
      if (!latest) throw new Error('exists but has no version');
      let same = false;
      const live = await cmsSha(key, latest.version);
      if (live) same = live === sha;
      else if (lock.images?.[img.url]?.sha256 === sha) {
        same = true;
        res.detail = '(compared with the last run: media endpoint not readable)';
      }
      if (same) {
        if (latest.status === 'published' || !PUBLISH) return res;
        res.action = DRY ? 'would-publish' : 'published';
        if (!DRY) await publish(key, latest.version);
        res.detail += ` v${latest.version}`;
        return res;
      }
      res.action = DRY ? 'would-update' : 'updated';
      if (DRY) return res;
      await upload('POST', `/v1/content/${key}/versions`, { displayName: img.name }, buf, img.name);
      const fresh = await waitFor(key, (rows) => {
        const n = newest(rows);
        return n && Number(n.version) > Number(latest.version) ? n : null;
      });
      if (PUBLISH) await publish(key, fresh.version);
      res.detail = `v${latest.version} -> v${fresh.version}${PUBLISH ? ' published' : ' (draft)'}`;
      return res;
    } catch (e) {
      res.action = 'failed';
      res.detail = e instanceof Error ? e.message : String(e);
      return res;
    }
  });

  const icon = { created: c.green('+'), 'would-create': c.cyan('+'), updated: c.yellow('~'), 'would-update': c.cyan('~'), published: c.green('^'), 'would-publish': c.cyan('^'), unchanged: c.dim('='), failed: c.red('✗') };
  for (const r of results) {
    console.log(`  ${icon[r.action] ?? '?'} ${r.action.padEnd(13)} ${r.name.padEnd(64)} ${r.width ?? '?'}x${r.height ?? '?'} ${((r.bytes ?? 0) / 1024).toFixed(0).padStart(4)}KB ${c.dim(r.detail)}`);
  }
  const count = (a) => results.filter((r) => r.action === a).length;
  const failed = count('failed');
  console.log(
    `\n  ${results.length} image(s): ${['created', 'updated', 'published', 'unchanged'].map((a) => `${count(a)} ${a}`).join(' · ')}` +
      `${DRY ? ` · would: ${count('would-create')} create, ${count('would-update')} update, ${count('would-publish')} publish` : ''}${failed ? ` · ${failed} FAILED` : ''}`,
  );

  if (!DRY && !failed) {
    const map = { folder: { name: FOLDER_NAME, key: folderKey }, images: { ...(lock.images ?? {}) } };
    for (const r of results) map.images[r.url] = { key: r.key, name: r.name, sha256: r.sha256, bytes: r.bytes, width: r.width, height: r.height };
    mkdirSync(dirname(MAP_FILE), { recursive: true });
    writeFileSync(MAP_FILE, JSON.stringify(map, null, 2) + '\n');
    console.log(c.dim(`  wrote scripts/specs/sge-media-map.json (${Object.keys(map.images).length} entries)`));

    if (LINK) {
      console.log('');
      for (const s of specs) {
        const { json, count: n } = linkSpec(s.json, map.images);
        if (n) writeFileSync(join(ROOT, s.file), JSON.stringify(json, null, 2) + '\n');
        console.log(`  ${n ? c.cyan('~') : c.dim('=')} ${s.file.padEnd(42)} ${n ? `${n} media reference(s) set` : 'already linked'}`);
      }
    }
  } else if (LINK) {
    console.log(c.yellow(`\n  specs not linked: ${DRY ? 'dry run' : 'some images failed'}`));
  }
  finish('cms:media', { failures: failed });
}

main().catch((e) => fatal('cms:media', e));
