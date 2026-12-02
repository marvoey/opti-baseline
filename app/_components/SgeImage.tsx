import Image from 'next/image';
import type { CSSProperties } from 'react';
import type { SgeImageSource } from '../../cms/sgeMedia';

/**
 * The one place the [SGE] blocks render an image, through next/image so every image is resized and
 * re-encoded for the visitor's screen (same approach as UliImage on the ULI branch).
 *
 *   fill  -> the image fills its parent, which must be positioned (`relative`/`absolute`) and sized.
 *   else  -> the image keeps its own shape. CMS media knows its width and height; a legacy URL does
 *            not, so a placeholder size is passed and the CSS (`h-auto` / `w-auto`) lets the real
 *            shape take over once the file has loaded.
 *
 * CMS media is resized through next/image (the CMS host is allowed in next.config.ts). A legacy URL
 * (the deprecated fallback) is shown unoptimized, loaded by the browser straight from its own host as
 * before, so the server never fetches third-party images.
 * `attrs` carries the on-page editing markers from `pa('Field')`; next/image passes them to the <img>.
 * `preload` is for the single above-the-fold image only (Next 16 renamed `priority` to `preload`).
 */
const PLACEHOLDER = { width: 1200, height: 900 };

export default function SgeImage({
  image,
  alt = '',
  sizes,
  fill = false,
  className,
  style,
  preload = false,
  eager = false,
  attrs,
  ariaHidden,
}: {
  image: SgeImageSource;
  /** Empty for decorative images. */
  alt?: string;
  /** How wide the image renders, per breakpoint, so the browser can pick the right file. */
  sizes: string;
  fill?: boolean;
  className?: string;
  style?: CSSProperties;
  preload?: boolean;
  /** Load now instead of lazily (not needed with `preload`). */
  eager?: boolean;
  attrs?: Record<string, string>;
  ariaHidden?: boolean;
}) {
  const common = {
    src: image.src,
    sizes,
    className,
    style,
    preload,
    loading: preload ? undefined : eager ? ('eager' as const) : ('lazy' as const),
    unoptimized: Boolean(image.legacy) || /\.svg(\?|$)/i.test(image.src),
    'aria-hidden': ariaHidden,
    ...attrs,
  };
  if (fill) return <Image {...common} alt={alt} fill />;
  return <Image {...common} alt={alt} width={image.width ?? PLACEHOLDER.width} height={image.height ?? PLACEHOLDER.height} />;
}
