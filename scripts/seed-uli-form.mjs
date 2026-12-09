/**
 * seed:uli-form: build a demo form for the "Form building" topic of the ULI demo.
 *
 * Creates, in this order (idempotent: fixed keys, existing items are left alone):
 *   1. folder "ULI Forms (demo)" under the ULI assets root
 *   2. the shared form: a Form Container (a shared section) with one step, name + email + topic +
 *      frequency fields and a Subscribe button. Published, because nothing renders from a draft
 *      container. Nothing references it until the page below is published.
 *   3. the page "Research alerts" (a Blank Experience under the ULI Global home page) with a title
 *      band and the form as a section. Left as a DRAFT unless --publish-page is given: the front end
 *      must be deployed with the forms components (app/_components/forms) before the page is public.
 *
 * Submissions are not stored by the CMS or the SDK: they go to the container's Submit URL
 * (--submit-url, or FORMS_DEFAULT_SUBMIT_URL in .env). The front end forwards them through
 * /api/forms/submit, which only accepts allowlisted hosts (FORMS_SUBMIT_ALLOWED_HOSTS).
 *
 * Usage
 *   node --env-file=.env scripts/seed-uli-form.mjs --submit-url https://webhook.site/<id> --dry
 *   node --env-file=.env scripts/seed-uli-form.mjs --submit-url https://webhook.site/<id> [--update] [--publish-page]
 */
import { randomUUID } from 'node:crypto';
import { assertSiteContext, c, createCms, deterministicKey, fatal, finish, normKey, parseArgs, siteBanner } from './lib/cms-api.mjs';
import { link, makeHelpers, wrap } from './lib/uli-demo.mjs';

const args = parseArgs();
const DRY = Boolean(args.dry);
const UPDATE = Boolean(args.update);
const PUBLISH_PAGE = Boolean(args['publish-page'] ?? args.publishPage);

const K = (name) => deterministicKey('uli-forms', name);
const FOLDER_KEY = K('folder/forms');
const FORM_KEY = K('form/research-alerts');
const PAGE_KEY = K('page/research-alerts');

// ── composition builders ──
const node = (nodeType, displayName, extra = {}) => ({ id: randomUUID(), displayName, nodeType, ...extra });
const column = (displayName, ...children) => node('column', displayName, { nodes: children });
const row = (displayName, ...columns) => node('row', displayName, { nodes: columns });
const element = (displayName, contentType, properties) =>
  node('component', displayName, { component: { contentType, properties: wrap(properties) } });
const step = (displayName, ...rows) => node('step', displayName, { nodes: rows });

// The CMS validates the Validators property: each entry needs a type it knows and an errorMessage.
const required = (message) => ({ type: 'requirevalidator', errorMessage: message });
const email = (message) => ({ type: 'emailvalidator', errorMessage: message });

function formBody(submitUrl) {
  const topics = [
    { label: 'Emerging Trends in Real Estate', value: 'emerging-trends' },
    { label: 'Capital Markets', value: 'capital-markets' },
    { label: 'Affordable Housing', value: 'affordable-housing' },
    { label: 'Climate and Resilience', value: 'climate-resilience' },
  ];
  const frequency = [
    { label: 'As soon as new research is published', value: 'immediate', selected: true },
    { label: 'A monthly digest', value: 'monthly' },
  ];
  return {
    displayName: '[DEMO] Research alerts form',
    locale: 'en',
    properties: wrap({
      Title: 'Get ULI research alerts',
      Description: 'Tell us what you follow and we will email you when new Urban Land Institute research is published.',
      ShowSummaryMessageAfterSubmission: false,
      SubmitConfirmationMessage: 'Thank you. You are on the list for ULI research alerts.',
      SubmitUrl: submitUrl,
    }),
    composition: {
      nodeType: 'section',
      layoutType: 'form',
      nodes: [
        step(
          'Your details',
          row(
            'Name and email',
            column('First name', element('First name', 'OptiFormsTextboxElement', {
              Label: 'First name',
              SubmissionFieldName: 'first_name',
              Placeholder: 'Jordan',
              Validators: [required('Please enter your first name.')],
            })),
            column('Email', element('Email', 'OptiFormsTextboxElement', {
              Label: 'Email address',
              SubmissionFieldName: 'email',
              Placeholder: 'name@example.com',
              Validators: [required('Please enter your email address.'), email('Please enter a valid email address.')],
            })),
          ),
          row(
            'Topic',
            column('Topic', element('Topic', 'OptiFormsSelectionElement', {
              Label: 'Research topic',
              SubmissionFieldName: 'topic',
              Placeholder: 'Choose a topic',
              Options: topics,
              AllowMultiSelect: false,
              Validators: [required('Please choose a topic.')],
            })),
          ),
          row(
            'Frequency',
            column('Frequency', element('Frequency', 'OptiFormsChoiceElement', {
              Label: 'How often should we email you?',
              SubmissionFieldName: 'frequency',
              Options: frequency,
              AllowMultiSelect: false,
            })),
          ),
          row('Submit', column('Submit', element('Subscribe button', 'OptiFormsSubmitElement', { Label: 'Subscribe' }))),
        ),
      ],
    },
  };
}

function pageBody() {
  return {
    displayName: 'Research alerts',
    locale: 'en',
    routeSegment: 'research-alerts',
    properties: wrap({
      MetaTitle: 'Research alerts | Urban Land Institute',
      MetaDescription: 'Get an email when new Urban Land Institute research is published.',
    }),
    composition: {
      layoutType: 'outline',
      nodeType: 'experience',
      nodes: [
        node('component', 'Research Alerts Title Band', {
          component: {
            contentType: 'UliBannerBlock',
            properties: wrap({ Variant: 'titleBand', Heading: 'Research alerts', Cta: link('/research', 'Browse all research') }),
          },
        }),
        // A form container placed in an experience is a section whose content is the shared form.
        node('section', 'Research alerts form', {
          layoutType: 'form',
          component: { reference: `cms://content/${FORM_KEY}` },
        }),
      ],
    },
  };
}

