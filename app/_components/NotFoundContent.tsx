import Link from 'next/link';

/**
 * The 404 message, shared so a missing page looks the same everywhere:
 *  - app/[locale]/[[...slug]]/page.tsx (NotFoundPage): the server HTML for a missing page.
 *  - app/[locale]/not-found.tsx: after hydration, and when navigating inside the site.
 * No site chrome here; app/[locale]/layout provides it.
 */
export default function NotFoundContent() {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
      <p className="text-6xl font-bold text-blue-800">404</p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-3 text-slate-600">The page you’re looking for doesn’t exist or may have moved.</p>
      <Link
        href="/"
        className="mt-8 rounded-full bg-blue-800 px-6 py-3 font-bold text-white transition-colors hover:bg-blue-900"
      >
        Back to home
      </Link>
    </main>
  );
}
