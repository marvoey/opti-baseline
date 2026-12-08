'use client';

import { useEffect, useRef, useState } from 'react';
import type { ShareState } from '../_lib/shareState';

type CopyStatus = 'idle' | 'copied' | 'manual';

const BUTTON =
  'inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-100';

// Inside the CMS editor the preview runs in a cross-origin iframe, where the async
// Clipboard API is often blocked by a permissions policy. execCommand('copy') on a
// selected input still works there, so it is the fallback.
async function copyToClipboard(text: string, input: HTMLInputElement | null): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // fall through to the selection-based copy
  }
  if (!input) return false;
  input.focus();
  input.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  }
}

function formatExpiry(ms: number): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(ms);
}

function LinkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5" />
      <path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5" />
    </svg>
  );
}

/**
 * "Share draft link" control in the CMS preview toolbar (PreviewToolbar.tsx). The signed
 * links are made on the server (app/preview/_lib/shareState.ts); this only lets the
 * editor pick how long the link should work and copy it.
 *
 * The panel opens in normal flow below the button (growing the toolbar), never floating
 * over the page: the CMS's block overlays in the parent window would cover it.
 */
export default function SharePreviewLink({ share }: { share: ShareState }) {
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState('7d');
  const [status, setStatus] = useState<CopyStatus>('idle');
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!share.enabled) {
    return (
      <button type="button" disabled title={share.reason} className={`${BUTTON} cursor-not-allowed opacity-60 hover:bg-white`}>
        <LinkIcon />
        Share link unavailable
      </button>
    );
  }

  const selected = share.options.find((o) => o.id === selectedId) ?? share.options[0];

  const copy = async () => {
    const ok = await copyToClipboard(selected.url, inputRef.current);
    setStatus(ok ? 'copied' : 'manual');
    if (ok) window.setTimeout(() => setStatus('idle'), 2500);
  };

  return (
    <div ref={rootRef} className="flex flex-col items-end">
      <button type="button" className={BUTTON} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <LinkIcon />
        Share draft link
      </button>

      {/* Slides open by animating the row height 0fr -> 1fr (no measured heights needed). While
          closed it is inert + invisible, so it cannot take focus or be read by assistive tech. */}
      <div
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-out motion-reduce:transition-none ${
          open ? 'visible grid-rows-[1fr] opacity-100' : 'invisible grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            role="dialog"
            aria-label="Share this draft outside the team"
            className={`mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-lg border border-gray-200 bg-white p-4 text-left text-xs text-gray-700 shadow-sm transition-transform duration-300 ease-out motion-reduce:transition-none ${
              open ? 'translate-y-0' : '-translate-y-3'
            }`}
          >
            <p className="text-sm font-semibold text-gray-900">Share this draft outside the team</p>
            <p className="mt-1 leading-relaxed text-gray-600">
              Anyone with the link can view this version without a CMS login. It is read-only and kept out of search
              engines.
            </p>

            <fieldset className="mt-3">
              <legend className="mb-1 font-medium text-gray-900">Link works for</legend>
              <div className="flex gap-1.5">
                {share.options.map((o) => (
                  <label
                    key={o.id}
                    className={`flex-1 cursor-pointer rounded-md border px-2 py-1 text-center ${
                      o.id === selected.id ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 bg-white hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="share-ttl"
                      value={o.id}
                      checked={o.id === selected.id}
                      onChange={() => {
                        setSelectedId(o.id);
                        setStatus('idle');
                      }}
                      className="sr-only"
                    />
                    {o.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <input
              ref={inputRef}
              readOnly
              value={selected.url}
              aria-label="Shareable draft link"
              onFocus={(e) => e.currentTarget.select()}
              className="mt-3 w-full rounded-md border border-gray-200 bg-gray-50 px-2 py-1.5 font-mono text-[11px] text-gray-700"
            />

            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={copy}
                className="rounded-md bg-gray-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-gray-700"
              >
                {status === 'copied' ? 'Copied' : 'Copy link'}
              </button>
              <a
                href={selected.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-100"
              >
                Open
              </a>
              <span aria-live="polite" className="text-[11px] text-gray-500">
                {status === 'manual' ? 'Press Ctrl+C to copy' : ''}
              </span>
            </div>

            <p className="mt-3 leading-relaxed text-gray-500">
              Expires {formatExpiry(selected.expiresAt)}. Shows this version as last saved, so changes you save appear on the
              reviewer&apos;s next refresh. The link cannot be withdrawn early.
            </p>

            {share.localhost && (
              <p className="mt-2 rounded-md border border-amber-300 bg-amber-50 p-2 leading-relaxed text-amber-900">
                This link points at localhost, so people outside your machine cannot open it. Preview from the deployed
                site, or set PREVIEW_SHARE_BASE_URL to the public address.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}