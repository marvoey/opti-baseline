'use client';

import { useId, type ReactNode } from 'react';
import {
  FormElement,
  getPreviewUtils,
  getSelectionOptions,
  getHtmlValidationAttributes,
  toValidators,
  useFormButton,
  useFormField,
  type Validator,
} from '@optimizely/cms-sdk/forms/react';

/**
 * Field components for the Optimizely Forms elements, in the ULI look. Registered once in
 * app/_components/forms/index.ts; editors then build any form in the CMS with no code per form.
 *
 * Rules every field follows (see the SDK's forms guide):
 *  - `useFormField({ content })` wires value, validation and dependency rules;
 *  - the markup sits inside `<FormElement>` so a dependency rule can hide the field;
 *  - `pa('Label')` lets editors click a label to edit it in on-page editing.
 */

type FieldContent = {
  SubmissionFieldName?: string | null;
  Label?: string | null;
  Validators?: unknown;
  PredefinedValue?: string | null;
  Placeholder?: string | null;
  Tooltip?: string | null;
  AutoComplete?: string | null;
  Options?: unknown;
  AllowMultiSelect?: boolean | null;
  Min?: number | null;
  Max?: number | null;
  Increment?: number | null;
  __context?: { edit?: boolean };
  [key: string]: unknown;
};

type Props = { content: FieldContent };

const inputClass =
  'block w-full border border-uli-grey bg-white px-3 py-2.5 text-base text-uli-charcoal ' +
  'placeholder:text-uli-slate-2 focus:border-uli-green focus:outline-none focus:ring-2 ' +
  'focus:ring-uli-green/30 aria-[invalid=true]:border-red-600';
const labelClass = 'mb-1.5 block text-sm font-semibold text-uli-charcoal';

const previewAttrs = (content: FieldContent) =>
  getPreviewUtils(content as Parameters<typeof getPreviewUtils>[0]).pa;

/**
 * The SDK validates every field itself on submit and on blur, and shows our styled messages. A native
 * `required` attribute would pop the browser's own bubble first (and block submit on a field hidden
 * in another step), so it is swapped for `aria-required`, which keeps the accessibility signal.
 */
function nativeProps<T extends { required: boolean }>(fieldProps: T) {
  const { required, ...rest } = fieldProps;
  return { ...rest, 'aria-required': required || undefined };
}

/**
 * Reads a `Validators` property. Graph delivers a JSON property as a string (this is what the page
 * payload carries), and the SDK's own `toValidators` only accepts an array, so it would silently drop
 * every validator: no required marker, no required/email check. `Options` is read by the SDK with a
 * string fallback, `Validators` is not, so it is parsed here and handed to `useFormField` explicitly.
 */
function readValidators(value: unknown): Validator[] {
  if (typeof value === 'string') {
    try {
      return toValidators(JSON.parse(value));
    } catch {
      return [];
    }
  }
  return toValidators(value);
}

/** `useFormField` with the validators read by `readValidators`. */
function useField<TElement extends HTMLElement>(options: { content: FieldContent; defaultValue?: string }) {
  return useFormField<TElement>({ ...options, validators: readValidators(options.content.Validators) });
}
function Required({ show }: { show: boolean }) {
  return show ? (
    <span aria-hidden="true" className="ml-0.5 text-red-600">
      *
    </span>
  ) : null;
}

function Errors({
  errors,
  show,
  errorProps,
}: {
  errors: string[];
  show: boolean;
  errorProps: { id: string; role: 'alert' };
}) {
  if (!show || errors.length === 0) return null;
  return (
    <div {...errorProps} className="mt-1.5 text-sm text-red-700">
      {errors.map((message) => (
        <p key={message}>{message}</p>
      ))}
    </div>
  );
}

function Tooltip({ text }: { text?: string | null }) {
  return text ? <p className="mt-1 text-sm text-uli-slate-2">{text}</p> : null;
}

/* ---------------------------------------------------------------- text-like inputs */

