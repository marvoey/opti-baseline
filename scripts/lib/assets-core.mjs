/**
 * cms:assets core: the spec format of site/assets.json, key derivation and image sniffing. Pure functions
 * (no network, no files), so tests drive them directly. scripts/cms-assets.mjs does the reading and uploading.
 *
 * site/assets.json
 *   {
 *     "folder": "Home",                                   // optional subfolder name under ASSET_BASE_FOLDER_ID
 *     "images": [
 *       { "id": "hero", "file": "public/hero.jpg", "name": "Hero photo", "alt": "note for yourself" },
 *       { "id": "card-1", "url": "https://example.com/a.jpg", "folder": "Cards" }
 *     ]
 *   }
 *
 * An image is referred to as "asset:<id>" in site/pages/*.json. Its CMS key is derived from the site's asset folder,
 * its subfolder and its id, so the same spec always means the same item and a page spec can name the key without
 * asking the CMS.
 *
 * Plain Node (>= 22), ESM. Tooling only: never import this from app/, cms/ or lib/.
 */

import { createHash } from 'node:crypto';

export const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,62}$/;
const SPEC_KEYS = new Set(['folder', 'images']);
const IMAGE_KEYS = new Set(['id', 'name', 'file', 'url', 'folder', 'alt']);

/** Same derivation as cms-api.mjs deterministicKey(), kept here so this file has no imports from the CMS client. */
export const hashKey = (...parts) => createHash('sha1').update(parts.join('::')).digest('hex').slice(0, 32);

const normKey = (k) => String(k ?? '').replace(/-/g, '').toLowerCase();

/** The key of a subfolder under the site's asset folder: the same rule as cms:bulk, so both tools agree on one folder. */
export const folderKey = (assetsRoot, name) => hashKey('folder', normKey(assetsRoot), name);

/** The key of an image: stable for (asset folder, subfolder, id). */
export const assetKey = (assetsRoot, folder, id) => hashKey('asset', normKey(assetsRoot), folder ?? '', id);

/**
 * Checks the structure of an assets spec (not the files, which the runner reads).
 * @returns {{ problems: string[], images: { id: string, name: string, file?: string, url?: string, folder: string | null, alt?: string }[] }}
 */
export function parseAssetsSpec(spec) {
  const problems = [];
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return { problems: ['the spec must be a JSON object: { "images": [ ... ] }'], images: [] };
  for (const k of Object.keys(spec)) if (!SPEC_KEYS.has(k)) problems.push(`unknown top-level key "${k}" (allowed: ${[...SPEC_KEYS].join(', ')})`);
  if (spec.folder !== undefined && (typeof spec.folder !== 'string' || !spec.folder.trim() || spec.folder.length > 60)) {
    problems.push('"folder" must be a short text (a subfolder name)');
  }
  if (!Array.isArray(spec.images) || !spec.images.length) {
    problems.push('"images" must be a non-empty list');
    return { problems, images: [] };
  }
  const seen = new Set();
  const images = [];
  spec.images.forEach((raw, i) => {
    const where = `images[${i}]${raw?.id ? ` (${raw.id})` : ''}`;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      problems.push(`${where}: must be an object`);
      return;
    }
    for (const k of Object.keys(raw)) if (!IMAGE_KEYS.has(k)) problems.push(`${where}: unknown key "${k}" (allowed: ${[...IMAGE_KEYS].join(', ')})`);
    if (typeof raw.id !== 'string' || !ID_PATTERN.test(raw.id)) problems.push(`${where}: "id" must be lowercase letters, digits and hyphens (for example "hero-1")`);
    else if (seen.has(raw.id)) problems.push(`${where}: duplicate id "${raw.id}"`);
    else seen.add(raw.id);
    const sources = ['file', 'url'].filter((k) => raw[k] !== undefined);
    if (sources.length !== 1) problems.push(`${where}: give exactly one of "file" (a path in this repo) or "url"`);
    if (raw.file !== undefined && (typeof raw.file !== 'string' || !raw.file.trim())) problems.push(`${where}: "file" must be a path`);
    if (raw.file !== undefined && /(^|[\\/])\.\.([\\/]|$)/.test(String(raw.file))) problems.push(`${where}: "file" must stay inside the repo (no "..")`);
    if (raw.url !== undefined && !/^https?:\/\/\S+$/i.test(String(raw.url))) problems.push(`${where}: "url" must be an http(s) address`);
    if (raw.folder !== undefined && (typeof raw.folder !== 'string' || !raw.folder.trim() || raw.folder.length > 60)) problems.push(`${where}: "folder" must be a short text`);
    if (raw.name !== undefined && (typeof raw.name !== 'string' || !raw.name.trim())) problems.push(`${where}: "name" must be text`);
    images.push({
      id: raw.id,
      name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : raw.id,
      ...(raw.file !== undefined ? { file: raw.file } : {}),
      ...(raw.url !== undefined ? { url: raw.url } : {}),
      folder: typeof raw.folder === 'string' ? raw.folder.trim() : typeof spec.folder === 'string' ? spec.folder.trim() : null,
      ...(raw.alt !== undefined ? { alt: raw.alt } : {}),
    });
  });
  return { problems, images };
}

