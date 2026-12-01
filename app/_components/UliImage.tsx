import Image from 'next/image';
import type { CSSProperties } from 'react';

/**
 * The one place the ULI blocks render an image: next/image in `fill` mode (the parent must be
 * positioned: `relative`, `absolute` or `fixed`, with a size), so every image is resized and re-encoded
 * for the visitor's screen. CMS media comes from the CMS host (images.remotePatterns in next.config.ts);
 * legacy images are local files or the Azure event storage.
 *
 * `preload` is for the single above-the-fold (LCP) image only. Next 16 renamed `priority` to
 * `preload`, and it must not be combined with `loading`.
 */
export default function UliImage({
  image,
  alt = '',
  sizes,
  className,
  style,
  preload = false,
  eager = false,
  ariaHidden,
}: {
  image: { src: string };
  /** Empty for decorative images. */
  alt?: string;
  /** How wide the image renders, per breakpoint, so the browser can pick the right file. */
  sizes: string;
  className?: string;
  style?: CSSProperties;
  preload?: boolean;
  /** Load now instead of lazily (not needed with `preload`). */
  eager?: boolean;
  ariaHidden?: boolean;
}) {
  return (
    <Image
      src={image.src}
      alt={alt}
      fill
      sizes={sizes}
      className={className}
      style={style}
      preload={preload}
      loading={preload ? undefined : eager ? 'eager' : 'lazy'}
      unoptimized={/\.svg(\?|$)/i.test(image.src)}
      aria-hidden={ariaHidden}
    />
  );
}
