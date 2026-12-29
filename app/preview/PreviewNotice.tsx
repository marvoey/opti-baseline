/**
 * A setup problem the person who runs this site should fix (today: OPTIMIZELY_CMS_URL missing or
 * wrong, see previewBridge in lib/preview.ts). A strip in the preview's top bar (PreviewToolbar), above the
 * site and its blocks, so the CMS editor's overlays never cover it. No script, no CMS attributes.
 */
export default function PreviewNotice({ title, detail, hint }: { title: string; detail: string; hint?: string }) {
  return (
    <aside
      role="status"
      data-preview-notice=""
      className="border-t border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900"
    >
      <p className="font-semibold">{title}</p>
      <p className="mt-1">{detail}</p>
      {hint && <p className="mt-1 text-amber-800">{hint}</p>}
    </aside>
  );
}
