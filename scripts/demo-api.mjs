/**
 * demo:api — live API proofs for the ULI demo (Topic 4). Prints the GraphQL query
 * and the raw JSON so the audience sees exactly what the front end receives.
 *
 *   yarn demo:api linked [key]        One report with its authors, council, sponsors and access
 *                                     level in a single Graph response (ULI's linked-item request).
 *   yarn demo:api cycle [key]         Unpublish, then publish again, through the CMS REST API, and
 *                                     show what Graph returns after each step and how long it took.
 *   yarn demo:api watch [key]         Poll Graph every 2 s and print each change. Run it beside the
 *                                     CMS and publish / expire the item in the editor.
 *   yarn demo:api write "<title>"     Create a DRAFT report through the REST API (write API). It is
 *                                     not public until an editor publishes it. --publish to publish.
 *   yarn demo:api playground          Print the GraphiQL playground link for the public single key in
 *                                     .env (published content only, like the website), for pasting the
 *                                     runbook's Topic 4 queries. The key stays out of the runbook HTML.
 *
 * Default item: the public Europe report (safe to cycle). The members-only US report is
 * e2965d897b05a487eb29dc9169b0145f. Unpublishing is done the way the CMS supports it: a new
 * version with a past expiry date is published (a published version itself cannot be changed).
 */
import { createCms, graphQuery, parseArgs, sleep } from './lib/cms-api.mjs';

const args = parseArgs();
const [cmd = 'linked', arg] = args._ ?? process.argv.slice(2).filter((a) => !a.startsWith('--'));
const US = 'e2965d897b05a487eb29dc9169b0145f';
const EUROPE = 'e882c7da543cedd70667779dfc5a3714';
const RESEARCH = 'b72e83cceaa40e8fcfefd679c0c94f91';
const JORDAN = '50fb17982b44ae4a9c49de857e089deb';

const bold = (s) => `\x1b[1m${s}\x1b[0m`;
const dim = (s) => `\x1b[2m${s}\x1b[0m`;
const green = (s) => `\x1b[32m${s}\x1b[0m`;
const now = () => new Date().toLocaleTimeString('en-US', { hour12: false });

const LINKED = /* GraphQL */ `query LinkedReport($key: String) {
  UliResearchReport(where: { _metadata: { key: { eq: $key } } }) {
    items {
      Title
      AccessLevel
      ReportType
      PublishedOn
      Authors { ... on UliPerson { FullName JobTitle Company } }
      Council { ... on UliOrganization { Name OrganizationType Region } }
      Sponsors { ... on UliOrganization { Name OrganizationType } }
      _itemMetadata { categories }
      _metadata { key status published url { default } }
    }
  }
}`;

const STATUS = /* GraphQL */ `query ReportStatus($key: String) {
  UliResearchReport(where: { _metadata: { key: { eq: $key } } }) {
    total
    items { Title AccessLevel _metadata { status published url { default } } }
  }
}`;

const status = async (key) => (await graphQuery(STATUS, { key }))?.UliResearchReport;
const show = (label, data) => console.log(`\n${bold(label)} ${dim(now())}\n${JSON.stringify(data, null, 2)}`);

async function linked(key = US) {
  console.log(bold('\nGraphQL query') + dim(' (public key: published content only)'));
  console.log(LINKED);
  show('Response', await graphQuery(LINKED, { key }));
}

async function waitFor(key, wantPresent) {
  const t0 = Date.now();
  for (let i = 0; i < 90; i++) {
    const s = await status(key).catch(() => null);
    if (s && (s.total > 0) === wantPresent) return { s, secs: (Date.now() - t0) / 1000 };
    await sleep(1000);
  }
  throw new Error(`Graph did not reflect the change within 90 s`);
}

