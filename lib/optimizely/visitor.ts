/**
 * Visitor identity for Optimizely Feature Experimentation.
 *
 * Imported by both proxy.ts and server code, so it must stay free of
 * `server-only` and Node-only APIs (the proxy runs on the Next.js proxy runtime).
 */

export const VISITOR_COOKIE = 'opti_vid';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

// Strict UUID shape. The cookie is attacker-controllable, so anything that is not
// exactly a UUID is discarded and re-issued rather than passed on to the SDK
// (where it would become a bucketing key and appear in event payloads).
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidVisitorId(value: string | undefined): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}

export function newVisitorId(): string {
  return crypto.randomUUID();
}

/**
 * Cookie options. HttpOnly: client scripts never need the ID (decisions are
 * server-side), so XSS cannot read it. SameSite=Lax + Secure (outside local dev).
 */
export function visitorCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ONE_YEAR_SECONDS,
  };
}
