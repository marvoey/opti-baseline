import type { OptiFormsContainerContentType } from '@optimizely/cms-sdk';
import { OptimizelyGridSection, getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { FormStep, isFormButtonNode, partitionFormNodes } from '@optimizely/cms-sdk/forms/react';
import { webhookViewerUrl } from '@/lib/formSubmit';
import FormShell from './FormShell';
import { FormColumn, FormRow } from './FormGrid';

/**
 * Renders an Optimizely Forms container (the "Form Container" shared block) placed in an experience
 * as a section. Editors build every form in the CMS; this one component renders them all.
 *
 *   Form Container
 *   └── Form Step      (at least one, even for a single-step form)
 *       └── Row → Column → Textbox / Selection / Submit button / ...
 *
 * Server component: it lays out the steps and hands them to FormShell (client) as children.
 */
/**
 * Shown only while an editor previews the form (the CMS preview, on its own or on a page): where the
 * submissions go, with a link to the webhook.site viewer to watch them arrive. Never on the live site.
 */
function WebhookViewerNote({ href }: { href: string }) {
  return (
    <div
      role="note"
      className="flex flex-wrap items-center justify-between gap-3 border border-dashed border-uli-slate-2 bg-uli-grey-light px-4 py-3 text-sm text-uli-slate"
    >
      <span>
        <strong className="font-semibold text-uli-charcoal">Editor preview.</strong> This form sends its submissions to
        webhook.site.
      </span>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold uppercase tracking-wide text-uli-green underline underline-offset-2 hover:text-blue-900"
      >
        Open webhook viewer
      </a>
    </div>
  );
}

export default function FormContainer({ content }: { content: OptiFormsContainerContentType }) {
  const { pa } = getPreviewUtils(content as Parameters<typeof getPreviewUtils>[0]);
  const nodes = content.nodes ?? [];
  // Next, Previous and Submit are form elements too, but they belong to a step's footer, not to
  // the step list itself.
  const stepNodes = nodes.filter((node) => !isFormButtonNode(node));
  // The SDK attaches a preview context only to content opened from the CMS (ctx=preview or ctx=edit).
  const isPreview = Boolean((content as { __context?: unknown }).__context);
  const viewerUrl = isPreview ? webhookViewerUrl(content.SubmitUrl?.default) : null;

  return (
    <FormShell
      formKey={content._metadata?.key}
      action={content.SubmitUrl?.default ?? ''}
      steps={stepNodes}
      rules={content.DependencyRules}
      title={content.Title}
      description={content.Description}
      titleAttrs={pa('Title')}
      descriptionAttrs={pa('Description')}
      confirmationMessage={content.SubmitConfirmationMessage}
      showSummary={content.ShowSummaryMessageAfterSubmission}
      notice={viewerUrl ? <WebhookViewerNote href={viewerUrl} /> : null}
    >
      {stepNodes.map((node, index) => {
        // Editors place Next, Previous and Submit wherever they like, often each in its own row.
        // Lifting them out lets us lay them out as one footer however the form was authored.
        const step = partitionFormNodes([node]);
        return (
          // `node` makes the step selectable in the CMS editor.
          <FormStep key={node.key} index={index} node={node}>
            <div className="flex flex-col gap-5">
              <OptimizelyGridSection nodes={step.content} row={FormRow} column={FormColumn} />
            </div>
            {step.buttons.length > 0 ? (
              <div className="mt-8 flex flex-wrap items-center justify-end gap-3">
                <OptimizelyGridSection nodes={step.buttons} row={FormRow} column={FormColumn} />
              </div>
            ) : null}
          </FormStep>
        );
      })}
    </FormShell>
  );
}