/** The keys that `asset:<id>` stands for, for every image in a parsed spec: { id -> key }. */
export function assetKeyMap(assetsRoot, images) {
  return Object.fromEntries(images.map((img) => [img.id, assetKey(assetsRoot, img.folder, img.id)]));
}

// ── Images ──────────────────────────────────────────────────────────────────────────────────────────────

export const MIME = {
  jpg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', ico: 'image/x-icon',
  bmp: 'image/bmp', tiff: 'image/tiff', avif: 'image/avif', heif: 'image/heif',
};

const ascii = (buf, from, to) => buf.subarray(from, to).toString('latin1');

/**
 * What an image file really is, from its first bytes: { type: 'png', mime } or null when it is not an image
 * (an error page saved as .jpg is the usual cause). Never trusts the extension.
 */
export function sniffImage(buf) {
  if (!buf || buf.length < 4) return null;
  const is = (type) => ({ type, mime: MIME[type] });
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return is('jpg');
  if (buf.length >= 8 && buf[0] === 0x89 && ascii(buf, 1, 4) === 'PNG') return is('png');
  if (/^GIF8[79]a/.test(ascii(buf, 0, 6))) return is('gif');
  if (buf.length >= 12 && ascii(buf, 0, 4) === 'RIFF' && ascii(buf, 8, 12) === 'WEBP') return is('webp');
  if (buf[0] === 0 && buf[1] === 0 && buf[2] === 1 && buf[3] === 0) return is('ico');
  if (ascii(buf, 0, 2) === 'BM') return is('bmp');
  if (ascii(buf, 0, 4) === 'II*\0' || ascii(buf, 0, 4) === 'MM\0*') return is('tiff');
  if (buf.length >= 12 && ascii(buf, 4, 8) === 'ftyp') {
    const brand = ascii(buf, 8, 12);
    if (brand === 'avif' || brand === 'avis') return is('avif');
    if (/^(heic|heix|hevc|mif1|msf1)$/.test(brand)) return is('heif');
  }
  const head = buf.toString('utf8', 0, Math.min(buf.length, 4096)).replace(/^\uFEFF/, '');
  if (/^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!doctype svg[^>]*>\s*)?<svg[\s>]/i.test(head)) return is('svg');
  return null;
}

/** What a non-image looks like, for the error message ("a web page", "text"). */
export function describeNonImage(buf) {
  const head = buf.toString('utf8', 0, Math.min(buf.length, 400)).trimStart().toLowerCase();
  if (head.startsWith('<!doctype html') || head.startsWith('<html')) return 'a web page (the address needs a browser or a login)';
  if (head.startsWith('{') || head.startsWith('[')) return 'JSON';
  if (!buf.length) return 'empty';
  return 'not a known image format';
}

/** "hero-1" + png -> "hero-1.png": the name the CMS gets, with an extension that matches the content. */
export const fileNameFor = (id, type) => `${id}.${type === 'jpeg' ? 'jpg' : type}`;

// ── Upload body ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * The body of POST /v1/content for a media item, written out by hand so it matches `curl -F` exactly: a JSON
 * "content" part with no filename, and a "file" part with one. (FormData in Node gives every Blob a filename.)
 * @returns {{ body: Buffer, contentType: string }}
 */
export function buildMultipart({ content, filename, mime, data, boundary = `----cmsassets${hashKey(filename, String(data.length))}` }) {
  const safe = String(filename).replace(/["\r\n]/g, '_');
  const head = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="content"\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(content)}\r\n` +
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${safe}"\r\nContent-Type: ${mime}\r\n\r\n`,
    'utf8',
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
  return { body: Buffer.concat([head, data, tail]), contentType: `multipart/form-data; boundary=${boundary}` };
}
