import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatLogLine, spanAttributes, warnOnce, withReporting } from '@/lib/monitoring';

// ── log lines ────────────────────────────────────────────────────────────────

test('a log line names the scope, the error and the page it was for', () => {
  assert.equal(
    formatLogLine('content.page', new Error('HTTP 500'), { path: '/about/', locale: 'es', host: 'https://acme.example.com' }),
    '[content.page] Error: HTTP 500 (path=/about/, locale=es, host=https://acme.example.com)',
  );
});

test('details with no value are left out; no details means no brackets', () => {
  assert.equal(
    formatLogLine('x', new Error('boom'), { path: undefined, key: null, locale: '', version: 0, flag: false }),
    '[x] Error: boom (version=0, flag=false)',
  );
  assert.equal(formatLogLine('x', new Error('boom')), '[x] Error: boom');
});

test('an error that is not an Error is still one line', () => {
  assert.equal(formatLogLine('x', 'plain text', { path: '/' }), '[x] plain text (path=/)');
});

test('a URL cannot forge a log line: newlines and control characters are removed', () => {
  const line = formatLogLine('content.page', new Error('HTTP 500'), {
    path: '/a/\n[content.page] Error: fake (path=/ok/)\r\u001b[31m',
  });
  assert.ok(!/[\r\n\u001b]/.test(line), JSON.stringify(line));
  assert.equal(line.split('\n').length, 1);
});

test('tokens are redacted in the error and in the details', () => {
  const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2lnbmF0dXJl';
  const line = formatLogLine('preview', new Error(`request failed: Bearer ${jwt}`), {
    path: `/x/?preview_token=${jwt}`,
  });
  assert.ok(!line.includes(jwt), line);
  assert.match(line, /\[redacted/);
});

test('a very long detail is cut', () => {
  const line = formatLogLine('x', new Error('e'), { path: `/${'a'.repeat(2000)}/` });
  assert.ok(line.length < 500, `${line.length} characters`);
});

// ── span attributes ──────────────────────────────────────────────────────────

test('span attributes: the SDK names where it has one, app.<name> for the rest', () => {
  assert.deepEqual(
    spanAttributes({ path: '/about/', locale: 'es', key: 'k1', version: '12', host: 'https://acme.example.com' }),
    {
      'optimizely.content.path': '/about/',
      'optimizely.content.locale': 'es',
      'optimizely.content.key': 'k1',
      'optimizely.content.version': '12',
      'app.host': 'https://acme.example.com',
    },
  );
});

test('span attributes: empty details are left out, numbers and booleans are kept', () => {
  assert.deepEqual(spanAttributes({ path: undefined, locale: '', total: 3, ok: true }), { 'app.total': 3, 'app.ok': true });
});

// ── withReporting ────────────────────────────────────────────────────────────

test('withReporting: a successful read returns its value and logs nothing', async (t) => {
  const error = t.mock.method(console, 'error', () => {});
  assert.equal(await withReporting('content.page', { path: '/' }, async () => 42), 42);
  assert.equal(error.mock.callCount(), 0);
});

test('withReporting: a failed read is logged once, with its details, and rethrown unchanged', async (t) => {
  const error = t.mock.method(console, 'error', () => {});
  const failure = new Error('HTTP 500');
  await assert.rejects(
    withReporting('content.page', { path: '/about/', locale: 'es' }, async () => {
      throw failure;
    }),
    (err) => err === failure,
  );
  assert.equal(error.mock.callCount(), 1);
  assert.equal(error.mock.calls[0].arguments[0], '[content.page] Error: HTTP 500 (path=/about/, locale=es)');
});

test("withReporting: Next's notFound() and redirect() are not failures", async (t) => {
  const error = t.mock.method(console, 'error', () => {});
  const control = Object.assign(new Error('NEXT_NOT_FOUND'), { digest: 'NEXT_HTTP_ERROR_FALLBACK;404' });
  await assert.rejects(
    withReporting('content.page', { path: '/' }, async () => {
      throw control;
    }),
    (err) => err === control,
  );
  assert.equal(error.mock.callCount(), 0);
});

// ── warnOnce ─────────────────────────────────────────────────────────────────

test('warnOnce prints a setup warning once per process', (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  warnOnce('preview', 'OPTIMIZELY_CMS_URL is not set (test-once)');
  warnOnce('preview', 'OPTIMIZELY_CMS_URL is not set (test-once)');
  warnOnce('preview', 'a different message (test-once)');
  assert.equal(warn.mock.callCount(), 2);
  assert.equal(warn.mock.calls[0].arguments[0], '[preview] OPTIMIZELY_CMS_URL is not set (test-once)');
});
