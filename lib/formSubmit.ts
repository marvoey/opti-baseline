/**
 * Rules for the form submit forwarder (app/api/forms/submit/route.ts).
 *
 * A form's Submit URL is typed by an editor in the CMS, so the forwarder treats it as untrusted
 * input: it only forwards to https hosts on an allowlist. Without that, anyone who finds the route
 * could use this server to POST to any host.
 *
 * Configure with FORMS_SUBMIT_ALLOWED_HOSTS (comma separated, `*.example.com` allowed). The default
 * covers the demo webhook receiver and this demo's own domains.
 */

const DEFAULT_ALLOWED_HOSTS = ['webhook.site', '*.webhook.site', '*.optimoey.com'];

export function allowedSubmitHosts(
  env: string | undefined = process.env.FORMS_SUBMIT_ALLOWED_HOSTS,
): string[] {
  const configured = (env ?? '')
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
  return configured.length > 0 ? configured : DEFAULT_ALLOWED_HOSTS;
}

function hostMatches(host: string, pattern: string): boolean {
  if (pattern.startsWith('*.')) return host.endsWith(pattern.slice(1));
  return host === pattern;
}

export type SubmitTarget =
  | { ok: true; url: URL }
  | { ok: false; reason: 'missing' | string };

export function resolveSubmitTarget(
  raw: unknown,
  options: { allowedHosts?: string[]; production?: boolean } = {},
): SubmitTarget {
  if (typeof raw !== 'string' || raw.trim() === '') return { ok: false, reason: 'missing' };

  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, reason: 'the Submit URL is not an absolute URL' };
  }

  const production = options.production ?? process.env.NODE_ENV === 'production';
  const host = url.hostname.toLowerCase();
  const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';

  // Local development may post to a receiver on this machine; production never does.
  if (!production && isLocal && (url.protocol === 'http:' || url.protocol === 'https:')) {
    return { ok: true, url };
  }
  if (url.protocol !== 'https:') return { ok: false, reason: 'only https Submit URLs are allowed' };
  if (url.username || url.password) {
    return { ok: false, reason: 'a Submit URL must not contain credentials' };
  }

  const allowed = options.allowedHosts ?? allowedSubmitHosts();
  if (!allowed.some((pattern) => hostMatches(host, pattern))) {
    return { ok: false, reason: `the host ${host} is not on the allowlist` };
  }
  return { ok: true, url };
}

/**
 * The webhook.site page where an editor watches a form's submissions arrive, built from the form's
 * Submit URL (https://webhook.site/{id} -> https://webhook.site/#!/view/{id}). Null for any other
 * destination, so the preview only offers the link when there is a viewer to open.
 */
export function webhookViewerUrl(submitUrl: unknown): string | null {
  if (typeof submitUrl !== 'string') return null;
  let url: URL;
  try {
    url = new URL(submitUrl.trim());
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (host !== 'webhook.site' && !host.endsWith('.webhook.site')) return null;
  const id = url.pathname.split('/').filter(Boolean)[0];
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  return `https://webhook.site/#!/view/${id.toLowerCase()}`;
}