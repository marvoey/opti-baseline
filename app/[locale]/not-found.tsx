import NotFoundContent from '../_components/NotFoundContent';

/**
 * 404 rendered by the notFound() boundary of the [locale] segment: after hydration on a missing
 * page, and when navigating to a missing page inside the site. The server HTML for a missing page
 * comes from the catch-all (app/[locale]/[[...slug]]/page.tsx, NotFoundPage), which shows the same
 * NotFoundContent.
 *
 * The site chrome comes from app/[locale]/layout, which wraps this component, so do NOT add
 * SiteChrome here or it renders twice.
 */
export default function NotFound() {
  return <NotFoundContent />;
}
