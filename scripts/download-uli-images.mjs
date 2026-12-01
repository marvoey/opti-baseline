// ULI image importer.
//
// Reads pages you saved from your own browser (`.html`) and/or network captures
// (`.har`), finds every image they reference, downloads the ones hosted on ULI
// domains, and keeps only images that are at least --min pixels (default 100)
// in BOTH width and height.
//
// Why saved pages? uli.org / urbanland.uli.org sit behind Cloudflare, which
// answers scripted page requests with a 403 challenge. This script does not try
// to get around that: it never fetches pages, only the images they point to,
// and it identifies itself honestly. If an image host blocks us, the URL is
// logged to failed-urls.txt and the run continues.
//
// Usage (via npm):
//   npm run assets:uli -- [--input <file|dir>]... [--out <dir>] [--min 100]
//                         [--allow-host <host>]... [--dry-run] [--list-links]
//
//   --input       Saved .html / .har files, or folders holding them (not
//                 recursive). Default: ./screen-captures
//   --out         Output folder. Default: ./public/uli/downloaded
//   --min         Minimum width AND height in pixels. Default: 100
//   --allow-host  Extra image host to allow (exact name, or "*.example.org").
//   --dry-run     Report what would happen; no downloads, nothing written.
//   --list-links  Print ULI page links found in the saved HTML (so you know
//                 which more pages to save), then exit.
//
// Tip: DevTools > Network > "Save all as HAR with content" embeds the image
// bytes, so those images need no network request at all.
//
// Rights: the images are ULI's copyright. They are collected for internal demo
// use only; SOURCES.md in the output folder records each image's origin.
//
// Safety rules enforced below: https only; host allowlist; DNS answers that
// point at private/loopback/link-local addresses are refused (and the checked
// address is the one connected to); redirects are followed manually and
// re-checked; 15 MB cap while streaming; content verified by magic bytes; SVG
// skipped; output file names are sanitized and never contain URL path segments.

import { readFile, writeFile, mkdir, readdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { lookup as dnsLookup } from 'node:dns/promises';
import { BlockList } from 'node:net';
import https from 'node:https';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const USER_AGENT = 'uli-asset-import/1.0 (internal demo)';
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_INPUT_BYTES = 200 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 20_000;
const MAX_REDIRECTS = 3;
const CONCURRENCY = 2;
const DELAY_MS = 250;
const IMAGE_EXT_RE = /\.(jpe?g|png|gif|webp|avif|svg)$/i;

// ---------------------------------------------------------------------------
// Arguments
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const opts = {
    input: [],
    out: join(ROOT, 'public', 'uli', 'downloaded'),
    min: 100,
    allowHosts: [],
    dryRun: false,
    listLinks: false,
  };
  const needValue = (flag, i) => {
    const v = argv[i + 1];
    if (v === undefined || v.startsWith('--')) throw new Error(`${flag} needs a value`);
    return v;
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--input') opts.input.push(resolve(needValue(a, i++)));
    else if (a === '--out') opts.out = resolve(needValue(a, i++));
    else if (a === '--min') {
      const n = Number(needValue(a, i++));
      if (!Number.isInteger(n) || n < 1 || n > 10_000) throw new Error('--min must be an integer from 1 to 10000');
      opts.min = n;
    } else if (a === '--allow-host') opts.allowHosts.push(needValue(a, i++).toLowerCase());
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--list-links') opts.listLinks = true;
    else throw new Error(`Unknown argument: ${a}`);
  }
  if (opts.input.length === 0) opts.input.push(join(ROOT, 'screen-captures'));
  return opts;
}

// ---------------------------------------------------------------------------
// Host allowlist + SSRF guard
// ---------------------------------------------------------------------------

