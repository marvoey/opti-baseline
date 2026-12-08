import type { PreviewMedia } from '../_lib/loadPreview';

const IMAGE = /\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i;
const PDF = /\.pdf(\?|$)/i;

/**
 * What the editor sees in the preview pane when a file item is selected (the report
 * PDF, a cover image). Files are not pages, so this is a plain card: name, kind and a
 * link that opens the file itself.
 */
export default function MediaPreview({ media }: { media: PreviewMedia }) {
  const probe = `${media.url ?? ''} ${media.name}`;
  const kind = PDF.test(probe) ? 'PDF file' : IMAGE.test(probe) ? 'Image' : 'File';
  const showImage = Boolean(media.url) && IMAGE.test(media.url ?? '');

  return (
    <main className="w-full px-6 py-12 lg:py-16">
      <div className="mx-auto max-w-3xl">
        <p className="text-sm font-bold uppercase tracking-[0.7px] text-uli-slate">{kind}</p>
        <h1 className="uli-type-md mt-3 break-words">{media.name}</h1>
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={media.url ?? ''} alt={media.name} className="mt-8 max-h-[60vh] w-auto border border-black/10" />
        ) : null}
        {media.url ? (
          <a
            href={media.url}
            target="_blank"
            rel="noreferrer"
            className="uli-btn mt-8 inline-block bg-blue-800 text-white hover:bg-blue-700"
          >
            Open the file
          </a>
        ) : (
          <p className="mt-8 text-uli-slate">This file has no public URL yet.</p>
        )}
      </div>
    </main>
  );
}
