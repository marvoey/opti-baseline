import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { LOCALE_SEGMENTS } from '@/lib/locales';
import { isAdminAuthorized, isAdminConfigured } from '@/lib/adminAuth';
import { readFxConfig } from '@/lib/fx/config';
import { FX_PATH_HEADER, FX_VISITOR_COOKIE, FX_VISITOR_HEADER, FX_VISITOR_MAX_AGE, visitorFromCookie } from '@/lib/fx/visitor';

/**
 * Next.js 16 Proxy (the replacement for Middleware) — locale clean-URLs for the
 * Optimizely CMS routes.
 *
 * Public URLs have no prefix for the default language (/vb-demo/) and a route segment for the
 * others (/fr/vb-demo/). Every CMS page is served by app/[locale]/[[...slug]], which needs the
 * [locale] param, so the proxy fills it in: a clean URL is rewritten into the default locale
 * (/vb-demo/ -> /en/vb-demo/, invisible to the browser) and a visible default prefix is
 * redirected away (/en/vb-demo/ -> /vb-demo/).
 *
 * The proxy does not decide how a page is looked up in Optimizely Graph: that is findPage in
 * lib/cms/content.ts (clean path first, the prefixed one as a fallback, scoped to the site's host).
 *
 * Routing only — NO data fetching here (Next docs explicitly discourage it).
 *
 * CMS-first routing: every path flows to the CMS catch-all. Adding a new CMS
 * page therefore needs no change here.
 *
 * Feature Experimentation (only when OPTIMIZELY_FX_SDK_KEY is set): every CMS page request gets the
 * visitor's FX user ID (a first-party cookie, created on the first visit) and the public path as request
 * headers, for lib/fx/decide.ts. Setting a cookie is not data fetching, so this stays routing only.
 */

const DEFAULT_LOCALE = process.env.OPTIMIZELY_DEFAULT_LOCALE || 'en';
// Route segments of the non-default locales enabled in the CMS, sourced from
// lib/locales.generated.ts (refreshed by `yarn dev` / `yarn build`, or `yarn gen:locales`). The default
// locale serves clean URLs, so it has no segment here.
const KNOWN_LOCALE_SEGMENTS = LOCALE_SEGMENTS;
// Read once, like DEFAULT_LOCALE: FX on or off for the life of the server.
const FX_ENABLED = readFxConfig() !== null;

/**
 * Pass a CMS page request on (rewritten or not), with the FX visitor headers when FX is on. A browser's
 * own values for those headers are overwritten, and a new visitor gets the cookie on the response.
 */
function toPage(request: NextRequest, rewriteTo?: URL): NextResponse {
  if (!FX_ENABLED) return rewriteTo ? NextResponse.rewrite(rewriteTo) : NextResponse.next();
  const visitor = visitorFromCookie(request.cookies.get(FX_VISITOR_COOKIE)?.value);
  const headers = new Headers(request.headers);
  headers.set(FX_VISITOR_HEADER, visitor.id);
  headers.set(FX_PATH_HEADER, request.nextUrl.pathname);
  const init = { request: { headers } };
  const response = rewriteTo ? NextResponse.rewrite(rewriteTo, init) : NextResponse.next(init);
  if (visitor.isNew) {
    response.cookies.set(FX_VISITOR_COOKIE, visitor.id, {
      httpOnly: true,
      sameSite: 'lax',
      secure: request.nextUrl.protocol === 'https:',
      path: '/',
      maxAge: FX_VISITOR_MAX_AGE,
    });
  }
  return response;
}

function firstSegment(pathname: string): string {
  return pathname.split('/')[1] ?? '';
}

/** Password gate for /admin (HTTP Basic). Also covers its server actions. */
function guardAdmin(request: NextRequest) {
  if (!isAdminConfigured()) {
    return new NextResponse('Admin is disabled: set ADMIN_PASSWORD to enable it.', { status: 503 });
  }
  if (isAdminAuthorized(request.headers.get('authorization'))) return NextResponse.next();
  return new NextResponse('Authentication required.', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Admin", charset="UTF-8"' },
  });
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return guardAdmin(request);
  const seg = firstSegment(pathname);

  // Default-locale prefix is visible → redirect to the clean path (canonical/SEO).
  //   /en/vb-demo → /vb-demo
  if (seg === DEFAULT_LOCALE) {
    const stripped =
      pathname.replace(new RegExp(`^/${DEFAULT_LOCALE}(?=/|$)`), '') || '/';
    // 308 (permanent): the prefixed URL never comes back, so search engines move its ranking to the
    // clean URL and browsers may cache the redirect. NextResponse.redirect defaults to 307 (temporary).
    // Same status Next uses for its own trailing-slash redirect.
    return NextResponse.redirect(new URL(stripped + search, request.url), 308);
  }

  // A non-default known locale is already present → leave it; [locale] is populated.
  if (KNOWN_LOCALE_SEGMENTS.includes(seg)) {
    return toPage(request);
  }

  // Clean CMS path with no locale → rewrite into the default locale so [locale] is set.
  //   /vb-demo → /en/vb-demo
  const rewritten = `/${DEFAULT_LOCALE}${pathname}`;
  return toPage(request, new URL(rewritten + search, request.url));
}

export const config = {
  // Run on everything EXCEPT API routes, Next internals, /preview, /admin, /docs and any path
  // containing a dot (static assets like /logo.svg). /preview, /admin and /docs live outside
  // [locale] and must not be rewritten into a locale; /admin is matched by the first
  // entry, for the password gate only. The exclusions are prefix matches, so a CMS page
  // whose path starts with one of them (e.g. /preview-2) is skipped too; /docs is the exception:
  // it only matches a whole segment, so /docs-and-guides still reaches the CMS.
  matcher: [
    '/admin/:path*',
    '/((?!api|_next/static|_next/image|preview|admin|docs(?:/|$)|favicon.ico|.*\\..*).*)',
  ],
};
