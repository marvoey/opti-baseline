import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fxManageProblems, readFxManageConfig } from '@/lib/fx/config';
import { FxApiError, createFxApi, normalizeFlag, normalizeRuleset, normalizeVariations } from '@/lib/fx/management';

/** The FX REST client against a fake fetch: where it calls, with what, and what it says when FX refuses. */

const CONFIG = { apiToken: 'secret-token-123', projectId: '4242', environment: 'development' };
const BASE = 'https://api.optimizely.com/flags/v1/projects/4242';

type Call = { method: string; url: string; headers: Record<string, string>; body: unknown };

function fakeFetch(reply: (call: Call) => { status?: number; body?: unknown; text?: string } | Error) {
  const calls: Call[] = [];
  const fetchImpl = (async (url: string, init?: RequestInit) => {
    const call: Call = {
      method: String(init?.method),
      url,
      headers: init?.headers as Record<string, string>,
      body: init?.body === undefined ? undefined : JSON.parse(String(init.body)),
    };
    calls.push(call);
    const answer = reply(call);
    if (answer instanceof Error) throw answer;
    return new Response(answer.text ?? (answer.body === undefined ? '' : JSON.stringify(answer.body)), { status: answer.status ?? 200 });
  }) as unknown as typeof fetch;
  return { calls, api: createFxApi(CONFIG, fetchImpl) };
}

/** The message of the error a call fails with ('no error' when it does not fail). */
const failure = (call: Promise<unknown>): Promise<string> => call.then(() => 'no error', (err: Error) => err.message);

// ---- requests -----------------------------------------------------------------------------------------------

test('reads carry the token as a Bearer header and no body', async () => {
  const { calls, api } = fakeFetch(() => ({ body: { key: 'page_abc', variable_definitions: { 'cms-saas-content-variation': { key: 'cms-saas-content-variation' } } } }));
  const flag = await api.getFlag('page_abc');
  assert.deepEqual(flag, { key: 'page_abc', variableKeys: ['cms-saas-content-variation'] });
  assert.equal(calls[0].method, 'GET');
  assert.equal(calls[0].url, `${BASE}/flags/page_abc`);
  assert.equal(calls[0].headers.Authorization, `Bearer ${CONFIG.apiToken}`);
  assert.equal(calls[0].headers['Content-Type'], undefined);
  assert.equal(calls[0].body, undefined);
});

test('writes: the flag, a variable, a variation (JSON bodies, in the places the REST API cookbook uses)', async () => {
  const { calls, api } = fakeFetch(() => ({ body: {} }));
  await api.createFlag({ key: 'page_abc', name: 'Page: x' });
  await api.addVariable('page_abc', { key: 'v', type: 'string' });
  await api.createVariation('page_abc', { key: 'Winter', variables: { v: { value: 'Winter' } } });
  assert.deepEqual(
    calls.map((c) => [c.method, c.url.replace(BASE, '')]),
    [
      ['POST', '/flags'],
      ['POST', '/flags/page_abc/variable_definitions'],
      ['POST', '/flags/page_abc/variations'],
    ],
  );
  assert.ok(calls.every((c) => c.headers['Content-Type'] === 'application/json'));
  assert.deepEqual(calls[2].body, { key: 'Winter', variables: { v: { value: 'Winter' } } });
});

test('the ruleset calls name the environment: read, patch (a JSON Patch array), enable', async () => {
  const ops = [{ op: 'replace' as const, path: '/rules/cms_page_test/enabled', value: true }];
  const { calls, api } = fakeFetch(() => ({ body: { enabled: false, rules: {} } }));
  await api.getRuleset('page_abc');
  await api.patchRuleset('page_abc', ops);
  await api.enableRuleset('page_abc');
  assert.deepEqual(
    calls.map((c) => [c.method, c.url.replace(BASE, '')]),
    [
      ['GET', '/flags/page_abc/environments/development/ruleset'],
      ['PATCH', '/flags/page_abc/environments/development/ruleset'],
      ['POST', '/flags/page_abc/environments/development/ruleset/enabled'],
    ],
  );
  assert.deepEqual(calls[1].body, ops);
  assert.equal(calls[2].body, undefined);
});

test('another environment is used when configured, and the project id and keys are URL-encoded', async () => {
  const calls: string[] = [];
  const api = createFxApi({ ...CONFIG, environment: 'staging' }, (async (url: string) => {
    calls.push(url);
    return new Response('{}');
  }) as unknown as typeof fetch);
  await api.getRuleset('a/b');
  assert.equal(calls[0], `${BASE}/flags/a%2Fb/environments/staging/ruleset`);
});

test('a flag or ruleset that is not there (404) reads as null, not as an error', async () => {
  const { api } = fakeFetch(() => ({ status: 404, body: { message: 'not found' } }));
  assert.equal(await api.getFlag('page_abc'), null);
  assert.equal(await api.getRuleset('page_abc'), null);
});

// ---- errors -----------------------------------------------------------------------------------------------------

test('FX\'s own message is passed on, with its status', async () => {
  const { api } = fakeFetch(() => ({ status: 400, body: { message: 'Variation key already exists' } }));
  await assert.rejects(
    () => api.createVariation('page_abc', {}),
    (err: unknown) => err instanceof FxApiError && err.status === 400 && /answered 400: Variation key already exists/.test(err.message),
  );
});

test('a rejected token (401) says what to do, and the token is never in an error message', async () => {
  const { api } = fakeFetch(() => ({ status: 401, text: 'Bearer secret-token-123 is not valid' }));
  await assert.rejects(
    () => api.getFlag('page_abc'),
    (err: unknown) => {
      assert.ok(err instanceof FxApiError);
      assert.match(err.message, /rejected the API token \(401\).*OPTIMIZELY_FX_API_TOKEN/);
      assert.equal(err.message.includes(CONFIG.apiToken), false);
      return true;
    },
  );
});

