import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';

import NerDemoForm from '../app/_components/NerDemoForm';
import { blockWidth, widthClass } from './blockWidth';
import { EYEBROW, RICH_TEXT, SECTION_SPACING, TONES, toneField, toneOf } from './nerShared';

/**
 * [NER] Form — the sign-up, "request a demo" and "request pricing" pages: a heading and text
 * (with bullet points) on one side and a form on the other.
 *
 * Each form field is its own small content item ([NER] Form Field, below). This is a DEMO form:
 * submitting shows the success message and sends nothing (app/_components/NerDemoForm.tsx).
 * To show a real form instead (for example a Marketo or HubSpot form page), fill in
 * "Embed address": the block then shows that page in a frame and ignores the fields.
 *
 * Section only: the CMS rejects a list property (`Fields`) on an elementEnabled type.
 */

export const NerFormFieldContentType = contentType({
  key: 'NerFormField',
  baseType: '_component',
  displayName: '[NER] Form Field',
  description: 'One field in a [NER] Form: label, type, required, and choices for a drop-down.',
  properties: {
    Label: {
      type: 'string',
      displayName: 'Label',
      description: 'Field label, e.g. "Business email".',
      isLocalized: true,
      sortOrder: 10,
    },
    FieldType: {
      type: 'string',
      displayName: 'Field type',
      description: 'Kind of field. Default: Text.',
      sortOrder: 20,
      enum: [
        { value: 'text', displayName: 'Text' },
        { value: 'email', displayName: 'Email' },
        { value: 'tel', displayName: 'Phone' },
        { value: 'select', displayName: 'Drop-down' },
        { value: 'textarea', displayName: 'Long text' },
        { value: 'checkbox', displayName: 'Checkbox' },
      ],
    },
    Required: {
      type: 'boolean',
      displayName: 'Required',
      description: 'The visitor must fill this in.',
      sortOrder: 30,
    },
    Options: {
      type: 'string',
      displayName: 'Choices',
      description: 'For a drop-down: the choices, separated by commas.',
      isLocalized: true,
      sortOrder: 40,
    },
    FullWidth: {
      type: 'boolean',
      displayName: 'Full width',
      description: 'Take the whole row instead of half of it (on a laptop).',
      sortOrder: 50,
    },
  },
});

type Field = {
  Label?: string | null;
  FieldType?: string | null;
  Required?: boolean | null;
  Options?: string | null;
  FullWidth?: boolean | null;
};

/** Fields are drawn by the form block (they need their position); this only shows in preview. */
type FieldProps = { content: ContentProps<typeof NerFormFieldContentType> };
export function NerFormField({ content }: FieldProps) {
  return <div className="text-sm">{content.Label}</div>;
}

const slug = (s: string, i: number) => `${(s || 'field').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${i}`;

function FieldInput({ field, index, dark }: { field: Field; index: number; dark: boolean }) {
  const id = slug(field.Label ?? '', index);
  const type = field.FieldType ?? 'text';
  const required = Boolean(field.Required);
  const inputClass =
    'mt-1 block w-full rounded-lg border px-4 py-3 text-base focus:outline-2 focus:outline-offset-1 focus:outline-blue-800 ' +
    (dark ? 'border-white/25 bg-white/5 text-white placeholder:text-white/40' : 'border-blue-950/25 bg-white text-blue-950');
  const span = field.FullWidth || type === 'textarea' || type === 'checkbox' ? 'sm:col-span-2' : '';
  const label = (
    <>
      {field.Label}
      {required ? <span aria-hidden="true"> *</span> : null}
    </>
  );

  if (type === 'checkbox') {
    return (
      <label htmlFor={id} className={`flex items-start gap-3 text-sm ${span}`}>
        <input id={id} name={id} type="checkbox" required={required} className="mt-1 h-4 w-4" />
        <span>{label}</span>
      </label>
    );
  }
  return (
    <div className={span}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {type === 'select' ? (
        <select id={id} name={id} required={required} className={inputClass} defaultValue="">
          <option value="" disabled>
            Select…
          </option>
          {(field.Options ?? '')
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
            .map((o) => (
              <option key={o} value={o} className="text-blue-950">
                {o}
              </option>
            ))}
        </select>
      ) : type === 'textarea' ? (
        <textarea id={id} name={id} required={required} rows={4} className={inputClass} />
      ) : (
        <input id={id} name={id} type={type} required={required} className={inputClass} />
      )}
    </div>
  );
}

