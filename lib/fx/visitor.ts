/**
 * The FX visitor ID: the user ID every Feature Experimentation decision is made for.
 *
 * proxy.ts gives each browser a random ID in a first-party cookie the first time it asks for a CMS page,
 * and hands the ID (and the public path) to the page as request headers. The header matters on the first
 * visit: a cookie set on a response cannot be read back during that same request.
 *
 * The same ID is what Feature Experimentation buckets on, so a visitor keeps their variant across pages
 * and visits. When ODP is added it becomes the `fs_user_id` that links FX to the visitor's ODP profile.
 *
 * Pure (Web Crypto only): runs in proxy.ts, on the server and in the tests.
 */

export const FX_VISITOR_COOKIE = 'opti_fx_uid';
/** Request headers set by proxy.ts. Any value a browser sends under these names is overwritten. */
export const FX_VISITOR_HEADER = 'x-opti-fx-uid';
export const FX_PATH_HEADER = 'x-opti-fx-path';
/** One year, in seconds. */
export const FX_VISITOR_MAX_AGE = 60 * 60 * 24 * 365;

const VISITOR_ID = /^[A-Za-z0-9_-]{8,64}$/;

/** True for a value this app could have issued (guards against odd or oversized cookie values). */
export function isVisitorId(value: unknown): value is string {
  return typeof value === 'string' && VISITOR_ID.test(value);
}

/** A new random visitor ID: 32 hex characters. */
export function newVisitorId(): string {
  return globalThis.crypto.randomUUID().replace(/-/g, '');
}

/** The visitor's ID from their cookie, or a new one (isNew: the proxy must set the cookie). */
export function visitorFromCookie(cookieValue: string | undefined): { id: string; isNew: boolean } {
  return isVisitorId(cookieValue) ? { id: cookieValue, isNew: false } : { id: newVisitorId(), isNew: true };
}
