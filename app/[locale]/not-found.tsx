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
      <p className="text-6xl font-bold text-blue-800">404</p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-3 text-slate-600">
        The page you’re looking for doesn’t exist or may have moved.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex min-h-14 items-center justify-center rounded-full border border-blue-950 bg-blue-200 px-8 text-base font-medium text-blue-950 transition-colors hover:bg-blue-100 sm:min-h-16 sm:text-lg"
      >
        Back to home
      </Link>
    </main>
  );
}
