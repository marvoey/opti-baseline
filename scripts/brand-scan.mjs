/**
 * brand:scan: read a public page and report its brand: colours, fonts, logo, icons, navigation, headlines.
 * Step 1 of PLAYBOOK.md ("rebrand the code to match <url>"). Read only: it writes nothing unless you
 * pass --download or --out, and it never touches the CMS.
 *
 *   yarn brand:scan https://www.example.com
 *   yarn brand:scan https://www.example.com --download .brand       # also save logo, favicon and og image
 *   yarn brand:scan https://www.example.com --json --out brand.json
 *
 * Options
 *   --json              print the full report as JSON (inline svg included) instead of the text report
 *   --out <file>        also write the full JSON report to <file>
 *   --download <dir>    save the best logo, favicon and og:image as scan-logo.*, scan-favicon.*, scan-og.*
 *                       (existing files are kept unless --force). Move and rename them yourself.
 *   --max-sheets <n>    stylesheets to read (default 80)
 *   --timeout <s>       per request (default 20)
 *   --force             overwrite files written by --download
 *
 * Exit code 0 = report printed, 2 = the site could not be read (blocked, unreachable or not HTML), 1 = bad usage.
 * It reads the HTML and CSS a server sends, like curl with a browser User-Agent. A page that builds its CSS in
 * the browser gives a thin result, and the report says so; a site that blocks scripts (HTTP 403, a challenge
 * page) is reported as blocked instead of returning an empty report.
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';

import { parseArgs, pool } from './lib/cms-api.mjs';
import {
  analyzeCss,
  cssImports,
  extractMeta,
  extractNavigation,
  extractOutline,
  findLogoCandidates,
  findStylesheetLinks,
  formatReport,
  inlineStyles,
  looksBlocked,
  rankColors,
  suggestPalette,
  summarizeFonts,
  visibleTextLength,
} from './lib/brand-scan-core.mjs';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const args = parseArgs();
const TIMEOUT = Math.max(3, Number(args.timeout ?? 20)) * 1000;
const MAX_SHEETS = Math.max(1, Number(args['max-sheets'] ?? 80));

async function get(url, { max = 3_000_000, accept = '*/*' } = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT);
  try {
    const res = await fetch(url, {
      headers: { 'user-agent': UA, accept, 'accept-language': 'en-US,en;q=0.9' },
      redirect: 'follow',
      signal: ctl.signal,
    });
    const all = Buffer.from(await res.arrayBuffer());
    return { ok: res.ok, status: res.status, url: res.url, type: res.headers.get('content-type') ?? '', buf: all.length > max ? all.subarray(0, max) : all };
  } catch (err) {
    return { ok: false, status: 0, url, type: '', buf: Buffer.alloc(0), error: err?.cause?.code ?? err?.name ?? String(err) };
  } finally {
    clearTimeout(timer);
  }
}

const EXT_BY_TYPE = {
  'image/svg+xml': 'svg', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif',
  'image/avif': 'avif', 'image/x-icon': 'ico', 'image/vnd.microsoft.icon': 'ico',
};
const extFor = (type, url) => EXT_BY_TYPE[type.split(';')[0].trim().toLowerCase()] ?? (extname(new URL(url).pathname).slice(1).toLowerCase() || 'bin');

function fail(message, json, extra = {}) {
  if (json) console.log(JSON.stringify({ error: message, ...extra }, null, 2));
  else console.error(`brand:scan: ${message}`);
  process.exitCode = 2;
}

async function download(dir, report, logos, meta) {
  mkdirSync(dir, { recursive: true });
  const saved = [];
  const save = (name, data, note) => {
    const file = join(dir, name);
    if (existsSync(file) && !args.force) return saved.push({ file, skipped: 'exists (use --force)' });
    writeFileSync(file, data);
    saved.push({ file, bytes: data.length, note });
  };

  const logo = logos.find((l) => (l.kind === 'svg' && l.svg) || l.url || l.dataUrl);
  if (logo?.kind === 'svg') {
    save('scan-logo.svg', logo.svg, logo.source);
    // The other svgs of the same logo link (a mark next to a wordmark), so nothing has to be fetched again.
    logos
      .filter((l) => l !== logo && l.kind === 'svg' && l.svg && /part \d+ of/.test(l.source) && /part \d+ of/.test(logo.source))
      .forEach((l, i) => save(`scan-logo-part${i + 2}.svg`, l.svg, l.source));
  }
  else if (logo?.dataUrl) {
    const m = /^data:([^;,]+)(;base64)?,(.*)$/is.exec(logo.dataUrl);
    if (m) save(`scan-logo.${EXT_BY_TYPE[m[1].toLowerCase()] ?? 'bin'}`, m[2] ? Buffer.from(m[3], 'base64') : Buffer.from(decodeURIComponent(m[3])), logo.source);
  } else if (logo?.url) {
    const r = await get(logo.url, { max: 5_000_000, accept: 'image/*,*/*' });
    if (r.ok) save(`scan-logo.${extFor(r.type, r.url)}`, r.buf, logo.source);
    else saved.push({ file: 'scan-logo', skipped: `could not download ${logo.url} (HTTP ${r.status || r.error})` });
  }

  const icons = meta.icons;
  const icon = icons.find((i) => /svg/.test(i.type ?? '') || /\.svg(\?|$)/.test(i.href)) ?? icons.find((i) => /\.ico(\?|$)/.test(i.href)) ?? icons.find((i) => i.rel === 'icon') ?? icons[0];
  if (icon) {
    const r = await get(icon.href, { max: 2_000_000, accept: 'image/*,*/*' });
    if (r.ok) save(`scan-favicon.${extFor(r.type, r.url)}`, r.buf, icon.rel);
    else saved.push({ file: 'scan-favicon', skipped: `could not download ${icon.href} (HTTP ${r.status || r.error})` });
  }
  if (meta.ogImage) {
    const r = await get(meta.ogImage, { max: 8_000_000, accept: 'image/*,*/*' });
    if (r.ok) save(`scan-og.${extFor(r.type, r.url)}`, r.buf, 'og:image');
    else saved.push({ file: 'scan-og', skipped: `could not download ${meta.ogImage} (HTTP ${r.status || r.error})` });
  }
  report.downloaded = saved;
}

