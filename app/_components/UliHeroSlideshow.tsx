'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { PauseCircleIcon, PlayCircleIcon } from './UliIcons';
import UliImage from './UliImage';

export type HeroSlideData = { src: string; alt: string };

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

/**
 * ULI home hero slideshow: photos cross-fade (default 4000 ms per slide, 800 ms
 * fade, from uli.org's own settings) with a play/pause toggle. One instance is
 * rendered for desktop (right half of the hero) and one for mobile (above the
 * headline); the server component hides the one that does not apply.
 *
 * Every slide is in the DOM (only the opacity changes), so the markup is the
 * same on the server and the client. Autoplay is off when the visitor prefers
 * reduced motion, until they press play.
 */
export default function UliHeroSlideshow({
  slides,
  sizes,
  intervalMs = 4000,
  transitionMs = 800,
  toggleClassName = 'bottom-4 right-4',
}: {
  slides: HeroSlideData[];
  /** How wide the slideshow renders per breakpoint (for next/image). */
  sizes: string;
  intervalMs?: number;
  transitionMs?: number;
  /** Position of the pause/play button inside the slideshow. */
  toggleClassName?: string;
}) {
  const [index, setIndex] = useState(0);
  // null = follow the visitor's motion preference until they press the button.
  const [paused, setPaused] = useState<boolean | null>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
  const running = paused === null ? !reducedMotion : !paused;

  useEffect(() => {
    if (!running || slides.length < 2) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), intervalMs);
    return () => window.clearInterval(timer);
  }, [running, slides.length, intervalMs]);

  return (
    <div className="relative size-full overflow-hidden" role="group" aria-roledescription="slideshow">
      {slides.map((slide, i) => (
        <UliImage
          key={`${slide.src}-${i}`}
          image={slide}
          alt={slide.alt}
          sizes={sizes}
          eager={i === 0}
          ariaHidden={i !== index}
          className={`object-cover object-top transition-opacity ease-in-out ${
            i === index ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ transitionDuration: `${transitionMs}ms` }}
        />
      ))}
      {slides.length > 1 ? (
        <button
          type="button"
          onClick={() => setPaused(running)}
          className={`absolute z-30 text-white opacity-60 transition-opacity duration-300 hover:opacity-100 focus-visible:opacity-100 ${toggleClassName}`}
        >
          <span className="sr-only">{running ? 'Pause slideshow' : 'Play slideshow'}</span>
          {running ? <PauseCircleIcon className="size-9" /> : <PlayCircleIcon className="size-9" />}
        </button>
      ) : null}
    </div>
  );
}
