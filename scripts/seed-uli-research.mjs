/**
 * seed:uli-research — create the ULI research library demo content from
 * scripts/specs/uli-research-pages.json: placeholder PDFs (GenericMedia), the
 * Research landing page (BlankExperience) and the report pages (UliResearchReport).
 * The shared people and organizations they reference come from
 * scripts/specs/uli-research.json (run `yarn cms:bulk --spec ...` first).
 *
 * Idempotent: every item has a fixed key. An item that already has a published
 * version is left alone (pass --update to write a new version from the spec and
 * publish it); an item left as a draft is published.
 *
 * Usage
 *   node --env-file=.env scripts/seed-uli-research.mjs --dry
 *   node --env-file=.env scripts/seed-uli-research.mjs [--update] [--only <text>]
 */
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, assertSiteContext, c, createCms, fatal, finish, normKey, parseArgs, siteBanner, sleep } from './lib/cms-api.mjs';

const args = parseArgs();
const DRY = Boolean(args.dry);
const UPDATE = Boolean(args.update);
const ONLY = typeof args.only === 'string' ? args.only.toLowerCase() : null;
const spec = JSON.parse(readFileSync(join(ROOT, 'scripts/specs/uli-research-pages.json'), 'utf8'));

const resolveKey = (ref) => {
  if (typeof ref === 'string' && ref.startsWith('env:')) {
    const v = process.env[ref.slice(4)];
    if (!v) throw new Error(`${ref} is not set in .env`);
    return normKey(v);
  }
  return normKey(ref);
};
const wrap = (props = {}) => Object.fromEntries(Object.entries(props).map(([k, v]) => [k, { value: v }]));
const wanted = (name) => !ONLY || name.toLowerCase().includes(ONLY);

