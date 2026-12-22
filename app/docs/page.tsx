import Link from 'next/link';

export default function DocsIndex() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="font-display text-4xl font-bold text-slate-900">Docs</h1>
      <p className="mt-3 text-lg text-slate-600">Short guides to how this site works, using its real code.</p>
      <ul className="mt-8 space-y-3">
        <li>
          <Link
            href="/docs/request-lifecycle/"
            className="block rounded-xl border border-slate-200 p-5 hover:border-blue-600 hover:bg-blue-50"
          >
            <span className="block font-semibold text-slate-900">How a request becomes a page</span>
            <span className="text-sm text-slate-600">
              From the browser asking for a URL to the finished HTML, one step at a time.
            </span>
          </Link>
        </li>
      </ul>
    </main>
  );
}
