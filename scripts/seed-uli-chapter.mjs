/**
 * seed:uli-chapter: build the ULI Atlanta chapter site for the multisite demo.
 *
 * A chapter is a SECOND CMS application served by this same front end: it has its own start page
 * and page tree, but shares the content model, the shared items (events, people, organizations)
 * and the media library with ULI Global. The front end finds the site from the request host
 * (lib/siteHost.ts): the chapter is https://atlanta.uli.optimoey.com once deployed, and
 * http://atlanta.localhost:3037 on a laptop running yarn dev (registered as its CMS preview host).
 *
 * Creates, in this order (each step is idempotent: fixed keys, existing items are left alone):
 *   1. folder "ULI Atlanta (demo)" + two chapter events (shared UliEvent items)
 *   2. the chapter start page (draft)
 *   3. the CMS application "uliatlanta" (primary host atlanta.<main host>, preview host atlanta.localhost:<port>, never the default)
 *   4. the start page published (only now: Graph files a page under the host of the application
 *      that owns it AT PUBLISH TIME)
 *   5. Events (local events + two events shared with ULI Global), Past Programs, and four retired
 *      pages under it (the material for the bulk archive + redirect demo, scripts/demo-bulk.mjs)
 *
 * Usage
 *   node --env-file=.env scripts/seed-uli-chapter.mjs --dry
 *   node --env-file=.env scripts/seed-uli-chapter.mjs [--update] [--only <page name>] [--host <authority>]
 */
import { assertSiteContext, c, createCms, fatal, finish, graphQuery, normKey, parseArgs, siteBanner, sleep } from './lib/cms-api.mjs';
import { CHAPTER, K, LEGACY, experience, item, link, makeHelpers, ref, wrap } from './lib/uli-demo.mjs';

const args = parseArgs();
const DRY = Boolean(args.dry);
const UPDATE = Boolean(args.update);
const ONLY = typeof args.only === 'string' ? args.only.toLowerCase() : null;
const HOST = typeof args.host === 'string' ? args.host.toLowerCase() : CHAPTER.host;

const ABOUT_KEY = '0c05296bca21446fbc83354dc28c8e99'; // ULI Global: About
const EVENTS_KEY = 'ce9ee6bc82074907b4905adb12ed425d'; // ULI Global: Events
const SHARED_EVENT_TITLES = ['ULI Americas Annual Conference (Demo)', 'ULI Chicago: Mixed-Use Development Reception (Demo)'];
const DEFAULT_PREVIEW_FORMATS = { any: '{host}/preview?key={key}&ver={version}&loc={locale}&ctx={context}' };

const EVENT = (slug, o) => ({
  key: K(`event/${slug}`),
  displayName: `[DEMO] ${o.title}`,
  properties: {
    Title: o.title,
    StartDateTime: o.start,
    EndDateTime: o.end,
    TimeZone: 'America/New_York',
    VenueName: o.venue,
    AddressLines: ['Atlanta, GA 30309', 'UNITED STATES'],
    Region: 'Americas',
    ...(o.tag ? { ExclusiveTag: o.tag } : {}),
    IsFeatured: Boolean(o.featured),
    Link: link('https://atlanta.uli.org/events/', o.title),
  },
});
const LOCAL_EVENTS = [
  EVENT('etre-briefing', {
    title: 'ULI Atlanta: Emerging Trends in Real Estate 2027 Briefing (Demo)',
    start: '2027-01-21T23:00:00+00:00',
    end: '2027-01-22T01:00:00+00:00',
    venue: 'Midtown Atlanta Conference Center (Demo)',
    featured: true,
  }),
  EVENT('ylg-social', {
    title: 'ULI Atlanta: Young Leaders Group Social (Demo)',
    start: '2027-02-03T23:00:00+00:00',
    end: '2027-02-04T01:00:00+00:00',
    venue: 'Downtown Atlanta (Demo)',
    tag: 'Young Leaders Exclusive',
  }),
];

const withoutUndefined = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
const val = (props, name) => props?.[name]?.value;

