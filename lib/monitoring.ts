import { createSpan, SemanticAttributes } from '@optimizely/cms-sdk/telemetry';
import { describePreviewError } from '@/lib/preview';

/**
 * Monitoring: what to look at when a page is slow or does not load.
 *
 * Two parts, both plain and server-side only:
 *
 * 1. LOG LINES. When a read from Optimizely Graph fails, `reportError` writes one line that says
 *    which page it was:
 *
 *      [content.page] Error: HTTP 500 (path=/about/, locale=es, host=https://acme.example.com)
 *
 *    Next.js logs the thrown error too, but without the page it belongs to, and on Vercel one
 *    failing page among thousands of requests is hard to find. Tokens are redacted and control
 *    characters are removed (a URL can carry a newline, and must not be able to forge a log line).
 *
 * 2. SPANS. `traced` / `withReporting` wrap a read in an OpenTelemetry span named `app.<scope>`,
 *    with the same page details as attributes (the SDK's own attribute names where it has one).
 *    The SDK's spans for the same read (optimizely.content.get_by_path, optimizely.graph.request,
 *    ...) nest under it, so a trace shows which page a slow Graph request was for.
 *
 *    Spans are no-ops until an OpenTelemetry SDK is registered, so this costs nothing and sends
 *    nothing by default. To collect them, register one from `instrumentation.ts` (see
 *    https://nextjs.org/docs/app/guides/open-telemetry and the SDK guide "Monitor the SDK with
 *    OpenTelemetry") and point it at a backend. That is left out of the base on purpose: it adds
 *    packages and needs somewhere to send the data.
 *
 * Content reads that fail are rethrown after being reported: monitoring never changes what a
 * visitor sees.
 */

/** Details of one operation, for a log line and a span: a page path, a locale, a content key. */
export type LogContext = Record<string, string | number | boolean | null | undefined>;

/** Names the SDK already uses for these details; anything else becomes `app.<name>`. */
const ATTRIBUTE_NAMES: Record<string, string> = {
  path: SemanticAttributes.OPTI_CONTENT_PATH,
  locale: SemanticAttributes.OPTI_CONTENT_LOCALE,
  key: SemanticAttributes.OPTI_CONTENT_KEY,
  version: SemanticAttributes.OPTI_CONTENT_VERSION,
};

const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f-\u009f]+/g;

/** Text that is safe in a one-line log: control characters gone, tokens redacted, cut when long. */
function cleanText(text: string): string {
  return describePreviewError(text.replace(CONTROL_CHARACTERS, ' '));
}

function hasValue(value: unknown): value is string | number | boolean {
  return value !== undefined && value !== null && value !== '';
}

/**
 * One log line: `[scope] message (name=value, ...)`. The message is the error as one short, redacted
 * line; details with no value are left out.
 */
export function formatLogLine(scope: string, err: unknown, context: LogContext = {}): string {
  const details = Object.entries(context)
    .filter(([, value]) => hasValue(value))
    .map(([name, value]) => `${name}=${cleanText(String(value))}`);
  const message = cleanText(err instanceof Error ? `${err.name}: ${err.message}` : String(err));
  return `[${scope}] ${message}${details.length ? ` (${details.join(', ')})` : ''}`;
}

/** The details as span attributes: the SDK's names where it has one, values cleaned like a log line. */
export function spanAttributes(context: LogContext): Record<string, string | number | boolean> {
  const attributes: Record<string, string | number | boolean> = {};
  for (const [name, value] of Object.entries(context)) {
    if (!hasValue(value)) continue;
    attributes[ATTRIBUTE_NAMES[name] ?? `app.${name}`] = typeof value === 'string' ? cleanText(value) : value;
  }
  return attributes;
}

/** Log a failure with the details of the page it was for. */
export function reportError(scope: string, err: unknown, context: LogContext = {}): void {
  console.error(formatLogLine(scope, err, context));
}

/** Log something that went wrong but did not stop the page. */
export function reportWarning(scope: string, err: unknown, context: LogContext = {}): void {
  console.warn(formatLogLine(scope, err, context));
}

const warned = new Set<string>();

/** A warning about the setup (not about one request): printed once per server process. */
export function warnOnce(scope: string, message: string): void {
  const line = `[${scope}] ${message}`;
  if (warned.has(line)) return;
  warned.add(line);
  console.warn(line);
}

/**
 * Run `fn` inside a span named `name`. The span records an exception and an error status when `fn`
 * throws; the error is rethrown unchanged. A no-op wrapper while no OpenTelemetry SDK is registered.
 */
export function traced<T>(name: string, context: LogContext, fn: () => Promise<T>): Promise<T> {
  return createSpan(name, () => fn(), { attributes: spanAttributes(context) });
}

/** Next.js uses thrown errors for notFound() and redirect(); those are not failures. */
function isNextControlFlow(err: unknown): boolean {
  const digest = (err as { digest?: unknown } | null)?.digest;
  return typeof digest === 'string' && digest.startsWith('NEXT_');
}

/**
 * `traced` (as `app.<scope>`) plus a log line with the details when `fn` fails. The error is
 * rethrown for the caller (and Next's error page) to handle, exactly as before.
 */
export async function withReporting<T>(scope: string, context: LogContext, fn: () => Promise<T>): Promise<T> {
  try {
    return await traced(`app.${scope}`, context, fn);
  } catch (err) {
    if (!isNextControlFlow(err)) reportError(scope, err, context);
    throw err;
  }
}
