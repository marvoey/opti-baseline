'use client';

import { useState, type KeyboardEvent } from 'react';
import { ChevronIcon } from './UliIcons';
import UliImage from './UliImage';

export type StorySlideData = {
  title: string;
  image: string;
  alt: string;
  label: string;
  href: string;
  target?: string;
  rel?: string;
};

/**
 * ULI "top stories" carousel: green panel with an angled photo, one story at a
 * time, previous/next buttons (disabled at the ends, as on uli.org), dot
 * pagination and arrow-key support. No autoplay (not verified in the source).
 *
 * All slides are in the DOM, stacked in one grid cell; inactive ones are
 * invisible, so they are not focusable and the server markup lists every story.
 */
export default function UliStoryCarousel({ slides }: { slides: StorySlideData[] }) {
  const [index, setIndex] = useState(0);
  const last = slides.length - 1;
  const go = (i: number) => setIndex(Math.max(0, Math.min(last, i)));

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'ArrowLeft') go(index - 1);
    if (e.key === 'ArrowRight') go(index + 1);
  }

  const navButton =
    'flex size-11 items-center justify-center bg-white text-blue-800 transition-opacity hover:bg-blue-50 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-white';

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Top stories"
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="mx-auto max-w-[1175px] outline-offset-4"
    >
      <div className="grid overflow-hidden bg-blue-800">
        {slides.map((slide, i) => {
          const active = i === index;
          return (
            <article
              key={`${slide.title}-${i}`}
              aria-hidden={!active}
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${slides.length}`}
              className={`col-start-1 row-start-1 flex flex-col-reverse transition-opacity duration-500 md:flex-row ${
                active ? 'opacity-100' : 'invisible opacity-0'
              }`}
            >
              <div className="flex flex-col items-start justify-center gap-6 p-8 text-white md:w-[46%] lg:p-14">
                <h2 className="uli-type-sm">{slide.title}</h2>
                <a
                  href={slide.href}
                  target={slide.target}
                  rel={slide.rel}
                  className="uli-btn bg-white text-blue-800 hover:bg-blue-50"
                >
                  {slide.label}
                </a>
              </div>
              <div className="relative aspect-[748/470] md:aspect-auto md:min-h-[360px] md:w-[54%] lg:min-h-[420px]">
                {slide.image ? (
                  <UliImage
                    image={{ src: slide.image }}
                    alt={slide.alt}
                    sizes="(min-width: 768px) 640px, 100vw"
                    eager={i === 0}
                    className="object-cover md:[clip-path:polygon(12%_0,100%_0,100%_100%,0_100%)]"
                  />
                ) : null}
              </div>
            </article>
          );
        })}
      </div>

      {slides.length > 1 ? (
        <div className="flex items-center justify-center gap-4 py-6">
          <button type="button" className={navButton} onClick={() => go(index - 1)} disabled={index === 0}>
            <ChevronIcon dir="left" className="size-5" />
            <span className="sr-only">Previous story</span>
          </button>
          <div className="flex items-center gap-3 px-2">
            {slides.map((slide, i) => (
              <button
                key={`dot-${slide.title}-${i}`}
                type="button"
                onClick={() => go(i)}
                aria-label={`Go to story ${i + 1}`}
                aria-current={i === index}
                className={`size-[11px] rounded-full border-[1.5px] border-blue-600 transition-colors ${
                  i === index ? 'bg-blue-600' : 'bg-transparent hover:bg-blue-600'
                }`}
              />
            ))}
          </div>
          <button type="button" className={navButton} onClick={() => go(index + 1)} disabled={index === last}>
            <ChevronIcon dir="right" className="size-5" />
            <span className="sr-only">Next story</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
