'use client';

import { useRef, useState, type ReactNode } from 'react';

/*
 * Slide track for cms/KhoCarouselBlock.tsx: previous / next buttons, a live "Slide N of M"
 * status and a progress bar. Variant "looks" shows ~3 cards; variant "accordion" shows ~2 tall
 * image cards whose body is revealed by a Show more toggle. All slide content is rendered on the
 * server and passed in as nodes. Imported by a cms/*.tsx file, so no next/* or lucide-react.
 */

export type KhoCarouselItem = {
  id: string;
  /** Image (server-rendered). */
  media: ReactNode;
  /** Looks: logotype + text under the image. */
  content?: ReactNode;
  /** Accordion: card title and the body revealed by Show more (null hides the toggle). */
  title?: string | null;
  body?: ReactNode | null;
};

export default function KhoCarouselClient({
  variant,
  items,
  dark = false,
}: {
  variant: 'looks' | 'accordion';
  items: KhoCarouselItem[];
  dark?: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const n = items.length;
  if (n === 0) return null;

  const basis = variant === 'looks' ? 'basis-[85%] md:basis-[46%] lg:basis-[31%]' : 'basis-[85%] md:basis-[48%]';

  function go(i: number) {
    const el = track.current;
    const target = el?.children[Math.max(0, Math.min(n - 1, i))] as HTMLElement | undefined;
    if (el && target) el.scrollTo({ left: target.offsetLeft, behavior: 'smooth' });
  }

  function onScroll() {
    const el = track.current;
    if (!el) return;
    if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) {
      setIndex(n - 1);
      return;
    }
    let best = 0;
    let dist = Infinity;
    Array.from(el.children).forEach((c, i) => {
      const d = Math.abs((c as HTMLElement).offsetLeft - el.scrollLeft);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    setIndex(best);
  }

  const ctrl = dark
    ? 'border-white/60 text-white hover:bg-white/15'
    : 'border-blue-950/40 text-blue-950 hover:bg-blue-950/10';

  return (
    <div>
      <div
        ref={track}
        onScroll={onScroll}
        className="relative flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((it, i) => {
          const isOpen = !!open[it.id];
          return (
            <div
              key={it.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${n}`}
              className={`shrink-0 snap-start ${basis}`}
            >
              {variant === 'looks' ? (
                <div className="h-full bg-white/70">
                  {it.media}
                  {it.content}
                </div>
              ) : (
                <div className="flex h-full flex-col">
                  <div className="relative">
                    {it.media}
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-black/75 to-transparent p-5 pt-16">
                      <h3 className="font-display text-xl text-white md:text-2xl">{it.title}</h3>
                      {it.body ? (
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={`kho-slide-${it.id}`}
                          aria-label={isOpen ? `Show less: ${it.title ?? ''}` : `Show more: ${it.title ?? ''}`}
                          onClick={() => setOpen((o) => ({ ...o, [it.id]: !isOpen }))}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/25 text-white ring-1 ring-white/60 transition-colors hover:bg-white/40"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                            {isOpen ? <path d="M5 12h14" /> : <path d="M12 5v14M5 12h14" />}
                          </svg>
                        </button>
                      ) : null}
                    </div>
                  </div>
                  {it.body ? (
                    <div id={`kho-slide-${it.id}`} hidden={!isOpen} className="bg-white/10 p-5 text-sm leading-relaxed">
                      {it.body}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex items-center gap-6">
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => go(index - 1)}
            disabled={index === 0}
            aria-label="Previous slide"
            className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors disabled:opacity-40 ${ctrl}`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
              <path d="m15 6-6 6 6 6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            disabled={index >= n - 1}
            aria-label="Next slide"
            className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors disabled:opacity-40 ${ctrl}`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
              <path d="m9 6 6 6-6 6" />
            </svg>
          </button>
        </div>
        <div className="flex-1">
          <div className={`h-1 w-full ${dark ? 'bg-white/20' : 'bg-blue-950/15'}`}>
            <div
              className={`h-1 transition-all ${dark ? 'bg-white' : 'bg-blue-950'}`}
              style={{ width: `${((index + 1) / n) * 100}%` }}
            />
          </div>
        </div>
        <p aria-live="polite" className={`text-sm tabular-nums ${dark ? 'text-white/80' : 'text-khov-graphite'}`}>
          Slide {index + 1} of {n}
        </p>
      </div>
    </div>
  );
}
