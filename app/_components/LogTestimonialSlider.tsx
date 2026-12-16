'use client';
/* eslint-disable @next/next/no-img-element */

import { useRef, useState, type KeyboardEvent } from 'react';

export type Slide = {
  quote: string;
  name: string;
  company: string;
  jobTitle: string;
  photo: string | null;
  photoAlt: string;
  linkText: string;
  linkHref: string;
};

/**
 * One testimonial at a time with Previous / Next buttons and an N / total counter. Loops at both ends,
 * no autoplay. Every slide stays in the HTML (inactive ones are hidden and inert) so the quotes are
 * indexable and render on the server. Arrow keys work when the slider has focus.
 */
export default function LogTestimonialSlider({ slides, label }: { slides: Slide[]; label: string }) {
  const [index, setIndex] = useState(0);
  const [announce, setAnnounce] = useState(false);
  const regionRef = useRef<HTMLDivElement>(null);
  const total = slides.length;
  if (!total) return null;

  const go = (step: number) => {
    setAnnounce(true);
    setIndex((i) => (i + step + total) % total);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };

  return (
    <div ref={regionRef} role="region" aria-roledescription="carousel" aria-label={label} onKeyDown={total > 1 ? onKey : undefined}>
      <div className="grid">
        {slides.map((s, i) => {
          const active = i === index;
          return (
            <article
              key={i}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${total}`}
              aria-hidden={!active}
              inert={!active}
              className={`col-start-1 row-start-1 grid gap-8 transition-opacity duration-300 md:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] md:items-center ${
                active ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            >
              {s.photo ? (
                <img src={s.photo} alt={s.photoAlt} loading="lazy" className="aspect-square w-40 rounded-card object-cover md:w-full md:max-w-64" />
              ) : null}
              <div className={`border-l-4 border-bright-yellow pl-6 ${s.photo ? '' : 'md:col-span-2'}`}>
                <blockquote className="font-display text-xl font-bold leading-snug md:text-2xl">
                  <p>{s.quote}</p>
                </blockquote>
                <p className="mt-6 font-display text-lg font-extrabold">{s.name}</p>
                {s.jobTitle || s.company ? (
                  <p className="mt-1 text-sm">{[s.jobTitle, s.company].filter(Boolean).join(', ')}</p>
                ) : null}
                {s.linkHref ? (
                  <a href={s.linkHref} className="mt-4 inline-flex items-center gap-2 font-bold underline underline-offset-4 hover:text-blue-800">
                    {s.linkText || 'View Story'}
                    <span aria-hidden="true">&rsaquo;</span>
                  </a>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
      {total > 1 ? (
        <div className="mt-8 flex items-center gap-4">
          <button type="button" onClick={() => go(-1)} className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-blue-950 hover:bg-blue-950 hover:text-white">
            <span aria-hidden="true">&lsaquo;</span>
            <span className="sr-only">Previous testimonial</span>
          </button>
          <p className="min-w-12 text-center text-sm font-bold" aria-live={announce ? 'polite' : 'off'}>
            {index + 1} / {total}
          </p>
          <button type="button" onClick={() => go(1)} className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-blue-950 hover:bg-blue-950 hover:text-white">
            <span aria-hidden="true">&rsaquo;</span>
            <span className="sr-only">Next testimonial</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
