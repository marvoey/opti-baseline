/**
 * site:check core: what a demo branch changed, and whether it touched the CMS definition of a shared type.
 * Pure functions (no git, no files, no CMS), so tests drive them directly. scripts/site-check.ts does the git
 * calls and loads the type definitions.
 *
 * Two different questions, on purpose:
 *  - "Which files outside site/ did this branch change?" is information. A demo may change base code when the
 *    brand needs it (a block's render code, the chrome), so it is listed, never failed.
 *  - "Did the CMS definition of a shared type change?" is the one hard rule: one CMS instance serves every
 *    demo, so a renamed field or a removed style choice breaks the other demos' content. That fails the check.
 *
 * Plain Node (>= 22), ESM. Tooling only: never import this from app/, cms/ or lib/.
 */

// ── Which files belong to the demo ──────────────────────────────────────────────────────────────────────

/** Files a demo is expected to change: site/**, public/**, its own .env and the favicon. */
export function isDemoOwned(path) {
  return /^site\//.test(path) || /^public\//.test(path) || /^\.env(\..*)?$/.test(path) || path === 'app/favicon.ico';
}

/** A short label for where a changed base file lives, so the report groups what a reviewer has to look at. */
export function areaOf(path) {
  if (/^cms\/(Std[A-Za-z]*\.tsx|stdShared\.ts|stdParts\.tsx|stdRegistry\.ts)$/.test(path)) return 'core blocks (cms/Std*)';
  if (/^cms\//.test(path)) return 'cms types and renderers';
  if (/^app\//.test(path)) return 'app';
  if (/^lib\//.test(path)) return 'lib';
  if (/^scripts\//.test(path)) return 'scripts';
  if (/^tests\//.test(path)) return 'tests';
  if (/^docs\//.test(path) || /\.md$/.test(path)) return 'docs';
  return 'config and root files';
}

/** "M\tpath" lines of `git diff --name-status --no-renames`. */
export function parseNameStatus(text) {
  return String(text ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [status, ...rest] = l.split('\t');
      return { status: status[0], path: rest.join('\t') };
    });
}

/** "added\tdeleted\tpath" lines of `git diff --numstat` ("-" for binary files). */
export function parseNumstat(text) {
  const out = new Map();
  for (const l of String(text ?? '').split('\n')) {
    const m = /^(-|\d+)\t(-|\d+)\t(.+)$/.exec(l.trim());
    if (m) out.set(m[3], { added: m[1] === '-' ? null : Number(m[1]), deleted: m[2] === '-' ? null : Number(m[2]) });
  }
  return out;
}

/**
 * Every changed path with its owner and size. `tracked` is name-status output, `untracked` a list of new
 * files, `numstat` the parsed numstat. Sorted: base files first (they need a look), then by path.
 * @param {{ tracked: { status: string, path: string }[], untracked?: string[], numstat?: Map<string, { added: number | null, deleted: number | null }> }} input
 * @returns {{ path: string, status: string, untracked?: boolean, demo: boolean, area: string, added: number | null, deleted: number | null }[]}
 */
export function summarizeChanges({ tracked, untracked = [], numstat = new Map() }) {
  const rows = [
    ...tracked.map((t) => ({ path: t.path, status: t.status })),
    ...untracked.map((path) => ({ path, status: 'A', untracked: true })),
  ];
  return rows
    .map((r) => ({
      ...r,
      demo: isDemoOwned(r.path),
      area: isDemoOwned(r.path) ? 'demo' : areaOf(r.path),
      added: numstat.get(r.path)?.added ?? null,
      deleted: numstat.get(r.path)?.deleted ?? null,
    }))
    .sort((a, b) => Number(a.demo) - Number(b.demo) || a.path.localeCompare(b.path));
}

/**
 * The branch this demo was cut from: of the candidate refs, the one whose merge base with HEAD is closest
 * (fewest commits since). `candidates`: [{ ref, mergeBase, ahead }]; a candidate with no merge base is skipped.
 * @param {{ ref: string, mergeBase: string | null, ahead: number }[]} candidates
 * @returns {{ ref: string, mergeBase: string, ahead: number } | null}
 */
export function pickBase(candidates) {
  const usable = candidates.filter((c) => c.mergeBase);
  return usable.reduce((best, c) => (!best || c.ahead < best.ahead ? c : best), null);
}

// ── Definition fingerprints ─────────────────────────────────────────────────────────────────────────────

const typeKeyOf = (t) => (typeof t === 'string' ? t : t?.key ?? null);
const sorted = (list) => [...(list ?? [])].map(String).sort();
const compact = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

/**
 * What the CMS stores about a content type, reduced to what other demos depend on: the base type, the
 * composition behaviours, the allowed child types, and for every property its type, localisation, required flag,
 * allowed types, enum values and (for lists) the item type. Labels, descriptions, groups and sort order are not
 * part of it: changing them breaks nothing.
 */
export function fingerprintType(def) {
  const properties = {};
  for (const name of Object.keys(def.properties ?? {}).sort()) {
    const p = def.properties[name];
    properties[name] = compact({
      type: p.type,
      localized: p.isLocalized ? true : undefined,
      required: p.isRequired ? true : undefined,
      items: p.items ? (p.items.type === 'component' ? `component:${typeKeyOf(p.items.contentType)}` : p.items.type) : undefined,
      allowed: p.allowedTypes?.length ? sorted(p.allowedTypes) : undefined,
      restricted: p.restrictedTypes?.length ? sorted(p.restrictedTypes) : undefined,
      enum: p.enum?.length ? sorted(p.enum.map((e) => e?.value ?? e)) : undefined,
    });
  }
  return compact({
    baseType: def.baseType,
    behaviors: def.compositionBehaviors?.length ? sorted(def.compositionBehaviors) : undefined,
    mayContain: def.mayContainTypes ? sorted(def.mayContainTypes) : undefined,
    properties,
  });
}

/** A display template reduced to its content type, default flag and, per setting, the editor and the choice keys. */
export function fingerprintTemplate(tpl) {
  const settings = {};
  for (const name of Object.keys(tpl.settings ?? {}).sort()) {
    const s = tpl.settings[name];
    settings[name] = compact({ editor: s.editor, choices: s.choices ? sorted(Object.keys(s.choices)) : undefined });
  }
  return compact({ contentType: tpl.contentType, isDefault: tpl.isDefault ? true : undefined, settings });
}

/** The fingerprint of a set of shared definitions, with sorted keys so it serialises the same way every time. */
export function buildFingerprint({ contentTypes, displayTemplates }) {
  const types = {};
  for (const def of [...contentTypes].sort((a, b) => a.key.localeCompare(b.key))) types[def.key] = fingerprintType(def);
  const templates = {};
  for (const tpl of [...displayTemplates].sort((a, b) => a.key.localeCompare(b.key))) templates[tpl.key] = fingerprintTemplate(tpl);
  return { types, templates };
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * What differs between two fingerprints: [{ kind: 'removed'|'changed'|'added', path, was?, now? }].
 * A removed or changed entry breaks other demos' content; an added one is a new field or type that has to go
 * into the base once (the base updates its snapshot with `yarn site:check --update-snapshot`).
 * @param {any} base
 * @param {any} current
 * @param {string} [path]
 * @returns {{ kind: 'removed' | 'changed' | 'added', path: string, was?: any, now?: any }[]}
 */
export function diffFingerprints(base, current, path = '') {
  const out = [];
  if (isObj(base) && isObj(current)) {
    for (const key of new Set([...Object.keys(base), ...Object.keys(current)])) {
      const here = path ? `${path}.${key}` : key;
      if (!(key in current)) out.push({ kind: 'removed', path: here, was: base[key] });
      else if (!(key in base)) out.push({ kind: 'added', path: here, now: current[key] });
      else out.push(...diffFingerprints(base[key], current[key], here));
    }
    return out;
  }
  if (JSON.stringify(base) !== JSON.stringify(current)) out.push({ kind: 'changed', path, was: base, now: current });
  return out;
}

/**
 * The same diff as one readable line each, for the report.
 * @param {{ kind: string, path: string, was?: any, now?: any }[]} diffs
 */
export function describeDrift(diffs) {
  const short = (v) => (v === undefined ? '' : JSON.stringify(v).slice(0, 80));
  return diffs.map((d) => {
    if (d.kind === 'removed') return `removed ${d.path}  (was ${short(d.was)})`;
    if (d.kind === 'added') return `added   ${d.path}`;
    return `changed ${d.path}  (${short(d.was)} -> ${short(d.now)})`;
  });
}

// ── Worktree and prefix checks ──────────────────────────────────────────────────────────────────────────

export const REQUIRED_ENV = ['SITE_BRANCH', 'SITE_PREFIX', 'PORT', 'DEPLOYED_URL', 'HOME_PAGE_CONTENT_ID', 'ASSET_BASE_FOLDER_ID'];

/** Warnings about the .env of a site worktree (PLAYBOOK step 0). Empty list = a proper site worktree. */
export function checkEnv(env, branch) {
  const warnings = [];
  const missing = REQUIRED_ENV.filter((k) => !String(env[k] ?? '').trim());
  if (missing.length) warnings.push(`.env is missing ${missing.join(', ')}: this does not look like a site worktree made by yarn site:new`);
  if (env.SITE_BRANCH && branch && branch !== 'HEAD' && env.SITE_BRANCH !== branch) {
    warnings.push(`SITE_BRANCH is "${env.SITE_BRANCH}" but the checked-out branch is "${branch}": the CMS scripts will refuse to run`);
  }
  if (env.SITE_PREFIX && !/^[A-Za-z][A-Za-z0-9]{1,11}$/.test(env.SITE_PREFIX)) {
    warnings.push(`SITE_PREFIX "${env.SITE_PREFIX}" should be 2-12 letters or digits, starting with a letter`);
  }
  return warnings;
}

/** Content type keys that do not start with the site's prefix (all sites share one CMS: an unprefixed key can collide). */
export function unprefixedKeys(keys, prefix) {
  if (!prefix) return [];
  return keys.filter((k) => !String(k).startsWith(prefix));
}

// ── Report ──────────────────────────────────────────────────────────────────────────────────────────────

/** The text report. `r` is what scripts/site-check.ts collects; every field is optional so each part reports on its own. */
export function formatCheck(r) {
  const L = [];
  L.push(`site:check${r.site ? ` ${r.site}` : ''}  (branch ${r.branch ?? '?'}${r.base ? `, cut from ${r.base.ref} at ${r.base.mergeBase.slice(0, 7)}, ${r.base.ahead} commit(s) since` : ''})`);

  if (r.changes) {
    const demo = r.changes.filter((c) => c.demo);
    const outside = r.changes.filter((c) => !c.demo);
    L.push('', `Changed files: ${r.changes.length}  (${demo.length} in site/, public/ or favicon; ${outside.length} outside)`);
    if (outside.length) {
      L.push('Outside site/ (allowed when the brand needs it: check each is on purpose; shared CMS definitions are checked below):');
      for (const c of outside) {
        const size = c.added === null ? '' : `+${c.added} -${c.deleted}`;
        L.push(`  ${c.status}${c.untracked ? '?' : ' '} ${c.path.padEnd(46)} ${size.padEnd(10)} ${c.area}`);
      }
    }
  } else if (r.baselineMode) {
    L.push('', 'On a baseline branch (main or cleanup/*): nothing to compare against; only the definitions are checked.');
  }

  L.push('', 'CMS safety');
  for (const line of r.safety ?? []) L.push(`  ${line}`);

  if (r.env?.length) {
    L.push('', 'Worktree');
    for (const w of r.env) L.push(`  ! ${w}`);
  }
  L.push('');
  L.push(r.failures ? `FAILED: ${r.failures} problem(s) with shared CMS definitions or type keys` : 'OK: no shared CMS definition changed.');
  L.push('Code against the live CMS (needs credentials): yarn cms:align');
  return L.join('\n');
}