test('no access (403), a non-JSON failure, and an unreachable network all become readable messages', async () => {
  assert.match(
    await failure(fakeFetch(() => ({ status: 403, body: { message: 'Forbidden' } })).api.getFlag('x')),
    /no access to the project or environment \(403\): Forbidden/,
  );
  assert.match(
    await failure(fakeFetch(() => ({ status: 502, text: '<html>Bad gateway</html>' })).api.getFlag('x')),
    /answered 502: <html>Bad gateway/,
  );
  assert.match(
    await failure(fakeFetch(() => new Error('getaddrinfo ENOTFOUND')).api.getFlag('x')),
    /Could not reach Feature Experimentation: getaddrinfo ENOTFOUND/,
  );
});

test('a timeout is reported as one', async () => {
  const timeout = Object.assign(new Error('The operation was aborted'), { name: 'TimeoutError' });
  const message = await failure(fakeFetch(() => timeout).api.getFlag('x'));
  assert.match(message, /did not answer within 15 seconds/);
});

// ---- reading responses ----------------------------------------------------------------------------------------------

test('variations come back as {items} and are listed by key', async () => {
  const { api } = fakeFetch(() => ({ body: { items: [{ key: 'off', name: 'Off' }, { key: 'Winter', name: 'Winter' }], total_pages: 1 } }));
  assert.deepEqual(await api.listVariations('page_abc'), [{ key: 'off', name: 'Off' }, { key: 'Winter', name: 'Winter' }]);
});

test('more than one page of variations is refused rather than half read', () => {
  assert.throws(() => normalizeVariations({ items: [{ key: 'a' }], total_pages: 2 }), /more than one page of variations/);
});

test('the shapes of a flag and a ruleset are read whether FX sends a map keyed by key or an array', () => {
  assert.deepEqual(normalizeFlag({ key: 'f', variable_definitions: [{ key: 'a' }, { key: 'b' }] }).variableKeys, ['a', 'b']);
  assert.deepEqual(normalizeFlag({ key: 'f', variable_definitions: { a: {}, b: {} } }).variableKeys, ['a', 'b']);
  assert.deepEqual(normalizeFlag(null), { key: '', variableKeys: [] });

  const asMap = normalizeRuleset({
    enabled: true,
    rules: { t: { type: 'a/b', enabled: true, variations: { off: { percentage_included: 5000 }, a: { percentage_included: 5000 } } } },
  });
  const asArray = normalizeRuleset({
    enabled: true,
    rules: [{ key: 't', type: 'a/b', enabled: true, variations: [{ key: 'off', percentage_included: 5000 }, { key: 'a', percentage_included: 5000 }] }],
  });
  assert.deepEqual(asMap, asArray);
  assert.deepEqual(asMap, { enabled: true, rules: { t: { key: 't', type: 'a/b', enabled: true, variations: { off: 5000, a: 5000 } } } });
  assert.deepEqual(normalizeRuleset({}), { enabled: false, rules: {} });
  assert.deepEqual(normalizeRuleset(undefined), { enabled: false, rules: {} });
});

// ---- the management settings ----------------------------------------------------------------------------------------------

test('settings: a token and a numeric project id are needed; the environment defaults to development', () => {
  assert.deepEqual(readFxManageConfig({ OPTIMIZELY_FX_API_TOKEN: ' t ', OPTIMIZELY_FX_PROJECT_ID: ' 123 ' }), {
    apiToken: 't',
    projectId: '123',
    environment: 'development',
  });
  assert.equal(readFxManageConfig({ OPTIMIZELY_FX_API_TOKEN: 't', OPTIMIZELY_FX_PROJECT_ID: '1', OPTIMIZELY_FX_MANAGE_ENVIRONMENT: 'production' })?.environment, 'production');
  assert.equal(readFxManageConfig({}), null);
  assert.equal(readFxManageConfig({ OPTIMIZELY_FX_API_TOKEN: 't' }), null);
  assert.equal(readFxManageConfig({ OPTIMIZELY_FX_PROJECT_ID: '1' }), null);
  assert.equal(readFxManageConfig({ OPTIMIZELY_FX_API_TOKEN: 't', OPTIMIZELY_FX_PROJECT_ID: 'my-project' }), null);
  assert.equal(readFxManageConfig({ OPTIMIZELY_FX_API_TOKEN: 't', OPTIMIZELY_FX_PROJECT_ID: '1', OPTIMIZELY_FX_MANAGE_ENVIRONMENT: 'dev env' }), null);
});

test('settings: the problems are named, so the preview can say what to add', () => {
  assert.deepEqual(fxManageProblems({}), ['OPTIMIZELY_FX_API_TOKEN is empty', 'OPTIMIZELY_FX_PROJECT_ID is empty']);
  assert.match(fxManageProblems({ OPTIMIZELY_FX_API_TOKEN: 't', OPTIMIZELY_FX_PROJECT_ID: 'abc' })[0], /must be the number from the FX project URL/);
  assert.match(fxManageProblems({ OPTIMIZELY_FX_API_TOKEN: 't', OPTIMIZELY_FX_PROJECT_ID: '1', OPTIMIZELY_FX_MANAGE_ENVIRONMENT: 'a b' })[0], /MANAGE_ENVIRONMENT/);
  assert.deepEqual(fxManageProblems({ OPTIMIZELY_FX_API_TOKEN: 't', OPTIMIZELY_FX_PROJECT_ID: '1' }), []);
});
