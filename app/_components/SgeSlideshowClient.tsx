'use client';

import { Children, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

/**
 * Slideshow for the [SGE] Media + Text block (cms/SgeMediaText.tsx): one full-width slide at a
 * time, previous/next arrows and dots. Lives here, not in cms/, because the arrows and dots need
 * client-side state.
 *
 * The slides are rendered on the server and passed in as children, so every slide is in the page
 * HTML (search engines, cms:e2e). Swiping still works on a phone: the track is a CSS scroll-snap
 * strip with the scrollbar hidden; the arrows and dots just scroll it.
 *
 * `ratio` is the frame shape (for example "2 / 1"); the block takes it from the first image's real
 * size, so slides are not cropped. The labels are for screen readers only; nothing here is visible text.
 */
export default function SgeSlideshowClient({
  children,
  label,
  ratio,
  attrs,
}: {
  children: ReactNode;
  /** Accessible name of the slideshow, for example the block heading. */
  label: string;
  /** CSS aspect-ratio of every slide frame. */
  ratio: string;
  /** On-page editing markers from pa('Field'). */
  attrs?: Record<string, string>;
}) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  // Follow the visible slide, whether it was reached by arrow, dot, keyboard or swipe.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setIndex(Math.round(el.scrollLeft / Math.max(el.clientWidth, 1))));
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('scroll', onScroll);
    };
  }, []);

  const go = (target: number) => {
    const el = track.current;
    if (!el || count === 0) return;
    const next = (target + count) % count;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: next * el.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      go(index + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      go(index - 1);
    }
  };

  const arrowClass =
    'absolute top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-charcoal shadow-md transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800';

  return (
    <div {...attrs} role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="relative">
        <div
          ref={track}
          tabIndex={0}
          onKeyDown={onKeyDown}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((slide, i) => (
            <div
              key={i}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${count}`}
              aria-hidden={i !== index}
              className="relative w-full shrink-0 snap-start overflow-hidden"
              style={{ aspectRatio: ratio }}
            >
              {slide}
            </div>
          ))}
        </div>

        {count > 1 ? (
          <>
            <button type="button" onClick={() => go(index - 1)} aria-label="Previous slide" className={`${arrowClass} left-3`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <button type="button" onClick={() => go(index + 1)} aria-label="Next slide" className={`${arrowClass} right-3`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </>
        ) : null}
      </div>

      {count > 1 ? (
        <div className="mt-4 flex justify-center gap-2">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(i)}
              aria-label={`Show slide ${i + 1}`}
              aria-current={i === index}
              className={`h-2.5 w-2.5 rounded-full bg-current transition-opacity ${i === index ? 'opacity-100' : 'opacity-30 hover:opacity-60'}`}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
