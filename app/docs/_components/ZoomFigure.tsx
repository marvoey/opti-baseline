'use client';

import Zoom from 'react-medium-image-zoom';
import 'react-medium-image-zoom/dist/styles.css';

/** An image that enlarges when clicked (react-medium-image-zoom: keyboard and screen-reader friendly). */
export default function ZoomFigure({ src, alt, caption }: { src: string; alt: string; caption: string }) {
  return (
    <figure className="rounded-xl border border-slate-200 bg-white p-3">
      <Zoom>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="h-auto w-full" />
      </Zoom>
      <figcaption className="mt-2 text-center text-sm text-slate-600">{caption} Click the picture to enlarge it.</figcaption>
    </figure>
  );
}