function InputField({ content, kind }: Props & { kind: 'text' | 'number' | 'url' }) {
  const { fieldProps, errorProps, errors, showErrors, isRequired } = useField<HTMLInputElement>({ content });
  const pa = previewAttrs(content);
  // An Email validator on a Textbox is checked by the SDK; the input only gets the email keyboard.
  const attrs = getHtmlValidationAttributes(readValidators(content.Validators));
  const isEmail = attrs.type === 'email';
  const inputMode = kind === 'url' ? 'url' : isEmail ? 'email' : undefined;
  const type = kind === 'number' ? 'number' : 'text';

  return (
    <FormElement content={content}>
      <div>
        <label htmlFor={fieldProps.id} className={labelClass} {...pa('Label')}>
          {content.Label}
          <Required show={isRequired} />
        </label>
        <input
          {...nativeProps(fieldProps)}
          type={type}
          inputMode={inputMode}
          placeholder={content.Placeholder ?? ''}
          autoComplete={content.AutoComplete || (isEmail ? 'email' : undefined)}
          title={content.Tooltip || undefined}
          className={inputClass}
        />
        <Tooltip text={content.Tooltip} />
        <Errors errors={errors} show={showErrors} errorProps={errorProps} />
      </div>
    </FormElement>
  );
}

export const FormTextbox = ({ content }: Props) => <InputField content={content} kind="text" />;
export const FormNumber = ({ content }: Props) => <InputField content={content} kind="number" />;
export const FormUrl = ({ content }: Props) => <InputField content={content} kind="url" />;

export function FormTextarea({ content }: Props) {
  const { fieldProps, errorProps, errors, showErrors, isRequired } = useField<HTMLTextAreaElement>({ content });
  const pa = previewAttrs(content);

  return (
    <FormElement content={content}>
      <div>
        <label htmlFor={fieldProps.id} className={labelClass} {...pa('Label')}>
          {content.Label}
          <Required show={isRequired} />
        </label>
        <textarea
          {...nativeProps(fieldProps)}
          rows={5}
          placeholder={content.Placeholder ?? ''}
          autoComplete={content.AutoComplete || undefined}
          title={content.Tooltip || undefined}
          className={inputClass}
        />
        <Tooltip text={content.Tooltip} />
        <Errors errors={errors} show={showErrors} errorProps={errorProps} />
      </div>
    </FormElement>
  );
}

/* -------------------------------------------------------------------------- range */

export function FormRange({ content }: Props) {
  const min = content.Min ?? 0;
  const max = content.Max ?? 100;
  const step = content.Increment ?? 1;
  const { fieldProps, errorProps, errors, showErrors, isRequired } = useField<HTMLInputElement>({
    content,
    defaultValue: content.PredefinedValue || String(min),
  });
  const pa = previewAttrs(content);

  return (
    <FormElement content={content}>
      <div>
        <label htmlFor={fieldProps.id} className={labelClass} {...pa('Label')}>
          {content.Label}
          <Required show={isRequired} />
          <span className="ml-2 font-normal text-uli-slate">{fieldProps.value}</span>
        </label>
        <input
          {...nativeProps(fieldProps)}
          type="range"
          min={min}
          max={max}
          step={step}
          title={content.Tooltip || undefined}
          className="block w-full accent-uli-green"
        />
        <Tooltip text={content.Tooltip} />
        <Errors errors={errors} show={showErrors} errorProps={errorProps} />
      </div>
    </FormElement>
  );
}

/* ------------------------------------------------- multiple or single choice (radio/checkbox) */

const splitValues = (value: string) => value.split(',').filter(Boolean);