function makeHostAllowed(extraHosts) {
  const exact = new Set(['uli.org', 'membertoolstorage.blob.core.windows.net']);
  const suffixes = ['.uli.org'];
  for (const h of extraHosts) {
    if (h.startsWith('*.')) suffixes.push(h.slice(1));
    else exact.add(h);
  }
  return (hostname) => {
    const h = hostname.toLowerCase();
    return exact.has(h) || suffixes.some((s) => h.endsWith(s));
  };
}

const blocked = new BlockList();
for (const [addr, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4],
]) blocked.addSubnet(addr, bits, 'ipv4');
blocked.addAddress('::', 'ipv6');
blocked.addAddress('::1', 'ipv6');
blocked.addSubnet('fc00::', 7, 'ipv6');
blocked.addSubnet('fe80::', 10, 'ipv6');
blocked.addSubnet('ff00::', 8, 'ipv6');

function isBlockedAddress(address, family) {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  if (mapped) return blocked.check(mapped[1], 'ipv4');
  return blocked.check(address, family === 6 ? 'ipv6' : 'ipv4');
}

// Passed to https.get as `lookup`, so the address we validate is the address
// the socket connects to (no gap for DNS rebinding).
function safeLookup(hostname, options, callback) {
  dnsLookup(hostname, { all: true })
    .then((addrs) => {
      if (addrs.length === 0 || addrs.some((a) => isBlockedAddress(a.address, a.family))) {
        throw new Error(`refusing non-public address for ${hostname}`);
      }
      if (options && options.all) callback(null, addrs);
      else callback(null, addrs[0].address, addrs[0].family);
    })
    .catch((err) => callback(err));
}

// ---------------------------------------------------------------------------
// HTML extraction
// ---------------------------------------------------------------------------

const ENTITIES = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' };
function decodeEntities(s) {
  return s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (m, dec, hex, name) => {
    if (dec || hex) {
      const cp = dec ? Number(dec) : parseInt(hex, 16);
      return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
    }
    return ENTITIES[name.toLowerCase()] ?? m;
  });
}

function parseAttrs(s) {
  const attrs = {};
  const re = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(s))) attrs[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  return attrs;
}

// Returns [{ url, w }] where w is the width descriptor (or 0).
function parseSrcset(value) {
  const out = [];
  let i = 0;
  while (i < value.length) {
    while (i < value.length && /[\s,]/.test(value[i])) i++;
    let j = i;
    while (j < value.length && !/\s/.test(value[j])) j++;
    let url = value.slice(i, j);
    i = j;
    let desc = '';
    if (url.endsWith(',')) {
      url = url.replace(/,+$/, '');
    } else {
      let k = i;
      while (k < value.length && value[k] !== ',') k++;
      desc = value.slice(i, k).trim();
      i = k;
    }
    const w = /^(\d+)w$/.exec(desc);
    if (url) out.push({ url, w: w ? Number(w[1]) : 0 });
  }
  return out;
}

function resolveUrl(value, base) {
  const v = value.trim();
  if (!v || /^(data|javascript|blob|mailto|tel):/i.test(v)) return null;
  try {
    const u = new URL(v, base);
    u.hash = '';
    return u.href;
  } catch {
    return null;
  }
}

