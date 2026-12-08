import { getQuickLinks } from '@/lib/devQuickLinks';

// Never cache: the list is read from the file system (app/ and public/) on each request.
export const dynamic = 'force-dynamic';

/** Feeds the quick links menu in the static HTML pages in public/ (see public/dev-quick-links.js). */
export function GET() {
  return Response.json(getQuickLinks());
}
