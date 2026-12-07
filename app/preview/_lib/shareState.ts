import { headers } from 'next/headers';
import {
  SHARE_TTL_OPTIONS,
  createShareToken,
  parseShareTarget,
  shareLinksAvailability,
} from '@/lib/shareLink';

export type ShareOption = { id: string; label: string; url: string; expiresAt: number };

export type ShareState =
  | { enabled: true; options: ShareOption[]; localhost: boolean }
  | { enabled: false; reason: string };

// Matches "localhost" or "127.0.0.1", with or without a trailing ":<port>".
const LOCALHOST_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/;

/**
 * Where the shared link should point. PREVIEW_SHARE_BASE_URL wins (set it to the public
 * origin when editing through a localhost preview host); otherwise the host this request
 * was served on, which is the real site when the CMS previews the deployed app.
 */
async function resolveOrigin(): Promise<{ origin: string; localhost: boolean } | undefined> {
  const configured = process.env.PREVIEW_SHARE_BASE_URL?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      return { origin: url.origin, localhost: LOCALHOST_HOST.test(url.host) };
    } catch {
      // fall through to the request host
    }
  }
  const h = await headers();
  const host = (h.get('x-forwarded-host') ?? h.get('host'))?.split(',')[0]?.trim();
  if (!host) return undefined;
  const localhost = LOCALHOST_HOST.test(host);
  const proto = (h.get('x-forwarded-proto') ?? (localhost ? 'http' : 'https')).split(',')[0].trim();
  return { origin: `${proto}://${host}`, localhost };
}

/**
 * The signed share links offered next to the preview. Undefined when the previewed
 * content cannot be identified (no/invalid key, ver or loc), so the control is not shown.
 * Only ever called after getPreviewContent succeeded, i.e. for someone the CMS let in.
 */
export async function buildShareState(raw: {
  key?: unknown;
  ver?: unknown;
  loc?: unknown;
}): Promise<ShareState | undefined> {
  const target = parseShareTarget(raw);
  if (!target) return undefined;

  const availability = shareLinksAvailability();
  if (!availability.ok) return { enabled: false, reason: availability.reason };

  const base = await resolveOrigin();
  if (!base) return undefined;

  const options: ShareOption[] = [];
  for (const ttl of SHARE_TTL_OPTIONS) {
    const created = createShareToken(target, ttl.seconds);
    if (!created) continue;
    options.push({
      id: ttl.id,
      label: ttl.label,
      url: `${base.origin}/preview/share/${created.token}`,
      expiresAt: created.expiresAt,
    });
  }
  return options.length ? { enabled: true, options, localhost: base.localhost } : undefined;
}