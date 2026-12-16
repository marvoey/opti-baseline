import { cache } from 'react';

/**
 * Per-request record of the CMS page being rendered. The catch-all route sets it before the page
 * body renders, so a block (for example the page banner's breadcrumb) can find out which page it
 * sits on without receiving the route params. React's cache() gives every request its own copy.
 */
type RequestPath = { locale: string; slug: string[] };

const store = cache((): RequestPath => ({ locale: '', slug: [] }));

export function setRequestPath(locale: string, slug: string[]): void {
  const current = store();
  current.locale = locale;
  current.slug = slug;
}

export function getRequestPath(): RequestPath {
  return store();
}