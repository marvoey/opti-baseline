import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Signed, expiring links that let someone OUTSIDE the team view one draft version
 * without a CMS login.
 *
 * Why this exists: the preview URL the CMS hands to /preview carries a preview_token
 * that is only valid for five minutes, so it cannot be sent to a reviewer. Instead the
 * link carries our own HMAC-signed payload (content key, version, locale, expiry). When
 * it is opened, app/preview/share/[token] verifies it and asks the CMS for a fresh
 * preview token for exactly that version (lib/cms/previewToken.ts).
 *
 * Stateless: nothing is stored, so a single link cannot be revoked. It simply expires.
 * Rotating the signing secret revokes every link at once.
 *
 * Pure (node:crypto only, no Next imports) so it can be unit-tested with plain node.
 */

export const SHARE_TTL_OPTIONS = [
  { id: '1d', label: '24 hours', seconds: 24 * 60 * 60 },
  { id: '7d', label: '7 days', seconds: 7 * 24 * 60 * 60 },
  { id: '30d', label: '30 days', seconds: 30 * 24 * 60 * 60 },
] as const;

export type ShareTarget = { key: string; ver: string; loc: string };

const KEY_PATTERN = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;
const VER_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;
const LOC_PATTERN = /^[A-Za-z0-9-]{1,16}$/;
const PAYLOAD_VERSION = 1;
const MAX_TOKEN_LENGTH = 600;
const MIN_EXPLICIT_SECRET_LENGTH = 16;

function single(value: unknown): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return typeof v === 'string' && v.trim() ? v.trim() : undefined;
}

/** Validates the key / ver / loc the CMS passes to /preview. Undefined when any is missing or malformed. */
export function parseShareTarget(raw: {
  key?: unknown;
  ver?: unknown;
  loc?: unknown;
}): ShareTarget | undefined {
  const key = single(raw.key);
  const ver = single(raw.ver);
  const loc = single(raw.loc);
  if (!key || !ver || !loc) return undefined;
  if (!KEY_PATTERN.test(key) || !VER_PATTERN.test(ver) || !LOC_PATTERN.test(loc)) return undefined;
  return { key, ver, loc };
}

/**
 * The signing key: PREVIEW_SHARE_SECRET when set, otherwise derived from the CMS API
 * client secret (already a server-side secret, and shared by every deployment of this
 * site, so a link made locally also verifies on the deployed site). Undefined = disabled.
 */
function signingKey(): Buffer | undefined {
  const explicit = process.env.PREVIEW_SHARE_SECRET?.trim();
  if (explicit) {
    return explicit.length >= MIN_EXPLICIT_SECRET_LENGTH ? Buffer.from(explicit, 'utf8') : undefined;
  }
  const cmsSecret = process.env.OPTIMIZELY_CMS_CLIENT_SECRET?.trim();
  if (cmsSecret) return createHmac('sha256', cmsSecret).update('preview-share-link:v1').digest();
  return undefined;
}

export type ShareAvailability = { ok: true } | { ok: false; reason: string };

export function shareLinksAvailability(): ShareAvailability {
  if (signingKey()) return { ok: true };
  const explicit = process.env.PREVIEW_SHARE_SECRET?.trim();
  return {
    ok: false,
    reason: explicit
      ? `PREVIEW_SHARE_SECRET must be at least ${MIN_EXPLICIT_SECRET_LENGTH} characters.`
      : 'Set PREVIEW_SHARE_SECRET (or OPTIMIZELY_CMS_CLIENT_SECRET) to enable external preview links.',
  };
}

function sign(key: Buffer, body: string): string {
  return createHmac('sha256', key).update(body).digest('base64url');
}

/** A signed token for `target`, valid for `ttlSeconds`. Undefined when sharing is not configured. */
export function createShareToken(
  target: ShareTarget,
  ttlSeconds: number,
  nowMs: number = Date.now(),
): { token: string; expiresAt: number } | undefined {
  const key = signingKey();
  if (!key) return undefined;
  const exp = Math.floor(nowMs / 1000) + ttlSeconds;
  const body = Buffer.from(
    JSON.stringify([PAYLOAD_VERSION, target.key, target.ver, target.loc, exp]),
  ).toString('base64url');
  return { token: `${body}.${sign(key, body)}`, expiresAt: exp * 1000 };
}

export type VerifyResult =
  | { ok: true; target: ShareTarget; expiresAt: number }
  | { ok: false; reason: 'invalid' | 'expired' | 'disabled' };

/** Checks the signature first (constant time), then the payload shape, then the expiry. */
export function verifyShareToken(token: unknown, nowMs: number = Date.now()): VerifyResult {
  const key = signingKey();
  if (!key) return { ok: false, reason: 'disabled' };
  if (typeof token !== 'string' || token.length > MAX_TOKEN_LENGTH) return { ok: false, reason: 'invalid' };

  const dot = token.indexOf('.');
  if (dot < 1 || token.indexOf('.', dot + 1) !== -1) return { ok: false, reason: 'invalid' };
  const body = token.slice(0, dot);
  const expected = Buffer.from(sign(key, body), 'utf8');
  const actual = Buffer.from(token.slice(dot + 1), 'utf8');
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return { ok: false, reason: 'invalid' };
  }

  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (!Array.isArray(payload) || payload.length !== 5 || payload[0] !== PAYLOAD_VERSION) {
    return { ok: false, reason: 'invalid' };
  }
  const [, k, v, l, exp] = payload;
  const target = parseShareTarget({ key: k, ver: v, loc: l });
  if (!target || typeof exp !== 'number' || !Number.isFinite(exp)) return { ok: false, reason: 'invalid' };
  if (exp * 1000 <= nowMs) return { ok: false, reason: 'expired' };
  return { ok: true, target, expiresAt: exp * 1000 };
}