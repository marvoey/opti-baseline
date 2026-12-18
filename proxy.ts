import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { LOCALE_SEGMENTS } from '@/lib/locales';
import {
  VISITOR_COOKIE,
  isValidVisitorId,
  newVisitorId,
  visitorCookieOptions,
} from '@/lib/optimizely/visitor';

/**
 * Next.js 16 Proxy (the replacement for Middleware) — locale clean-URLs for the
 * Optimizely CMS routes.
 *
 * Optimizely Graph resolves content by a locale-prefixed path (e.g. /en/vb-demo/).
 * We want clean public URLs (/vb-demo) but still route internally to
 * app/[locale]/[[...slug]] so the [locale] param is populated and Graph queries
 * stay consistent.
 *
 * Routing only — NO data fetching here (Next docs explicitly discourage it).
 *
 * CMS-first routing: every path flows to the CMS catch-all. Adding a new CMS
 * page therefore needs no change here.
 */

const DEFAULT_LOCALE = process.env.OPTIMIZELY_DEFAULT_LOCALE || 'en';
// Route segments of the non-default locales enabled in the CMS, sourced from
// lib/locales.generated.ts (refreshed by `npm run gen:locales`). The default
// locale serves clean URLs, so it has no segment here.
const KNOWN_LOCALE_SEGMENTS = LOCALE_SEGMENTS;

function firstSegment(pathname: string): string {
  return pathname.split('/')[1] ?? '';
}

/**
 * Ensures the request carries a valid Feature Experimentation visitor ID.
 * A missing/invalid cookie is replaced; the new value is written to the REQUEST
 * (so Server Components rendering this same request can read it) and to the
 * RESPONSE (so the browser keeps it). Returns the request to forward.
 */
function ensureVisitor(request: NextRequest): { request: NextRequest; issued?: string } {
  if (isValidVisitorId(request.cookies.get(VISITOR_COOKIE)?.value)) return { request };
  const issued = newVisitorId();
  request.cookies.set(VISITOR_COOKIE, issued);
  return { request, issued };
}

function withVisitor(response: NextResponse, issued?: string): NextResponse {
  if (issued) response.cookies.set(VISITOR_COOKIE, issued, visitorCookieOptions());
  return response;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return guardAdmin(request);
  const seg = firstSegment(pathname);

  // /demo/* is excluded from the CMS locale routing below, but still needs the
  // visitor cookie so flag decisions work there.
  if (seg === 'demo') {
    const { issued } = ensureVisitor(request);
    return withVisitor(NextResponse.next({ request }), issued);
  }

  // Default-locale prefix is visible → redirect to the clean path (canonical/SEO).
  //   /en/vb-demo → /vb-demo
  if (seg === DEFAULT_LOCALE) {
    const stripped =
      pathname.replace(new RegExp(`^/${DEFAULT_LOCALE}(?=/|$)`), '') || '/';
    return NextResponse.redirect(new URL(stripped + search, request.url));
  }

  // A non-default known locale is already present → leave it; [locale] is populated.
  if (KNOWN_LOCALE_SEGMENTS.includes(seg)) {
    const { issued } = ensureVisitor(request);
    return withVisitor(NextResponse.next({ request }), issued);
  }

  // Clean CMS path with no locale → rewrite into the default locale so [locale] is set.
  //   /vb-demo → /en/vb-demo
  const rewritten = `/${DEFAULT_LOCALE}${pathname}`;
  const { issued } = ensureVisitor(request);
  return withVisitor(
    NextResponse.rewrite(new URL(rewritten + search, request.url), { request }),
    issued,
  );
}

export const config = {
  // Run on everything EXCEPT API, Next internals, the preview/admin/styleguide
  // routes, and any path containing a dot (static assets like /logo.svg). The
  // preview, admin and styleguide routes live outside [locale] and must not be
  // rewritten into a locale. /demo is matched (for the visitor cookie) but is
  // special-cased at the top of proxy() so it is never locale-rewritten.
  matcher: ['/((?!api|_next/static|_next/image|preview|admin|styleguide|applications|favicon.ico|.*\\..*).*)'],
};