export function FormChoice({ content }: Props) {
  const options = getSelectionOptions(content);
  const multiple = content.AllowMultiSelect === true;
  const { fieldProps, errorProps, errors, showErrors, isRequired, value, setValue, inputRef, onBlur, errorId } =
    useField<HTMLFieldSetElement>({
      content,
      defaultValue: options
        .filter((option) => option.selected)
        .map((option) => option.value)
        .join(','),
    });
  const pa = previewAttrs(content);
  const groupId = useId();
  const chosen = multiple ? splitValues(value) : [value];

  const choose = (optionValue: string) => {
    if (!multiple) return setValue(optionValue);
    setValue(
      chosen.includes(optionValue)
        ? chosen.filter((item) => item !== optionValue).join(',')
        : [...chosen, optionValue].join(','),
    );
  };

  return (
    <FormElement content={content}>
      <fieldset
        ref={inputRef}
        tabIndex={-1}
        aria-describedby={errorId}
        aria-invalid={fieldProps['aria-invalid']}
        onBlur={onBlur}
        className="min-w-0"
      >
        <legend className={labelClass} {...pa('Label')}>
          {content.Label}
          <Required show={isRequired} />
        </legend>
        <div className="space-y-2">
          {options.map((option, index) => {
            const id = `${groupId}-${index}`;
            return (
              <label key={option.value} htmlFor={id} className="flex cursor-pointer items-center gap-3 text-base text-uli-charcoal">
                <input
                  id={id}
                  type={multiple ? 'checkbox' : 'radio'}
                  name={fieldProps.name}
                  value={option.value}
                  checked={chosen.includes(option.value)}
                  onChange={() => choose(option.value)}
                  className="h-4 w-4 accent-uli-green"
                />
                {option.label}
              </label>
            );
          })}
        </div>
        <Tooltip text={content.Tooltip} />
        <Errors errors={errors} show={showErrors} errorProps={errorProps} />
      </fieldset>
    </FormElement>
  );
}

/* --------------------------------------------------------------- selection (drop-down) */

export function FormSelection({ content }: Props) {
  const options = getSelectionOptions(content);
  const multiple = content.AllowMultiSelect === true;
  const { fieldProps, errorProps, errors, showErrors, isRequired, value, setValue } =
    useField<HTMLSelectElement>({
      content,
      defaultValue: options
        .filter((option) => option.selected)
        .map((option) => option.value)
        .join(','),
    });
  const pa = previewAttrs(content);

  return (
    <FormElement content={content}>
      <div>
        <label htmlFor={fieldProps.id} className={labelClass} {...pa('Label')}>
          {content.Label}
          <Required show={isRequired} />
        </label>
        <select
          {...nativeProps(fieldProps)}
          multiple={multiple}
          value={multiple ? splitValues(value) : fieldProps.value}
          onChange={(event) =>
            setValue(
              multiple
                ? Array.from(event.target.selectedOptions, (option) => option.value).join(',')
                : event.target.value,
            )
          }
          title={content.Tooltip || undefined}
          className={inputClass}
        >
          {multiple ? null : <option value="">{content.Placeholder || 'Select an option'}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Tooltip text={content.Tooltip} />
        <Errors errors={errors} show={showErrors} errorProps={errorProps} />
      </div>
    </FormElement>
  );
}

/* ----------------------------------------------------- buttons: submit, reset, next, previous */

function Button({ content, forceRole }: Props & { forceRole?: 'reset' }): ReactNode {
  const { buttonProps, label, role, isSubmitting } = useFormButton(
    content as Parameters<typeof useFormButton>[0],
    forceRole ? { role: forceRole } : undefined,
  );
  const pa = previewAttrs(content);
  const secondary = role === 'previous' || role === 'reset';

  return (
    <FormElement content={content}>
      <button
        {...buttonProps}
        {...pa('Label')}
        className={
          secondary
            ? 'border border-uli-charcoal bg-white px-6 py-3 text-sm font-semibold uppercase tracking-wide text-uli-charcoal ' +
              'hover:bg-uli-grey-light focus:outline-none focus:ring-2 focus:ring-uli-green/40 disabled:opacity-60'
            : 'bg-uli-green px-6 py-3 text-sm font-semibold uppercase tracking-wide text-white hover:bg-blue-900 ' +
              'focus:outline-none focus:ring-2 focus:ring-uli-green/40 disabled:cursor-not-allowed disabled:opacity-60'
        }
      >
        {isSubmitting && role === 'submit' ? 'Sending…' : label}
      </button>
    </FormElement>
  );
}

export const FormSubmit = ({ content }: Props) => <Button content={content} />;
export const FormReset = ({ content }: Props) => <Button content={content} forceRole="reset" />;
