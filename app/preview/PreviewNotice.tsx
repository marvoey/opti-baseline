/**
 * A setup problem the person who runs this site should fix (today: OPTIMIZELY_CMS_URL missing or
 * wrong, see previewBridge in lib/preview.ts). A fixed bar at the bottom of the preview, so the page
 * layout and on-page editing are unaffected. No script, no CMS attributes.
 */
export default function PreviewNotice({ title, detail, hint }: { title: string; detail: string; hint?: string }) {
  return (
    <aside
      role="status"
      data-preview-notice=""
      className="fixed inset-x-3 bottom-3 z-[9999] mx-auto max-w-xl rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 shadow-lg"
    >
      <p className="font-semibold">{title}</p>
      <p className="mt-1">{detail}</p>
      {hint && <p className="mt-1 text-amber-800">{hint}</p>}
    </aside>
  );
}
