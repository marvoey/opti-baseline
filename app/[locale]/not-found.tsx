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
      <p className="font-display text-8xl font-extrabold tracking-wide text-blue-800">404</p>
      <h1 className="mt-4 text-4xl text-charcoal">Not a winning page</h1>
      <p className="mt-3 text-charcoal/70">
        The page you&rsquo;re looking for doesn&rsquo;t exist or may have moved. Let&rsquo;s get you
        back to the Falls.
      </p>
      <Link
        href="/"
        className="mt-8 rounded-[15px] bg-blue-800 px-6 py-3 font-bold uppercase tracking-wide text-white transition-colors hover:bg-blue-900"
      >
        Back to Home
      </Link>
    </main>
  );
}