async function main() {
  const ctx = assertSiteContext({ write: !DRY });
  const cms = createCms();
  const h = makeHelpers(cms);
  console.log(c.bold(`\nseed:uli-chapter: ${DRY ? 'DRY RUN, no writes' : 'LIVE'}${UPDATE ? ' · --update' : ''}`));
  console.log(siteBanner(ctx) + '\n');

  const assetsRoot = normKey(process.env.ASSET_BASE_FOLDER_ID ?? '');
  if (!assetsRoot) throw new Error('ASSET_BASE_FOLDER_ID is not set in .env');
  const homeKey = normKey(process.env.HOME_PAGE_CONTENT_ID ?? '');
  const contentRoot = normKey((await cms.get(`/v1/content/${homeKey}`)).data.container);

  // \u2500\u2500 Source material from the live ULI Global site \u2500\u2500
  const [about, eventsPage, uliApp] = await Promise.all([
    h.current(ABOUT_KEY),
    h.current(EVENTS_KEY),
    cms.get('/v1/applications/urbanlandinstitute', { allow: [404] }).then((r) => r.data),
  ]);
  const aboutNodes = about?.composition?.nodes ?? [];
  const intro = aboutNodes.find((n) => n.component?.contentType === 'UliIntroBlock')?.component?.properties;
  const explorer = (eventsPage?.composition?.nodes ?? []).find((n) => n.component?.contentType === 'UliEventsExplorerBlock')?.component?.properties;
  const globalRefs = (val(explorer, 'Events') ?? []).map((r) => normKey(String(r.reference ?? '').replace('cms://content/', '')));
  const sharedKeys = [];
  for (const k of globalRefs) {
    const it = await h.current(k);
    if (SHARED_EVENT_TITLES.includes(val(it?.properties, 'Title'))) sharedKeys.push(k);
  }
  if (sharedKeys.length !== SHARED_EVENT_TITLES.length) throw new Error(`expected ${SHARED_EVENT_TITLES.length} shared ULI Global events, found ${sharedKeys.length}`);
  console.log(`  source: content root ${contentRoot} · ${sharedKeys.length} shared events · about images ${val(intro, 'PrimaryImageMedia') ? 'found' : 'missing'}`);

  // \u2500\u2500 Hostname must not belong to another application \u2500\u2500
  const apps = await cms.listAll('/v1/applications');
  const existingApp = apps.find((a) => a.key === CHAPTER.appKey);
  const owner = apps.find((a) => a.key !== CHAPTER.appKey && (a.hosts ?? []).some((x) => String(x.authority).toLowerCase() === HOST));
  if (owner) throw new Error(`host ${HOST} already belongs to the application "${owner.key}"`);

  // \u2500\u2500 1. Shared events for the chapter \u2500\u2500
  console.log(c.bold('\n1/5 chapter events (shared items)'));
  const madeFolder = await h.ensureFolder(CHAPTER.eventsFolderKey, 'ULI Atlanta (demo)', assetsRoot, { dry: DRY });
  console.log(`  folder "ULI Atlanta (demo)" ${madeFolder ? (DRY ? 'would be created' : 'created') : 'exists'}`);
  for (const ev of LOCAL_EVENTS) {
    const s = await h.state(ev.key);
    if (s.published) { console.log(`  = ${ev.displayName}  ${c.dim('exists')}`); continue; }
    if (DRY) { console.log(`  + ${ev.displayName}  ${c.dim('would create + publish')}`); continue; }
    const v = await h.createAndPublish(ev.key, { contentType: 'UliEvent', container: CHAPTER.eventsFolderKey, initialVersion: { displayName: ev.displayName, locale: 'en', properties: wrap(ev.properties) } });
    console.log(`  + ${ev.displayName}  ${c.green(`published v${v}`)}`);
  }

  // \u2500\u2500 Pages \u2500\u2500
  const banner = (name, heading, cta) => ({ displayName: name, contentType: 'UliBannerBlock', properties: { Variant: 'titleBand', Heading: heading, Cta: cta } });
  const mission = (statement) => ({ displayName: 'Statement', contentType: 'UliMissionBlock', properties: { Statement: statement } });
  const pages = [
    {
      key: CHAPTER.startKey, parent: contentRoot, name: CHAPTER.name, route: 'uliatlanta', start: true,
      props: { MetaTitle: 'ULI Atlanta', MetaDescription: 'ULI Atlanta brings together the people who shape the built environment in the Atlanta region.' },
      nodes: [
        banner('Chapter Title Band', 'ULI Atlanta', link('https://atlanta.uli.org/', 'Visit atlanta.uli.org', '_blank')),
        {
          displayName: 'About ULI Atlanta',
          contentType: 'UliIntroBlock',
          properties: withoutUndefined({
            Title: 'ULI Atlanta',
            Body: { html: '<p>ULI Atlanta brings together the people who shape the built environment in the Atlanta region: developers, investors, architects, planners and public officials. Local programs and events are published here by the chapter\u2019s own volunteer editors.</p><p>This site runs in the same CMS as ULI Global. Events that ULI Global shares with every chapter appear here automatically, next to the chapter\u2019s own events.</p><p><em>Demo content written for the Optimizely demonstration.</em></p>' },
            Links: [item({ Link: link('/events', 'See upcoming events') }), item({ Link: link('/past-programs', 'Past programs') })],
            PrimaryImageMedia: val(intro, 'PrimaryImageMedia'),
            PrimaryImageAlt: '',
            SecondaryImageMedia: val(intro, 'SecondaryImageMedia'),
            SecondaryImageAlt: '',
          }),
        },
        { displayName: 'Join ULI Today Button', contentType: 'UliJoinCtaBlock', properties: { Variant: 'button', Cta: link('https://uli.org/join-uli/', 'Join ULI Today') } },
      ],
    },
    {
      key: CHAPTER.eventsPageKey, parent: CHAPTER.startKey, name: 'Events', route: 'events',
      props: { MetaTitle: 'ULI Atlanta Events | Urban Land Institute', MetaDescription: 'Upcoming ULI Atlanta events, together with the events ULI Global shares with every chapter.' },
      nodes: [
        banner('ULI Atlanta Events Title Band', 'ULI Atlanta Events', link('https://atlanta.uli.org/events/', 'View all chapter events', '_blank')),
        {
          displayName: 'Events Explorer',
          contentType: 'UliEventsExplorerBlock',
          properties: withoutUndefined({
            Events: [...LOCAL_EVENTS.map((e) => ref(e.key)), ...sharedKeys.map((k) => ref(k))],
            PageSize: 10,
            ProgramOptions: val(explorer, 'ProgramOptions'),
            TopicOptions: val(explorer, 'TopicOptions'),
            TypeOptions: val(explorer, 'TypeOptions'),
            ExclusiveEventOptions: val(explorer, 'ExclusiveEventOptions'),
          }),
        },
      ],
    },
    {
      key: CHAPTER.pastKey, parent: CHAPTER.startKey, name: 'Past Programs', route: 'past-programs',
      props: { MetaTitle: 'Past Programs | ULI Atlanta', MetaDescription: 'Programs from earlier years. Newer events are on the ULI Atlanta events calendar.' },
      nodes: [
        banner('Past Programs Title Band', 'Past Programs', link('/events', 'See upcoming events')),
        mission('Programs from earlier years. Newer events are on our events calendar.'),
        // Lists the published pages under Past Programs; archived ones drop off by themselves.
        {
          displayName: 'Program Recaps List',
          contentType: 'UliChildPageListBlock',
          properties: { Heading: 'Program recaps', EmptyText: 'There are no program recaps to show right now. See the events calendar for what is coming up.' },
        },
      ],
    },
    ...LEGACY.map((l) => ({
      key: l.key, parent: CHAPTER.pastKey, name: l.title, route: l.slug,
      props: { MetaTitle: `${l.title} | ULI Atlanta`, MetaDescription: l.blurb },
      nodes: [banner(`${l.title} Title Band`, l.title, link('/events', 'See upcoming events')), mission(l.blurb)],
    })),
  ];
  const body = (p) => ({ displayName: p.name, locale: 'en', routeSegment: p.route, properties: wrap(p.props), composition: experience(p.nodes) });
  const spec = (p) => ({ contentType: 'BlankExperience', container: normKey(p.parent), initialVersion: body(p) });

  // \u2500\u2500 2. Start page (draft) \u2500\u2500
  console.log(c.bold('\n2/5 chapter start page (draft)'));
  const start = pages[0];
  const ss = await h.state(start.key);
  if (ss.exists) console.log(`  = ${start.name}  ${c.dim(ss.published ? 'exists (published)' : 'exists (draft)')}`);
  else if (DRY) console.log(`  + ${start.name}  ${c.dim(`would create under ${contentRoot}`)}`);
  else { await cms.post('/v1/content', { key: start.key, ...spec(start) }); console.log(`  + ${start.name}  ${c.green('created (draft)')}`); }

  // \u2500\u2500 3. Application \u2500\u2500
  console.log(c.bold('\n3/5 CMS application + hostname'));
  if (existingApp) {
    const primary = (existingApp.hosts ?? []).find((x) => x.type === 'primary');
    console.log(`  = application ${CHAPTER.appKey}  ${c.dim(`exists, primary host ${primary?.authority}`)}`);
    if (primary && String(primary.authority).toLowerCase() !== HOST) throw new Error(`the application exists with another primary host (${primary.authority}); fix it in the CMS`);
  } else if (DRY) {
    console.log(`  + application ${CHAPTER.appKey}  ${c.dim(`would be created: https://${HOST} (primary) + http://${CHAPTER.localHost} (preview), entry point ${start.key}, not the default`)}`);
  } else {
    await cms.post('/v1/applications', {
      key: CHAPTER.appKey,
      displayName: CHAPTER.name,
      type: 'website',
      entryPoint: `cms://content/${start.key}`,
      isDefault: false, // never take over the instance default
      useApplicationSpecificAssets: false,
      hosts: [
        { authority: HOST, type: 'primary', locale: 'en', preferredUrlScheme: 'https' },
        { authority: CHAPTER.localHost, type: 'preview', preferredUrlScheme: 'http' },
      ],
      usePreviewTokens: true,
      previewUrlFormats: uliApp?.previewUrlFormats ?? DEFAULT_PREVIEW_FORMATS,
    });
    let check = null;
    for (let i = 0; i < 10 && !check; i++) {
      if (i) await sleep(800 * i);
      const r = await cms.get(`/v1/applications/${CHAPTER.appKey}`, { allow: [404] });
      if (r.status !== 404) check = r.data;
    }
    if (!check) throw new Error('the application was created but is not readable yet; wait a moment and re-run');
    if (check.isDefault) console.log(`  ${c.yellow('! the application is marked as the instance default; change that in the CMS')}`);
    console.log(`  + application ${CHAPTER.appKey}  ${c.green(`created: https://${HOST}`)}`);
  }

  // \u2500\u2500 4 + 5. Publish the start page, then the rest ──
  console.log(c.bold('\n4/5 start page published, 5/5 pages'));
  let failures = 0;
  for (const p of pages) {
    if (ONLY && !p.name.toLowerCase().includes(ONLY)) continue;
    try {
      const s = await h.state(p.key);
      if (s.published && !UPDATE) { console.log(`  = ${p.name}  ${c.dim('exists (published)')}`); continue; }
      if (DRY) { console.log(`  + ${p.name}  ${c.dim(s.published ? 'would write a new version + publish' : 'would create + publish')}`); continue; }
      let v;
      if (s.published) v = await h.publishNewVersion(p.key, body(p));
      else v = await h.createAndPublish(p.key, spec(p));
      console.log(`  + ${p.name}  ${c.green(`published v${v}`)}  ${p.start ? '/' : `/${p.parent === CHAPTER.startKey ? '' : 'past-programs/'}${p.route}`}`);
    } catch (err) {
      failures++;
      console.log(`  \u2717 ${p.name}  ${c.red(err.message)} ${err.body ? JSON.stringify(err.body).slice(0, 300) : ''}`);
    }
  }

  // \u2500\u2500 Graph: are the pages filed under the chapter host? \u2500\u2500
  if (!DRY) {
    const base = `https://${HOST}`;
    const q = `query($b:String){ _Page(where:{_metadata:{url:{base:{eq:$b}}}}, limit:100){ total items{ _metadata{ displayName url{ default } } } } }`;
    let got = [];
    for (let i = 0; i < 40; i++) {
      got = (await graphQuery(q, { b: base }))?._Page?.items ?? [];
      if (got.length >= pages.length) break;
      await sleep(2000);
    }
    console.log(c.bold(`\nGraph: ${got.length} of ${pages.length} pages under ${base}`));
    for (const g of got) console.log(`  ${g._metadata.url?.default}  ${c.dim(g._metadata.displayName)}`);
    if (got.length < pages.length) { failures++; console.log(c.yellow('  some pages are not indexed yet: Graph can lag by a minute; re-run to check')); }
  }

  console.log(`\n  Open https://${HOST}/ (deployed) or http://${CHAPTER.localHost}/ (local, needs yarn dev)  ${c.dim('(Chrome and Edge resolve *.localhost on their own; WSL cannot, so scripts use a Host header)')}`);
  finish('seed:uli-chapter', { failures });
}

main().catch((err) => fatal('seed:uli-chapter', err));