function pageBaseUrl(html, fallback) {
  const canonical = /<link\b[^>]*\brel=["']?canonical["']?[^>]*>/i.exec(html);
  const ogUrl = /<meta\b[^>]*\bproperty=["']og:url["'][^>]*>/i.exec(html);
  for (const [tag, attr] of [[canonical?.[0], 'href'], [ogUrl?.[0], 'content']]) {
    if (!tag) continue;
    const v = parseAttrs(tag.replace(/^<\w+/, ''))[attr];
    try {
      const u = new URL(v);
      if (u.protocol === 'https:' || u.protocol === 'http:') return u.href;
    } catch { /* try the next source */ }
  }
  return fallback;
}

// Collect image URL mentions from one saved HTML document.
// onUrl(url, { areaHint }) is called for each mention.
function extractFromHtml(html, fallbackBase, onUrl) {
  const base = pageBaseUrl(html, fallbackBase);
  const add = (raw, areaHint = 0) => {
    const url = resolveUrl(raw, base);
    if (url) onUrl(url, areaHint);
    else onUrl(null, 0);
  };

  const tagRe = /<(img|source|video|meta|link)\b([^>]*)>/gi;
  let m;
  while ((m = tagRe.exec(html))) {
    const tag = m[1].toLowerCase();
    const attrs = parseAttrs(m[2]);
    if (tag === 'img') {
      for (const k of ['src', 'data-src', 'data-lazy-src', 'data-original']) if (attrs[k]) add(attrs[k]);
    }
    if (tag === 'img' || tag === 'source') {
      for (const k of ['srcset', 'data-srcset']) {
        if (attrs[k]) for (const c of parseSrcset(attrs[k])) add(c.url, c.w * c.w);
      }
    }
    if (tag === 'video' && attrs.poster) add(attrs.poster);
    if (tag === 'meta') {
      const key = (attrs.property || attrs.name || '').toLowerCase();
      if (/^(og:image(:url|:secure_url)?|twitter:image(:src)?)$/.test(key) && attrs.content) add(attrs.content);
    }
    if (tag === 'link' && attrs.href && /\b(image_src|apple-touch-icon)\b/i.test(attrs.rel || '')) add(attrs.href);
  }

  // Catch-all: absolute URLs that look like images anywhere in the document
  // (inline styles, JSON blobs, lazy-load scripts). Entities decoded first.
  const decoded = decodeEntities(html);
  for (const [raw] of decoded.matchAll(/https?:\/\/[^\s"'<>\\]+/gi)) {
    const url = raw.replace(/[),;]+$/, '');
    try {
      if (looksLikeImage(new URL(url))) add(url);
    } catch { /* not a URL */ }
  }
}

function extractLinks(html, fallbackBase) {
  const base = pageBaseUrl(html, fallbackBase);
  const links = new Set();
  for (const m of html.matchAll(/<a\b([^>]*)>/gi)) {
    const href = parseAttrs(m[1]).href;
    const url = href && resolveUrl(href, base);
    if (url) links.add(url);
  }
  return links;
}

// ---------------------------------------------------------------------------
// HAR extraction
// ---------------------------------------------------------------------------

// Returns [{ url, buf|null }] for image responses in a HAR.
function extractFromHar(text) {
  const out = [];
  const entries = JSON.parse(text)?.log?.entries;
  if (!Array.isArray(entries)) return out;
  for (const e of entries) {
    const url = e?.request?.url;
    const content = e?.response?.content;
    if (typeof url !== 'string') continue;
    const mime = String(content?.mimeType || '').toLowerCase();
    if (!mime.startsWith('image/') && !IMAGE_EXT_RE.test(url.split(/[?#]/)[0])) continue;
    let buf = null;
    if (typeof content?.text === 'string' && content.text) {
      buf = content.encoding === 'base64' ? Buffer.from(content.text, 'base64') : null;
    }
    out.push({ url, buf });
  }
  return out;
}

// ---------------------------------------------------------------------------
// URL analysis: group variants of the same picture, read size hints
// ---------------------------------------------------------------------------

function looksLikeImage(u) {
  if (IMAGE_EXT_RE.test(u.pathname)) return true;
  if (u.hostname === 'cdn-ul.uli.org' && u.pathname.startsWith('/dims4/')) {
    const src = u.searchParams.get('url');
    if (src) {
      try { return IMAGE_EXT_RE.test(new URL(src).pathname); } catch { return false; }
    }
  }
  return false;
}

// key: identical key = same picture at different sizes.
// area: pixel area implied by the URL (null if unknown).
// w/h: pixel size implied by the URL (null if unknown).
function describeUrl(urlStr) {
  const u = new URL(urlStr);
  let key = u.origin + u.pathname;
  let nameSource = u.pathname;
  let area = null;
  let w = null;
  let h = null;

  if (u.hostname === 'cdn-ul.uli.org' && u.pathname.startsWith('/dims4/') && u.searchParams.get('url')) {
    // Brightspot image service: sizes live in the path, the real file in ?url=.
    // The inner (S3) address is only used for naming and grouping, never fetched.
    const src = u.searchParams.get('url');
    key = `dims4:${src}`;
    try { nameSource = new URL(src).pathname; } catch { nameSource = u.pathname; }
    const dims = /\/resize\/(\d+)x(\d+)/.exec(u.pathname) || /\/crop\/(\d+)x(\d+)/.exec(u.pathname);
    if (dims) { w = Number(dims[1]); h = Number(dims[2]); }
  } else {
    // WordPress thumbnails: photo-300x200.jpg is a resized copy of photo.jpg.
    const wp = /-(\d{2,5})x(\d{2,5})(\.[a-z0-9]+)$/i.exec(u.pathname);
    if (wp) {
      key = u.origin + u.pathname.slice(0, wp.index) + wp[3];
      w = Number(wp[1]);
      h = Number(wp[2]);
    } else {
      area = Infinity; // an un-suffixed original beats any thumbnail of it
    }
  }
  if (w && h) area = w * h;
  return { key, nameSource, area, w, h };
}

function safeBaseName(nameSource) {
  let name = nameSource.split('/').filter(Boolean).pop() || 'image';
  try { name = decodeURIComponent(name); } catch { /* keep raw */ }
  name = name
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/-\d{2,5}x\d{2,5}$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  return name || 'image';
}

// ---------------------------------------------------------------------------
// Image sniffing (type + pixel size from file headers, no dependencies)
// ---------------------------------------------------------------------------

function sniffImage(buf) {
  if (buf.length < 16) return null;

  if (buf.readUInt32BE(0) === 0x89504e47 && buf.readUInt32BE(4) === 0x0d0a1a0a && buf.toString('latin1', 12, 16) === 'IHDR') {
    return { type: 'png', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }

  if (buf.toString('latin1', 0, 4) === 'GIF8') {
    return { type: 'gif', width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
  }

  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      if (marker === 0xff) { i++; continue; }
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { type: 'jpg', height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      }
      i += 2 + len;
    }
    return { type: 'jpg', width: 0, height: 0 };
  }

  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') {
    const chunk = buf.toString('latin1', 12, 16);
    if (chunk === 'VP8X' && buf.length >= 30) {
      return { type: 'webp', width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
    }
    if (chunk === 'VP8L' && buf.length >= 25 && buf[20] === 0x2f) {
      const b = buf.subarray(21, 25);
      return {
        type: 'webp',
        width: 1 + (b[0] | ((b[1] & 0x3f) << 8)),
        height: 1 + ((b[1] >> 6) | (b[2] << 2) | ((b[3] & 0x0f) << 10)),
      };
    }
    if (chunk === 'VP8 ' && buf.length >= 30 && buf[23] === 0x9d && buf[24] === 0x01 && buf[25] === 0x2a) {
      return { type: 'webp', width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    }
    return { type: 'webp', width: 0, height: 0 };
  }

  if (buf.toString('latin1', 4, 8) === 'ftyp' && /^avi[fs]$/.test(buf.toString('latin1', 8, 12))) {
    // Largest 'ispe' (image spatial extents) box wins; the others are thumbnails.
    let best = { width: 0, height: 0 };
    for (let at = buf.indexOf('ispe'); at !== -1 && at + 16 <= buf.length; at = buf.indexOf('ispe', at + 4)) {
      const width = buf.readUInt32BE(at + 8);
      const height = buf.readUInt32BE(at + 12);
      if (width * height > best.width * best.height) best = { width, height };
    }
    return { type: 'avif', ...best };
  }

  const head = buf.toString('utf8', 0, Math.min(buf.length, 512)).trimStart();
  if (/^<svg\b/i.test(head) || (/^<\?xml/i.test(head) && /<svg\b/i.test(head))) {
    return { type: 'svg', width: 0, height: 0 };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Downloading
// ---------------------------------------------------------------------------

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function makeFetcher(hostAllowed) {
  function requestOnce(urlStr, redirectsLeft) {
    return new Promise((resolvePromise, reject) => {
      let u;
      try { u = new URL(urlStr); } catch { return reject(new Error('invalid URL')); }
      if (u.protocol !== 'https:') return reject(new Error('not https'));
      if (!hostAllowed(u.hostname)) return reject(new Error(`host not allowed: ${u.hostname}`));

      const req = https.get(
        u,
        {
          headers: { 'user-agent': USER_AGENT, accept: 'image/jpeg,image/png,image/gif,image/*;q=0.8' },
          lookup: safeLookup,
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        },
        (res) => {
          const status = res.statusCode ?? 0;
          if ([301, 302, 303, 307, 308].includes(status) && res.headers.location) {
            res.resume();
            if (redirectsLeft <= 0) return reject(new Error('too many redirects'));
            let next;
            try { next = new URL(res.headers.location, u).href; } catch { return reject(new Error('bad redirect')); }
            return resolvePromise(requestOnce(next, redirectsLeft - 1));
          }
          if (status !== 200) {
            res.resume();
            return reject(new Error(`HTTP ${status}`));
          }
          const type = String(res.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
          if (!type.startsWith('image/')) {
            res.resume();
            return reject(new Error(`not an image (${type || 'no content-type'})`));
          }
          if (Number(res.headers['content-length']) > MAX_IMAGE_BYTES) {
            res.resume();
            return reject(new Error('too large'));
          }
          const chunks = [];
          let total = 0;
          res.on('data', (c) => {
            total += c.length;
            if (total > MAX_IMAGE_BYTES) req.destroy(new Error('too large'));
            else chunks.push(c);
          });
          res.on('end', () => resolvePromise(Buffer.concat(chunks)));
          res.on('error', reject);
        },
      );
      req.on('error', reject);
    });
  }
  return (url) => requestOnce(url, MAX_REDIRECTS);
}

async function runPool(items, limit, worker) {
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next++];
      await worker(item);
      await sleep(DELAY_MS);
    }
  });
  await Promise.all(runners);
}

// ---------------------------------------------------------------------------
// Inputs
// ---------------------------------------------------------------------------

async function listInputFiles(paths) {
  const files = [];
  for (const p of paths) {
    let st;
    try { st = await stat(p); } catch { throw new Error(`Input not found: ${p}`); }
    const names = st.isDirectory() ? (await readdir(p)).map((n) => join(p, n)) : [p];
    for (const f of names) {
      if (/\.(html?|har)$/i.test(f)) files.push(f);
    }
  }
  return files.sort();
}

async function readInput(file) {
  const st = await stat(file);
  if (!st.isFile()) return null;
  if (st.size > MAX_INPUT_BYTES) throw new Error(`Input too large: ${file}`);
  return readFile(file, 'utf8');
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

async function loadManifest(outDir) {
  try {
    const data = JSON.parse(await readFile(join(outDir, 'manifest.json'), 'utf8'));
    if (Array.isArray(data.images)) return data.images.filter((e) => e && typeof e.file === 'string' && typeof e.url === 'string');
  } catch { /* first run */ }
  return [];
}

function sourcesMarkdown(images) {
  const rows = [...images]
    .sort((a, b) => a.file.localeCompare(b.file))
    .map((e) => `| \`${e.file}\` | ${e.width}x${e.height} | ${e.url.replaceAll('|', '%7C')} |`);
  return [
    '# Downloaded ULI images',
    '',
    'Collected from uli.org and urbanland.uli.org pages saved in `screen-captures/`.',
    '',
    '**Copyright Urban Land Institute. Collected for internal demo use only. Do not publish or redistribute without ULI\'s permission.**',
    '',
    `Generated by \`scripts/download-uli-images.mjs\` on ${new Date().toISOString().slice(0, 10)}.`,
    '',
    '| File | Size | Source URL |',
    '| --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}

const short = (u) => (u.length > 110 ? `${u.slice(0, 107)}...` : u);

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const hostAllowed = makeHostAllowed(opts.allowHosts);

  const files = await listInputFiles(opts.input);
  if (files.length === 0) throw new Error('No .html or .har files found in the input location(s).');
  console.log(`[assets:uli] Reading ${files.length} saved file(s)`);

  // --list-links: show ULI pages worth saving next, then stop.
  if (opts.listLinks) {
    const links = new Set();
    for (const f of files) {
      if (!/\.html?$/i.test(f)) continue;
      const html = await readInput(f);
      if (!html) continue;
      for (const l of extractLinks(html, undefined)) {
        const u = new URL(l);
        if (u.protocol === 'https:' && hostAllowed(u.hostname) && !IMAGE_EXT_RE.test(u.pathname) && !/\.(pdf|zip|docx?|xlsx?|pptx?)$/i.test(u.pathname)) {
          links.add(u.origin + u.pathname);
        }
      }
    }
    const sorted = [...links].sort();
    sorted.slice(0, 300).forEach((l) => console.log(l));
    if (sorted.length > 300) console.log(`... and ${sorted.length - 300} more`);
    console.log(`[assets:uli] ${sorted.length} ULI page link(s). Save more pages into the input folder and re-run.`);
    return;
  }

  // 1. Gather every image mention.
  const mentions = new Map(); // url -> { areaHint }
  const harBodies = new Map(); // url -> Buffer
  let unresolved = 0;
  for (const f of files) {
    const text = await readInput(f);
    if (text === null) continue;
    if (/\.har$/i.test(f)) {
      try {
        for (const { url, buf } of extractFromHar(text)) {
          mentions.set(url, mentions.get(url) ?? { areaHint: 0 });
          if (buf && !harBodies.has(url)) harBodies.set(url, buf);
        }
      } catch {
        console.warn(`[assets:uli] Skipping ${f}: not valid HAR JSON`);
      }
    } else {
      extractFromHtml(text, undefined, (url, areaHint) => {
        if (!url) { unresolved++; return; }
        const prev = mentions.get(url);
        mentions.set(url, { areaHint: Math.max(prev?.areaHint ?? 0, areaHint) });
      });
    }
  }

  // 2. Filter by protocol/host/type, then keep the biggest variant per picture.
  const stats = { found: mentions.size, notHttps: 0, hostBlocked: 0, svg: 0, tooSmall: 0, known: 0, duplicate: 0, unrecognized: 0, saved: 0, failed: 0 };
  const hostsSkipped = new Map();
  const groups = new Map(); // key -> candidate
  for (const [url, { areaHint }] of mentions) {
    let u;
    try { u = new URL(url); } catch { continue; }
    if (u.protocol !== 'https:') { stats.notHttps++; continue; }
    if (!hostAllowed(u.hostname)) {
      stats.hostBlocked++;
      hostsSkipped.set(u.hostname, (hostsSkipped.get(u.hostname) ?? 0) + 1);
      continue;
    }
    const d = describeUrl(url);
    if (/\.svg$/i.test(d.nameSource)) { stats.svg++; continue; }
    const area = d.area ?? areaHint;
    const cand = { url, ...d, area };
    const prev = groups.get(d.key);
    if (!prev || cand.area > prev.area) groups.set(d.key, cand);
  }

  const candidates = [];
  for (const c of groups.values()) {
    if (c.w !== null && c.h !== null && (c.w < opts.min || c.h < opts.min)) { stats.tooSmall++; continue; }
    candidates.push(c);
  }

  console.log(`[assets:uli] ${mentions.size} image URL(s) found, ${candidates.length} unique picture(s) to check`);
  if (unresolved) console.log(`[assets:uli] ${unresolved} relative URL(s) ignored (page had no canonical URL)`);
  if (hostsSkipped.size) {
    const list = [...hostsSkipped].map(([h, n]) => `${h} (${n})`).join(', ');
    console.log(`[assets:uli] Skipped hosts not on the allowlist: ${list}`);
  }

  // 3. Fetch / read, sniff, size-filter, dedupe, write.
  const outDir = resolve(opts.out);
  const manifest = opts.dryRun ? [] : await loadManifest(outDir);
  const knownUrls = new Set(manifest.map((e) => e.url));
  const knownHashes = new Set(manifest.map((e) => e.sha256));
  const usedNames = new Set(manifest.map((e) => e.file));
  const failures = [];
  const fetchImage = makeFetcher(hostAllowed);

  if (!opts.dryRun) await mkdir(outDir, { recursive: true });

  await runPool(candidates, CONCURRENCY, async (c) => {
    if (knownUrls.has(c.url)) { stats.known++; return; }
    let buf = harBodies.get(c.url) ?? null;
    if (!buf) {
      if (opts.dryRun) return;
      try {
        buf = await fetchImage(c.url);
      } catch (err) {
        stats.failed++;
        failures.push(`${c.url}\t${err.message}`);
        console.warn(`  failed  ${short(c.url)} (${err.message})`);
        return;
      }
    }

    const info = sniffImage(buf);
    if (!info) { stats.unrecognized++; failures.push(`${c.url}\tunrecognized image data`); return; }
    if (info.type === 'svg') { stats.svg++; return; }
    if (info.width < opts.min || info.height < opts.min) { stats.tooSmall++; return; }

    const sha256 = createHash('sha256').update(buf).digest('hex');
    if (knownHashes.has(sha256)) { stats.duplicate++; return; }
    knownHashes.add(sha256);

    let name = `${safeBaseName(c.nameSource)}.${info.type}`;
    if (usedNames.has(name)) name = `${safeBaseName(c.nameSource)}-${sha256.slice(0, 8)}.${info.type}`;
    usedNames.add(name);

    const target = resolve(outDir, name);
    if (!target.startsWith(outDir + sep)) throw new Error('refusing to write outside the output folder');

    stats.saved++;
    console.log(`  ${opts.dryRun ? 'would save' : 'saved'}  ${name}  ${info.width}x${info.height}`);
    if (opts.dryRun) return;
    await writeFile(target, buf);
    manifest.push({ file: name, url: c.url, sha256, width: info.width, height: info.height, type: info.type });
  });

  if (!opts.dryRun) {
    await writeFile(join(outDir, 'manifest.json'), `${JSON.stringify({ images: manifest }, null, 2)}\n`);
    await writeFile(join(outDir, 'SOURCES.md'), sourcesMarkdown(manifest));
    if (failures.length) await writeFile(join(outDir, 'failed-urls.txt'), `${failures.join('\n')}\n`);
  }

  console.log('');
  console.log(`[assets:uli] ${opts.dryRun ? 'Dry run, nothing written.' : `Output: ${outDir}`}`);
  console.log(
    (opts.dryRun ? `  unique pictures that would be downloaded and size-checked: ${candidates.length}` : `  saved: ${stats.saved}`) +
    `\n  too small (< ${opts.min}px): ${stats.tooSmall}` +
    `\n  skipped SVG: ${stats.svg}` +
    `\n  skipped host not allowed: ${stats.hostBlocked}` +
    `\n  skipped not https: ${stats.notHttps}` +
    `\n  duplicates: ${stats.duplicate}` +
    `\n  already downloaded: ${stats.known}` +
    `\n  unrecognized data: ${stats.unrecognized}` +
    `\n  failed: ${stats.failed}${stats.failed ? ' (see failed-urls.txt)' : ''}`,
  );
  if (opts.dryRun && harBodies.size === 0) {
    console.log('  (dry run does not download, so sizes of fetched images are not checked)');
  }
}

main().catch((err) => {
  console.error(`[assets:uli] ${err.message}`);
  process.exitCode = 1;
});