export const NerFormEmbedContentType = contentType({
  key: 'NerFormEmbed',
  baseType: '_component',
  displayName: '[NER] Form',
  description: 'Heading and text beside a form (demo form, or an embedded form page).',
  // Section only: the CMS rejects the `Fields` list on an elementEnabled type.
  compositionBehaviors: ['sectionEnabled'],
  properties: {
    ...blockWidth(),
    ...toneField(),
    Eyebrow: {
      type: 'string',
      displayName: 'Label',
      description: 'Optional small all-caps label above the heading.',
      isLocalized: true,
      sortOrder: 10,
    },
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Page heading, e.g. "Request a demo." This is the page\'s main title.',
      isLocalized: true,
      sortOrder: 20,
    },
    Body: {
      type: 'richText',
      displayName: 'Text',
      description: 'Text beside the form. Use a bulleted list for what the visitor gets.',
      isLocalized: true,
      sortOrder: 30,
    },
    FormHeading: {
      type: 'string',
      displayName: 'Form heading',
      description: 'Optional heading above the fields, e.g. "Create your free account."',
      isLocalized: true,
      sortOrder: 40,
    },
    Fields: {
      type: 'array',
      displayName: 'Fields',
      description: 'The form fields, in order.',
      isLocalized: true,
      sortOrder: 50,
      items: {
        type: 'content',
        allowedTypes: [NerFormFieldContentType],
        restrictedTypes: [],
      },
    },
    SubmitLabel: {
      type: 'string',
      displayName: 'Button label',
      description: 'Text on the submit button. Default: "Submit".',
      isLocalized: true,
      sortOrder: 60,
    },
    SuccessMessage: {
      type: 'string',
      displayName: 'Thank-you message',
      description: 'Shown after the visitor submits the form.',
      isLocalized: true,
      sortOrder: 70,
    },
    Legal: {
      type: 'richText',
      displayName: 'Small print',
      description: 'Optional consent or privacy text under the form.',
      isLocalized: true,
      sortOrder: 80,
    },
    EmbedUrl: {
      type: 'url',
      displayName: 'Embed address',
      description: 'Optional. The address of a real form page to show in a frame instead of the fields.',
      sortOrder: 90,
    },
  },
});

type Props = { content: ContentProps<typeof NerFormEmbedContentType> };

function embedSrc(value: unknown): string | null {
  const raw = typeof value === 'string' ? value : (value as { default?: string } | null)?.default;
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

export default function NerFormEmbed({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const tone = toneOf(content.Background, 'dark');
  const t = TONES[tone];
  const dark = tone === 'dark';
  const fields = (content.Fields ?? []) as Field[];
  const embed = embedSrc(content.EmbedUrl);

  return (
    <section {...pa(block)} className={`w-full ${t.section} ${SECTION_SPACING}`}>
      <div className={`mx-auto grid w-full gap-10 lg:grid-cols-2 lg:gap-16 ${widthClass(content.BlockWidth)}`}>
        <div>
          {content.Eyebrow ? (
            <p {...pa('Eyebrow')} className={`${EYEBROW} ${t.eyebrow} mb-4`}>
              {content.Eyebrow}
            </p>
          ) : null}
          {content.Heading ? (
            <h1 {...pa('Heading')} className="text-4xl sm:text-5xl">
              {content.Heading}
            </h1>
          ) : null}
          {content.Body?.json ? (
            <div {...pa('Body')} className={`mt-6 text-base sm:text-lg ${t.muted} ${RICH_TEXT} ${t.marker}`}>
              <RichTextRenderer content={content.Body?.json} />
            </div>
          ) : null}
        </div>
        <div className={`rounded-2xl p-6 sm:p-8 ${dark ? 'bg-white/5 ring-1 ring-white/10' : 'bg-white ring-1 ring-blue-950/10'}`}>
          {content.FormHeading ? (
            <h2 {...pa('FormHeading')} className="mb-6 text-2xl">
              {content.FormHeading}
            </h2>
          ) : null}
          {embed ? (
            <iframe {...pa('EmbedUrl')} src={embed} title={content.FormHeading || content.Heading || 'Form'} className="h-[40rem] w-full rounded-lg bg-white" loading="lazy" />
          ) : (
            <div {...pa('Fields')}>
              <NerDemoForm
                dark={dark}
                submitLabel={content.SubmitLabel || 'Submit'}
                successMessage={content.SuccessMessage || 'Thanks! We will be in touch soon.'}
              >
                {fields.map((f, i) => (
                  <FieldInput key={i} field={f} index={i} dark={dark} />
                ))}
              </NerDemoForm>
            </div>
          )}
          {content.Legal?.json ? (
            <div {...pa('Legal')} className={`mt-6 text-xs ${t.muted} ${RICH_TEXT}`}>
              <RichTextRenderer content={content.Legal?.json} />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
