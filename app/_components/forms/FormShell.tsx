'use client';

import { useMemo, type ComponentProps, type ReactNode } from 'react';
import {
  FormSubmissionProvider,
  FormWrapper,
  createJsonSubmitHandler,
  useFormSubmission,
} from '@optimizely/cms-sdk/forms/react';

/**
 * The client half of a form: submission state, validation, steps, rules and the submit handler.
 *
 * The container (FormContainer, a server component) renders the steps and passes them in as
 * `children`; everything that needs the browser lives here. Submissions go to our own
 * /api/forms/submit route, which forwards them to the Submit URL the editor set in the CMS.
 */

type Props = {
  formKey?: string;
  /** The container's Submit URL (where the editor wants the data to go). */
  action: string;
  steps: ComponentProps<typeof FormWrapper>['steps'];
  rules: unknown;
  title?: string | null;
  description?: string | null;
  titleAttrs?: Record<string, string>;
  descriptionAttrs?: Record<string, string>;
  confirmationMessage?: string | null;
  /** Show the confirmation instead of the form once it has been submitted. */
  showSummary?: boolean | null;
  /** Editor-only note shown above the title (the webhook viewer link in preview). */
  notice?: ReactNode;
  children: ReactNode;
};

const DEFAULT_CONFIRMATION = 'Thank you. Your form has been submitted.';

function Alerts({ confirmationMessage }: { confirmationMessage?: string | null }) {
  const { formSuccess, formError, errorMessage } = useFormSubmission();
  if (formSuccess) {
    return (
      <div
        role="status"
        className="border-l-4 border-uli-green bg-uli-green-pale px-4 py-3 text-base text-uli-charcoal"
      >
        {confirmationMessage || DEFAULT_CONFIRMATION}
      </div>
    );
  }
  if (formError) {
    return (
      <div role="alert" className="border-l-4 border-red-600 bg-red-50 px-4 py-3 text-base text-red-900">
        {errorMessage || 'Sorry, something went wrong and the form was not sent. Please try again.'}
      </div>
    );
  }
  return null;
}

function Body({
  formKey,
  action,
  steps,
  rules,
  confirmationMessage,
  showSummary,
  children,
}: Pick<Props, 'formKey' | 'action' | 'steps' | 'rules' | 'confirmationMessage' | 'showSummary' | 'children'>) {
  const { formSuccess } = useFormSubmission();
  const submitHandler = useMemo(() => createJsonSubmitHandler('/api/forms/submit', formKey), [formKey]);

  if (formSuccess && showSummary) {
    return (
      <div
        role="status"
        className="border-l-4 border-uli-green bg-uli-green-pale px-4 py-3 text-base text-uli-charcoal"
      >
        {confirmationMessage || DEFAULT_CONFIRMATION}
      </div>
    );
  }

  return (
    <>
      <Alerts confirmationMessage={confirmationMessage} />
      <FormWrapper
        scrollToOnSuccess="form-alert"
        scrollToOnError={false}
        action={action}
        submitHandler={submitHandler}
        steps={steps}
        rules={rules}
      >
        {children}
      </FormWrapper>
    </>
  );
}

export default function FormShell({
  title,
  description,
  titleAttrs,
  descriptionAttrs,
  notice,
  ...rest
}: Props) {
  return (
    <FormSubmissionProvider>
      <div id="form-alert" className="mx-auto w-full max-w-2xl space-y-5 px-6 py-10">
        {notice}
        {title ? (
          <h2 {...titleAttrs} className="uli-type-md text-uli-charcoal">
            {title}
          </h2>
        ) : null}
        {description ? (
          <p {...descriptionAttrs} className="text-lg font-light leading-relaxed text-uli-slate">
            {description}
          </p>
        ) : null}
        <Body {...rest} />
      </div>
    </FormSubmissionProvider>
  );
}
