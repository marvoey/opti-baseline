import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';

/**
 * What the preview shows when an editor opens an uploaded image, video or file in the CMS.
 *
 * One component for the three built-in media types (lib/cms/mediaTypes.ts), told apart by
 * `__typename`. Media is never part of a page, so this renders only on /preview.
 *
 * The file URL is `_metadata.url.default`. It carries no preview token: an unpublished file
 * fails to load, and NextPreviewComponent retries it with the token (see app/preview/page.tsx).
 */
type MediaContent = {
  __typename?: string;
  __composition?: { key: string };
  _metadata?: {
    displayName?: string | null;
    mimeType?: string | null;
    url?: { default?: string | null } | null;
  } | null;
  [key: string]: unknown;
};

export default function MediaPreview({ content }: { content: MediaContent }) {
  const { pa, src } = getPreviewUtils(content);
  const url = src(content._metadata?.url?.default);
  const name = content._metadata?.displayName ?? '';
  const mimeType = content._metadata?.mimeType ?? '';

  return (
    <main {...pa(content.__composition)} className="mx-auto flex max-w-4xl flex-col items-center gap-4 px-6 py-12">
      {!url ? (
        <p className="rounded border border-dashed border-gray-300 p-12 text-sm text-gray-500">
          This file has no URL yet. Publish it to preview it here.
        </p>
      ) : content.__typename === 'ImageMedia' ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={name} className="h-auto max-h-[70vh] w-auto max-w-full rounded object-contain" />
      ) : content.__typename === 'VideoMedia' ? (
        <video src={url} controls className="max-h-[70vh] w-full rounded" />
      ) : (
        <a href={url} target="_blank" rel="noopener noreferrer" className="text-base font-medium text-blue-700 underline">
          {name || 'Open file'}
        </a>
      )}
      {(name || mimeType) && (
        <p className="text-center font-mono text-xs text-gray-500">
          {name}
          {mimeType && <span className="ml-2 opacity-70">{mimeType}</span>}
        </p>
      )}
    </main>
  );
}
