import Link from 'next/link';

/**
 * Branded 404 for the CMS catch-all (triggered by notFound() when no content
 * resolves). The site chrome (header + footer) comes from app/[locale]/layout,
 * which already wraps this component — do NOT add SiteChrome here or it renders
 * twice.
 */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
      <p className="font-display text-7xl text-blue-800">404</p>
      <h1 className="mt-4 text-3xl text-blue-950">This page has moved</h1>
      <p className="mt-3 text-khov-graphite">
        The page you’re looking for doesn’t exist or may have moved. Let’s get you back to finding
        your new dream home.
      </p>
      <Link
        href="/"
        className="mt-8 bg-blue-400 px-6 py-3 font-semibold text-blue-950 transition-colors hover:bg-blue-500"
      >
        Back to home
      </Link>
    </main>
  );
}