/** The container may or may not be localized; the API says so when the locale is wrong. */
async function postContent(cms, body) {
  try {
    return await cms.post('/v1/content', body);
  } catch (error) {
    if (!/locale/i.test(String(error?.message)) || !body.initialVersion?.locale) throw error;
    const { locale, ...rest } = body.initialVersion;
    console.log(`  ${c.yellow('!')} retrying without a locale (${String(error.message).slice(0, 140)})`);
    return cms.post('/v1/content', { ...body, initialVersion: rest });
  }
}

async function main() {
  const ctx = assertSiteContext({ write: !DRY });
  const cms = createCms();
  const h = makeHelpers(cms);
  console.log(c.bold(`\nseed:uli-form: ${DRY ? 'DRY RUN, no writes' : 'LIVE'}${UPDATE ? ' --update' : ''}`));
  console.log(siteBanner(ctx) + '\n');

  const assetsRoot = normKey(process.env.ASSET_BASE_FOLDER_ID ?? '');
  const homeKey = normKey(process.env.HOME_PAGE_CONTENT_ID ?? '');
  if (!assetsRoot || !homeKey) throw new Error('ASSET_BASE_FOLDER_ID and HOME_PAGE_CONTENT_ID must be set in .env');

  const submitUrl = String(args['submit-url'] ?? args.submitUrl ?? process.env.FORMS_DEFAULT_SUBMIT_URL ?? '').trim();
  if (!/^https:\/\/[^\s/]+\//.test(submitUrl)) throw new Error('give the destination with --submit-url https://… (an https URL, e.g. a webhook.site address)');
  console.log(`Submit URL: ${new URL(submitUrl).origin}/…  ${c.dim('(host must be on the front end allowlist, FORMS_SUBMIT_ALLOWED_HOSTS)')}\n`);

  // ── 1. folder ──
  console.log(c.bold('1/3 folder'));
  const made = await h.ensureFolder(FOLDER_KEY, 'ULI Forms (demo)', assetsRoot, { dry: DRY });
  console.log(`  ${made ? (DRY ? '+ would create' : c.green('+ created')) : c.dim('= exists')}  ULI Forms (demo)`);

  // ── 2. the shared form ──
  console.log(c.bold('\n2/3 the shared form (published)'));
  const formState = await h.state(FORM_KEY);
  if (formState.published && !UPDATE) {
    console.log(`  = [DEMO] Research alerts form  ${c.dim('exists (published); --update writes a new version')}`);
  } else if (DRY) {
    console.log(`  + [DEMO] Research alerts form  ${c.dim(formState.published ? 'would publish a new version' : 'would create + publish')}`);
  } else if (formState.published) {
    const v = await h.publishNewVersion(FORM_KEY, { ...formBody(submitUrl) });
    console.log(`  + [DEMO] Research alerts form  ${c.green(`published v${v}`)}`);
  } else {
    if (!formState.exists) await postContent(cms, { key: FORM_KEY, contentType: 'OptiFormsContainerData', container: FOLDER_KEY, initialVersion: formBody(submitUrl) });
    const v = await h.waitNewest(FORM_KEY, (r) => r.status !== 'published' && r.status !== 'previous');
    await h.publish(FORM_KEY, v.version);
    console.log(`  + [DEMO] Research alerts form  ${c.green(`published v${v.version}`)}  key ${FORM_KEY}`);
  }

  // ── 3. the page ──
  console.log(c.bold(`\n3/3 the page "Research alerts" (${PUBLISH_PAGE ? 'published' : 'draft'})`));
  const pageState = await h.state(PAGE_KEY);
  if (pageState.exists && !UPDATE) {
    console.log(`  = Research alerts  ${c.dim(pageState.published ? 'exists (published)' : 'exists (draft)')}`);
  } else if (DRY) {
    console.log(`  + Research alerts  ${c.dim(`would ${pageState.exists ? 'write a new version' : 'create under the ULI Global home page'}${PUBLISH_PAGE ? ' + publish' : ''}`)}`);
  } else if (pageState.exists) {
    const base = await h.current(PAGE_KEY);
    const v = PUBLISH_PAGE
      ? await h.publishNewVersion(PAGE_KEY, { ...base, ...pageBody() })
      : (await cms.post(`/v1/content/${PAGE_KEY}/versions`, pageBody()), 'draft');
    console.log(`  + Research alerts  ${c.green(PUBLISH_PAGE ? `published v${v}` : 'new draft version')}`);
  } else {
    await postContent(cms, { key: PAGE_KEY, contentType: 'BlankExperience', container: homeKey, initialVersion: pageBody() });
    if (PUBLISH_PAGE) {
      const v = await h.waitNewest(PAGE_KEY, (r) => r.status !== 'published' && r.status !== 'previous');
      await h.publish(PAGE_KEY, v.version);
      console.log(`  + Research alerts  ${c.green(`published v${v.version}`)}  /research-alerts`);
    } else {
      console.log(`  + Research alerts  ${c.green('created (draft)')}  key ${PAGE_KEY}`);
    }
  }

  console.log(`\nForm key ${FORM_KEY}\nPage key ${PAGE_KEY}`);
  finish('seed:uli-form');
}

main().catch((err) => fatal('seed:uli-form', err));