async function cycle(key = EUROPE) {
  const cms = createCms();
  const versions = async () => (await cms.get(`/v1/content/${key}/versions`, { query: { pageSize: 50 } })).data?.items ?? [];
  const latestPublished = async () => (await versions()).find((v) => v.status === 'published');
  const newestKey = async () => [...(await versions())].sort((a, b) => Number(b.version) - Number(a.version))[0]?.version;
  const readable = async (v) => {
    for (let i = 0; i < 15; i++) {
      if ((await cms.get(`/v1/content/${key}/versions/${v}`, { allow: [404] })).status === 200) return;
      await sleep(700);
    }
    throw new Error(`version ${v} never became readable`);
  };
  const publishNew = async (base, expired) => {
    await cms.post(`/v1/content/${key}/versions`, {
      locale: base.locale ?? 'en',
      displayName: base.displayName,
      routeSegment: base.routeSegment, // keep the URL (omitted, the CMS derives a new one from the name)
      properties: base.properties,
      ...(expired ? { expired } : {}),
    });
    const v = await newestKey();
    await readable(v);
    await cms.post(`/v1/content/${key}/versions/${v}:publish`, {});
    return v;
  };

  const pub = await latestPublished();
  if (!pub) throw new Error('item has no published version');
  const base = (await cms.get(`/v1/content/${key}/versions/${pub.version}`)).data;

  show('1. Graph now', await status(key));

  console.log(`\n${bold('2. Unpublish')} ${dim('REST: publish a new version with a past expiry date')}`);
  const v1 = await publishNew(base, new Date(Date.now() - 1000).toISOString());
  const gone = await waitFor(key, false);
  show(`   Graph after unpublish (v${v1}, reflected in ${gone.secs.toFixed(1)} s)`, gone.s);

  console.log(`\n${bold('3. Publish again')} ${dim('REST: publish a new version with no expiry')}`);
  const v2 = await publishNew(base, null);
  const back = await waitFor(key, true);
  show(`   Graph after publish (v${v2}, reflected in ${back.secs.toFixed(1)} s)`, back.s);
  console.log(green('\nDone. The item is published again.'));
}

async function watch(key = EUROPE) {
  console.log(bold(`\nWatching ${key} in Graph every 2 s`) + dim(' (Ctrl+C to stop)'));
  let last = null;
  for (;;) {
    const s = await status(key).catch((e) => ({ error: e.message }));
    const sig = JSON.stringify(s);
    if (sig !== last) {
      show(s?.total ? 'Live on the API' : 'Not in the public API', s);
      last = sig;
    }
    await sleep(2000);
  }
}

async function write(title = '[API] Draft created through the REST API') {
  const cms = createCms();
  const key = (Date.now().toString(16) + 'a1' + '0'.repeat(32)).slice(0, 32);
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 60) || 'api-draft';
  const body = {
    key,
    contentType: 'UliResearchReport',
    container: RESEARCH,
    initialVersion: {
      displayName: title,
      locale: 'en',
      routeSegment: `${slug}-${key.slice(-4)}`,
      properties: {
        Title: { value: title },
        Summary: { value: 'Created by an external system through the CMS REST API, for example a migration script or the research team\u2019s tools.' },
        ReportType: { value: 'Article' },
        PublishedOn: { value: new Date().toISOString() },
        AccessLevel: { value: 'Public' },
        Authors: { value: [{ reference: `cms://content/${JORDAN}` }] },
      },
    },
  };
  console.log(bold('\nPOST /v1/content') + dim(' (OAuth client credentials)'));
  console.log(JSON.stringify(body, null, 2));
  await cms.post('/v1/content', body);
  const versions = (await cms.get(`/v1/content/${key}/versions`)).data?.items ?? [];
  show('Created', versions.map((v) => ({ key, version: v.version, status: v.status, locale: v.locale })));
  if (args.publish) {
    const v = versions[0]?.version;
    for (let i = 0; i < 15 && (await cms.get(`/v1/content/${key}/versions/${v}`, { allow: [404] })).status !== 200; i++) await sleep(700);
    await cms.post(`/v1/content/${key}/versions/${v}:publish`, {});
    const live = await waitFor(key, true);
    show(`Published, in Graph after ${live.secs.toFixed(1)} s`, live.s);
  } else {
    console.log(green('\nThe draft is in the CMS under Research, waiting for an editor. It is not on the site or the public API until published.'));
  }
  console.log(dim(`\nRemove it later: CMS > Research > "${title}" > Move to Trash (key ${key}).`));
}

async function playground() {
  const key = process.env.OPTIMIZELY_GRAPH_SINGLE_KEY?.trim();
  if (!key) throw new Error('OPTIMIZELY_GRAPH_SINGLE_KEY is not set in .env');
  const gateway = process.env.OPTIMIZELY_GRAPH_GATEWAY || 'https://cg.optimizely.com/content/v2';
  const url = `${new URL(gateway).origin}/app/graphiql?auth=${encodeURIComponent(key)}`;
  console.log(bold('\nGraphQL playground (GraphiQL)') + dim(' public single key: published content only, like the website'));
  console.log(url);
  console.log(dim('Open it in Chrome or Edge and paste the queries from the runbook (Topic 4). Don\'t share it in chat or on slides.'));
}

const commands = { linked, cycle, watch, write, playground };
if (!commands[cmd]) {
  console.log('Usage: yarn demo:api linked|cycle|watch|write|playground [arg]');
  process.exit(1);
}
commands[cmd](arg).catch((err) => {
  console.error(`\x1b[31m${err.message}\x1b[0m`);
  process.exit(1);
});
