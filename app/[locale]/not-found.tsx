import Link from 'next/link';

/**
 * Branded 404 for the CMS catch-all (triggered by notFound() when no content
 * resolves). The site chrome (header + footer) comes from app/[locale]/layout,
 * which already wraps this component — do NOT add SiteChrome here or it renders
 * twice.
 */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-3xl flex-col items-center justify-center px-6 py-24 text-center">
      <p className="uli-type-xl text-blue-800">404</p>
      <h1 className="uli-type-md mt-4 text-uli-charcoal">Page not found</h1>
      <p className="mt-4 text-lg text-uli-slate">
        The page you’re looking for doesn’t exist or may have moved.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link href="/" className="uli-btn bg-blue-800 text-white hover:bg-blue-700">
          Back to home
        </Link>
        <a
          href="https://knowledge.uli.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="uli-btn border border-blue-800 text-blue-800 hover:bg-blue-50"
        >
          Explore Knowledge Finder
        </a>
      </div>
    </main>
  );
}
