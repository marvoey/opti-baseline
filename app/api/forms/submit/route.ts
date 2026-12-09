import { NextRequest, NextResponse } from 'next/server';
import { resolveSubmitTarget } from '@/lib/formSubmit';

/**
 * Forwards a form submission to the Submit URL the editor set on the form in the CMS.
 *
 * Why a route: the browser would otherwise POST straight to a third-party webhook, which is blocked
 * unless that webhook sends CORS headers. The form posts here (same origin) as
 * `{ targetUrl, payload, formKey }` (see createJsonSubmitHandler in the forms shell), and this route
 * forwards `payload` server-side.
 *
 * The SDK does not store submissions, so whatever the Submit URL points at is where the data lives.
 * With no Submit URL (and no FORMS_DEFAULT_SUBMIT_URL) the submission is accepted and logged only.
 */
export const dynamic = 'force-dynamic';

const MAX_BODY_CHARS = 100_000;
const FORWARD_TIMEOUT_MS = 10_000;

export async function POST(request: NextRequest) {
  const text = await request.text();
  if (text.length > MAX_BODY_CHARS) {
    return NextResponse.json({ error: 'The submission is too large.' }, { status: 413 });
  }

  let body: { targetUrl?: unknown; payload?: unknown; formKey?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: 'The submission is not valid JSON.' }, { status: 400 });
  }

  const payload =
    body.payload && typeof body.payload === 'object' && !Array.isArray(body.payload) ? body.payload : {};
  const formKey = typeof body.formKey === 'string' ? body.formKey : undefined;

  const target = resolveSubmitTarget(body.targetUrl || process.env.FORMS_DEFAULT_SUBMIT_URL);

  if (!target.ok) {
    if (target.reason === 'missing') {
      console.info('[forms] submission received but the form has no Submit URL; nothing forwarded', {
        formKey,
        fields: Object.keys(payload),
      });
      return NextResponse.json({ ok: true, forwarded: false });
    }
    console.warn(`[forms] refused to forward a submission: ${target.reason}`, { formKey });
    return NextResponse.json({ error: 'That Submit URL is not allowed.' }, { status: 400 });
  }

  try {
    const response = await fetch(target.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'error',
      signal: AbortSignal.timeout(FORWARD_TIMEOUT_MS),
    });
    if (!response.ok) {
      console.warn(`[forms] the Submit URL answered ${response.status}`, { formKey, host: target.url.host });
      return NextResponse.json({ error: 'The form destination rejected the submission.' }, { status: 502 });
    }
    return NextResponse.json({ ok: true, forwarded: true });
  } catch (error) {
    console.warn('[forms] could not reach the Submit URL', { formKey, host: target.url.host, error: String(error) });
    return NextResponse.json({ error: 'The form destination could not be reached.' }, { status: 502 });
  }
}