/** A one-page PDF with the given lines (Helvetica, ASCII only). */
function makePdf(lines) {
  const esc = (s) => s.replace(/[^\x20-\x7e]/g, '').replace(/([\\()])/g, '\\$1');
  const text = lines
    .map((l, i) => (i === 0 ? `/F1 18 Tf (${esc(l)}) Tj` : `0 -${i === 1 ? 32 : 18} Td /F1 ${i === 1 ? 14 : 11} Tf (${esc(l)}) Tj`))
    .join('\n');
  const stream = `BT\n72 720 Td\n${text}\nET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let out = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((o, i) => {
    offsets.push(Buffer.byteLength(out));
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out);
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('');
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

function multipart(contentObj, fileBuf, filename, type) {
  const boundary = `----uli${Date.now().toString(16)}${Math.random().toString(16).slice(2, 8)}`;
  const CRLF = '\r\n';
  const head =
    `--${boundary}${CRLF}Content-Disposition: form-data; name="content"${CRLF}Content-Type: application/json${CRLF}${CRLF}${JSON.stringify(contentObj)}${CRLF}` +
    `--${boundary}${CRLF}Content-Disposition: form-data; name="file"; filename="${filename}"${CRLF}Content-Type: ${type}${CRLF}${CRLF}`;
  return { body: Buffer.concat([Buffer.from(head), fileBuf, Buffer.from(`${CRLF}--${boundary}--${CRLF}`)]), type: `multipart/form-data; boundary=${boundary}` };
}

async function main() {
  const ctx = assertSiteContext({ write: !DRY });
  const cms = createCms();
  console.log(c.bold(`\nseed:uli-research — ${DRY ? 'DRY RUN, no writes' : 'LIVE'}${UPDATE ? ' · --update' : ''}`));
  console.log(siteBanner(ctx) + '\n');

  let failures = 0;
  const versions = async (key) => (await cms.get(`/v1/content/${key}/versions`, { query: { pageSize: 50 }, allow: [404] })).data?.items ?? [];
  const newest = (rows) => [...rows].sort((a, b) => Number(b.version) - Number(a.version))[0];
  const waitNewest = async (key, pred = () => true) => {
    for (let i = 0; i < 12; i++) {
      const hit = newest((await versions(key)).filter(pred));
      if (hit) return hit;
      await sleep(600 * (i + 1));
    }
    throw new Error(`${key}: no matching version appeared`);
  };
  /** A new version can be listed before it can be read or published: wait until GET returns it. */
  const readable = async (key, version) => {
    for (let i = 0; i < 15; i++) {
      const r = await cms.get(`/v1/content/${key}/versions/${version}`, { allow: [404] });
      if (r.status === 200) return;
      await sleep(800 * (i + 1));
    }
    throw new Error(`${key} v${version}: listed but never readable (delete it permanently and re-run)`);
  };
  const publish = async (key, version) => {
    await readable(key, version);
    await cms.post(`/v1/content/${key}/versions/${version}:publish`, {});
    await waitNewest(key, (r) => String(r.version) === String(version) && r.status === 'published');
  };
  const state = async (key) => {
    const rows = await versions(key);
    return { exists: rows.length > 0, published: rows.some((r) => r.status === 'published'), draft: rows.find((r) => r.status === 'draft') };
  };

  // ── Files ──────────────────────────────────────────────────────────────
  const folder = resolveKey(spec.folder);
  for (const f of spec.files) {
    if (!wanted(f.displayName)) continue;
    const key = normKey(f.key);
    try {
      const s = await state(key);
      if (s.published) { console.log(`  = ${f.displayName}  ${c.dim('exists (published)')}`); continue; }
      if (DRY) { console.log(`  + ${f.displayName}  ${c.dim(s.exists ? 'would publish draft' : 'would upload + publish')}`); continue; }
      if (!s.exists) {
        const mp = multipart({ key, contentType: 'GenericMedia', container: folder, initialVersion: { displayName: f.displayName } }, makePdf(f.lines), f.fileName, 'application/pdf');
        const res = await fetch(`${cms.base}/v1/content`, {
          method: 'POST',
          headers: { authorization: `Bearer ${await cms.getToken()}`, accept: 'application/json', 'content-type': mp.type },
          body: mp.body,
        });
        if (!res.ok) throw new Error(`upload -> ${res.status} ${(await res.text()).slice(0, 300)}`);
      }
      const v = await waitNewest(key);
      await publish(key, v.version);
      console.log(`  + ${f.displayName}  ${c.green(`published v${v.version}`)}`);
    } catch (err) {
      failures++;
      console.log(`  ✗ ${f.displayName}  ${c.red(err.message)}`);
    }
  }

  // ── Pages (in spec order: parents first) ───────────────────────────────
  for (const p of spec.pages) {
    if (!wanted(p.displayName)) continue;
    const key = normKey(p.key);
    const version = {
      displayName: p.displayName,
      locale: 'en',
      routeSegment: p.routeSegment,
      properties: wrap(p.properties),
      ...(p.composition
        ? {
            composition: {
              layoutType: 'outline',
              nodeType: 'experience',
              nodes: p.composition.map((n) => ({
                id: randomUUID(),
                displayName: n.displayName,
                nodeType: 'component',
                component: { contentType: n.contentType, properties: wrap(n.properties) },
              })),
            },
          }
        : {}),
    };
    try {
      const s = await state(key);
      if (s.published && !UPDATE) { console.log(`  = ${p.displayName}  ${c.dim('exists (published), use --update to rewrite')}`); continue; }
      if (DRY) {
        console.log(`  + ${p.displayName}  ${c.dim(!s.exists ? `would create under ${resolveKey(p.parent)} + publish` : s.published ? 'would write a new version + publish' : 'would publish draft')}`);
        continue;
      }
      if (!s.exists) {
        await cms.post('/v1/content', { key, contentType: p.contentType, container: resolveKey(p.parent), initialVersion: version });
      } else if (s.published) {
        await cms.post(`/v1/content/${key}/versions`, version);
      }
      const v = await waitNewest(key, (r) => r.status !== 'published' && r.status !== 'previous');
      await publish(key, v.version);
      console.log(`  + ${p.displayName}  ${c.green(`published v${v.version}`)}  /${p.routeSegment}`);
    } catch (err) {
      failures++;
      const detail = err.body ? ` ${JSON.stringify(err.body).slice(0, 400)}` : '';
      console.log(`  ✗ ${p.displayName}  ${c.red(err.message)}${detail}`);
    }
  }

  finish('seed:uli-research', { failures });
}

main().catch((err) => fatal('seed:uli-research', err));
