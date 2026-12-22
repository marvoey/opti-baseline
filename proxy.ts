import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { LOCALE_SEGMENTS } from '@/lib/locales';
import { isAdminAuthorized, isAdminConfigured } from '@/lib/adminAuth';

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
 */

const DEFAULT_LOCALE = process.env.OPTIMIZELY_DEFAULT_LOCALE || 'en';
// Route segments of the non-default locales enabled in the CMS, sourced from
// lib/locales.generated.ts (refreshed by `yarn dev` / `yarn build`, or `yarn gen:locales`). The default
// locale serves clean URLs, so it has no segment here.
const KNOWN_LOCALE_SEGMENTS = LOCALE_SEGMENTS;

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
    return NextResponse.next();
  }

  // Clean CMS path with no locale → rewrite into the default locale so [locale] is set.
  //   /vb-demo → /en/vb-demo
  const rewritten = `/${DEFAULT_LOCALE}${pathname}`;
  return NextResponse.rewrite(new URL(rewritten + search, request.url));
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
