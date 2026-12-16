'use client';

import { useRef, useState, useSyncExternalStore, type FormEvent } from 'react';

/*
 * Interactive parts of the K. Hovnanian hero (cms/KhoHeroBlock.tsx).
 * Imported by a cms/*.tsx file, so it is bundled by the CMS CLI: no next/* or lucide-react.
 */

/** Turn any Vimeo URL into a muted, looping background-mode player URL. */
function vimeoBackgroundUrl(raw: string): string | null {
  try {
    const u = new URL(raw);
    if (!/vimeo\.com$/.test(u.hostname)) return null;
    const id = u.pathname.split('/').filter(Boolean).find((p) => /^\d+$/.test(p));
    if (!id) return null;
    const out = new URL(`https://player.vimeo.com/video/${id}`);
    u.searchParams.forEach((v, k) => out.searchParams.set(k, v));
    for (const [k, v] of Object.entries({ background: '1', autoplay: '1', loop: '1', muted: '1', dnt: '1' })) {
      out.searchParams.set(k, v);
    }
    return out.toString();
  } catch {
    return null;
  }
}

const iconCls = 'h-5 w-5';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}
/** True when the visitor asked for reduced motion (true on the server, so the video never SSRs). */
function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => true,
  );
}

/** Background video layer plus an accessible pause / play button (lower right). */
export function KhoHeroVideo({ videoUrl }: { videoUrl: string }) {
  const src = vimeoBackgroundUrl(videoUrl);
  const frame = useRef<HTMLIFrameElement>(null);
  // Respect reduced motion: then the video only starts when the visitor presses play.
  const reduced = useReducedMotion();
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const loaded = started || !reduced;
  const playing = loaded && !paused;

  if (!src) return null;

  function toggle() {
    if (!loaded) {
      setStarted(true);
      setPaused(false);
      return;
    }
    frame.current?.contentWindow?.postMessage(
      JSON.stringify({ method: playing ? 'pause' : 'play' }),
      'https://player.vimeo.com',
    );
    setPaused(playing);
  }

  return (
    <>
      {loaded ? (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <iframe
            ref={frame}
            src={src}
            title="Background video"
            tabIndex={-1}
            allow="autoplay; fullscreen; picture-in-picture"
            className="absolute left-1/2 top-1/2 h-[56.25vw] min-h-full w-[177.78vh] min-w-full -translate-x-1/2 -translate-y-1/2 border-0"
          />
        </div>
      ) : null}
      <button
        type="button"
        onClick={toggle}
        aria-pressed={!playing}
        aria-label={playing ? 'Pause background video' : 'Play background video'}
        title={playing ? 'Pause background video' : 'Play background video'}
        className="absolute bottom-6 right-6 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-white/20 text-white ring-1 ring-white/50 backdrop-blur transition-colors hover:bg-white/35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {playing ? (
          <svg viewBox="0 0 24 24" fill="currentColor" className={iconCls} aria-hidden="true">
            <rect x="6" y="5" width="4" height="14" />
            <rect x="14" y="5" width="4" height="14" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="currentColor" className={iconCls} aria-hidden="true">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>
    </>
  );
}

/** Demo search field. Goes to `actionUrl` (with ?q=) when set, otherwise does nothing. */
export function KhoHeroSearch({
  placeholder,
  actionUrl,
}: {
  placeholder?: string | null;
  actionUrl?: string | null;
}) {
  const [q, setQ] = useState('');
  const label = placeholder || 'Search';

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!actionUrl) return;
    const sep = actionUrl.includes('?') ? '&' : '?';
    window.location.assign(q ? `${actionUrl}${sep}q=${encodeURIComponent(q)}` : actionUrl);
  }

  return (
    <form role="search" onSubmit={onSubmit} className="mx-auto mt-8 w-full max-w-2xl">
      <label className="relative flex items-center bg-white shadow-xl">
        <span className="sr-only">{label}</span>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="pointer-events-none absolute left-5 h-5 w-5 text-blue-950"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={label}
          aria-label={label}
          className="w-full bg-transparent py-4 pl-14 pr-5 text-base text-khov-ink placeholder:text-khov-graphite focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-800"
        />
      </label>
    </form>
  );
}

/** Chevron at the bottom of the hero that scrolls to the next section. */
export function KhoSkipButton() {
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <button
      ref={ref}
      type="button"
      aria-label="Skip to next content"
      title="Skip to next content"
      onClick={() => {
        const section = ref.current?.closest('section');
        if (!section) return;
        const top = section.getBoundingClientRect().bottom + window.scrollY - 80;
        window.scrollTo({ top, behavior: 'smooth' });
      }}
      className="absolute bottom-6 left-1/2 z-20 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full text-white transition-transform hover:translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-7 w-7" aria-hidden="true">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
  );
}
