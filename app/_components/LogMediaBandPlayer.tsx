'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

type Source = { kind: 'youtube' | 'vimeo' | 'file'; id?: string; url: string };

function embedUrl(s: Source): string {
  if (s.kind === 'youtube') return `https://www.youtube-nocookie.com/embed/${s.id}?autoplay=1&rel=0&playsinline=1`;
  if (s.kind === 'vimeo') return `https://player.vimeo.com/video/${s.id}?autoplay=1`;
  return s.url;
}

/**
 * Wraps the media band image with a play button. The button opens the video in a native dialog:
 * focus is trapped, Esc and the Close button shut it, and focus goes back to the play button.
 * The video is created only while the dialog is open, so closing it stops playback.
 */
export default function LogMediaBandPlayer({ source, title, children }: { source: Source; title: string; children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = 'hidden';
    }
  }, [open]);

  useEffect(() => () => {
    document.body.style.overflow = '';
  }, []);

  function close() {
    dialogRef.current?.close();
  }

  function onClose() {
    setOpen(false);
    document.body.style.overflow = '';
    triggerRef.current?.focus();
  }

  return (
    <div className="relative">
      {children}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-blue-950 shadow-card transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bright-yellow"
      >
        <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
          <path d="M8 5v14l11-7z" />
        </svg>
        <span className="sr-only">{title}</span>
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={onClose}
        onClick={(e) => {
          if (e.target === dialogRef.current) close();
        }}
        className="m-auto w-[min(92vw,1100px)] rounded-panel bg-black p-0 text-white backdrop:bg-black/80"
      >
        <div className="flex items-center justify-between gap-4 p-3">
          <h2 id={titleId} className="font-display text-base font-bold">
            {title}
          </h2>
          <button type="button" onClick={close} className="btn btn-on-dark">
            Close
          </button>
        </div>
        {open ? (
          <div className="aspect-video w-full">
            {source.kind === 'file' ? (
              <video src={source.url} controls autoPlay playsInline className="h-full w-full" />
            ) : (
              <iframe
                src={embedUrl(source)}
                title={title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="h-full w-full border-0"
              />
            )}
          </div>
        ) : null}
      </dialog>
    </div>
  );
}