async function main() {
  const json = Boolean(args.json);
  let target = args._[0];
  if (!target) {
    console.error('Usage: yarn brand:scan <url> [--download <dir>] [--json] [--out <file>]');
    process.exitCode = 1;
    return;
  }
  if (!/^https?:\/\//i.test(target)) target = `https://${target}`;
  try {
    new URL(target);
  } catch {
    console.error(`brand:scan: "${target}" is not a valid URL`);
    process.exitCode = 1;
    return;
  }

  const t0 = Date.now();
  const page = await get(target, { max: 4_000_000, accept: 'text/html,application/xhtml+xml,*/*;q=0.8' });
  if (page.status === 0) return fail(`could not reach ${target} (${page.error}). Check the address and the network.`, json, { url: target });
  const html = page.buf.toString('utf8');
  if (looksBlocked(page.status, html)) {
    return fail(
      `${target} blocked the request (HTTP ${page.status}): it refuses scripts. Ask for the brand colours, fonts and logo file, or for a screenshot of the header, and continue by hand.`,
      json,
      { url: target, status: page.status, blocked: true },
    );
  }
  if (!page.ok) return fail(`${target} answered HTTP ${page.status}.`, json, { url: target, status: page.status });
  if (!/html|xml/i.test(page.type) && !/<html|<head|<body/i.test(html.slice(0, 2000))) {
    return fail(`${target} is not an HTML page (${page.type || 'unknown type'}).`, json, { url: target, status: page.status });
  }

  const base = page.url || target;
  const links = findStylesheetLinks(html, base);
  const queue = links.slice(0, MAX_SHEETS);
  const sheets = inlineStyles(html);
  const inlineCount = sheets.length;
  let failed = 0;
  const fetched = await pool(queue, 8, async (href) => {
    const r = await get(href, { max: 2_500_000, accept: 'text/css,*/*;q=0.1' });
    if (!r.ok) failed++;
    return r.ok ? { href, css: r.buf.toString('utf8') } : null;
  });
  const read = fetched.filter(Boolean);
  sheets.push(...read.map((r) => r.css));

  // One level of @import, capped: some sites load their fonts or a theme that way.
  const imports = [...new Set(read.flatMap((r) => cssImports(r.css).map((u) => new URL(u, r.href).href)))].filter((u) => !links.includes(u)).slice(0, 20);
  if (imports.length) {
    const more = await pool(imports, 6, async (href) => {
      const r = await get(href, { max: 2_500_000, accept: 'text/css,*/*;q=0.1' });
      if (!r.ok) failed++;
      return r.ok ? r.buf.toString('utf8') : null;
    });
    sheets.push(...more.filter(Boolean));
  }

  const analysis = analyzeCss(sheets);
  const ranked = rankColors(analysis);
  const meta = extractMeta(html, base);
  const logos = findLogoCandidates(html, base);
  const warnings = [];
  if (visibleTextLength(html) < 1200 && /<script/i.test(html)) {
    warnings.push('The HTML holds little text: the page is probably built in the browser. Colours and fonts come from its CSS and are fine; navigation and headlines below may be missing.');
  }
  if (!sheets.length) warnings.push('No stylesheet could be read: the CSS may be injected by scripts. Colours and fonts are not measured.');
  else if (ranked.distinct < 3) warnings.push(`Only ${ranked.distinct} colour(s) found in ${sheets.length} stylesheet(s): treat the palette as a hint.`);
  if (links.length > MAX_SHEETS) warnings.push(`The page loads ${links.length} stylesheets; only the first ${MAX_SHEETS} were read (--max-sheets).`);
  if (failed) warnings.push(`${failed} stylesheet(s) could not be downloaded.`);

  const report = {
    url: target,
    finalUrl: page.url,
    status: page.status,
    ms: Date.now() - t0,
    htmlKB: Math.round(page.buf.length / 1024),
    sheets: { found: links.length + imports.length, read: sheets.length - inlineCount, failed },
    warnings,
    meta,
    palette: { suggestion: suggestPalette(analysis), tokens: analysis.tokens, brand: ranked.brand, neutrals: ranked.neutrals, distinct: ranked.distinct },
    fonts: summarizeFonts(analysis),
    logos,
    nav: extractNavigation(html, base),
    outline: extractOutline(html),
  };

  if (typeof args.download === 'string') await download(resolve(args.download), report, logos, meta);
  if (typeof args.out === 'string') {
    mkdirSync(dirname(resolve(args.out)), { recursive: true });
    writeFileSync(resolve(args.out), JSON.stringify(report, null, 2) + '\n');
  }

  if (json) console.log(JSON.stringify(report, null, 2));
  else {
    // The text report names the inline svg by size only; the JSON carries the markup.
    console.log(formatReport(report));
    if (report.downloaded?.length) {
      console.log('\nSaved');
      for (const d of report.downloaded) console.log(`  ${d.file}${d.bytes ? `  (${d.bytes} bytes${d.note ? `, ${d.note}` : ''})` : `  ${d.skipped}`}`);
    }
    if (typeof args.out === 'string') console.log(`\nFull report written to ${args.out}`);
  }
}

main().catch((err) => {
  console.error(`brand:scan: ${err instanceof Error ? err.message : err}`);
  process.exitCode = 2;
});
