/**
 * Shown in place of the content when the preview cannot render it. Plain markup inside the site
 * chrome, so the editor still sees a working page and the CMS bridge keeps running.
 */
export default function PreviewMessage({ title, detail, hint }: { title: string; detail: string; hint?: string }) {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-2xl flex-col justify-center px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-wider text-amber-700">Preview</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-3 break-words font-mono text-sm text-slate-700">{detail}</p>
      {hint && <p className="mt-4 text-sm text-slate-600">{hint}</p>}
    </main>
  );
}
