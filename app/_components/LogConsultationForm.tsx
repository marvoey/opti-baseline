'use client';

import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';

type Props = {
  submitLabel: string;
  thankYouHeading: string;
  thankYouText: string;
  /** Dark band (white labels and inputs) or a light background. */
  onDark: boolean;
  /** In the editor, show the thank-you message under the form so its wording can be reviewed. */
  showThankYouPreview: boolean;
  /** Leave out the Company field (all Logisnext forms except Material Handling). */
  hideCompany?: boolean;
};

type FieldKey = 'firstName' | 'lastName' | 'email' | 'phone' | 'company' | 'contactMethod' | 'message';
type Values = Record<FieldKey, string>;
type Errors = Partial<Record<FieldKey, string>>;

const EMPTY: Values = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  company: '',
  contactMethod: '',
  message: '',
};

const ORDER: FieldKey[] = ['firstName', 'lastName', 'email', 'phone', 'company', 'contactMethod', 'message'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(v: Values): Errors {
  const errors: Errors = {};
  if (!v.firstName.trim()) errors.firstName = 'Enter your first name.';
  if (!v.lastName.trim()) errors.lastName = 'Enter your last name.';
  if (!v.email.trim()) errors.email = 'Enter your email address.';
  else if (!EMAIL.test(v.email.trim())) errors.email = 'Enter a valid email address, for example name@company.com.';
  if (!v.phone.trim()) errors.phone = 'Enter your phone number.';
  else if (v.phone.replace(/\D/g, '').length < 7) errors.phone = 'Enter a valid phone number.';
  return errors;
}

function Field({
  id,
  label,
  required,
  error,
  onDark,
  wide,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  onDark: boolean;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="mb-1 block text-sm font-bold">
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className={`mt-1 text-sm font-bold ${onDark ? 'text-[#ffb4a1]' : 'text-[#cc3000]'}`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Demo consultation form. It checks the required fields, then swaps itself for the thank-you
 * message. Nothing is sent anywhere: there is no request and no endpoint.
 */
export default function LogConsultationForm({
  submitLabel,
  thankYouHeading,
  thankYouText,
  onDark,
  showThankYouPreview,
  hideCompany = false,
}: Props) {
  const uid = useId();
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const thanksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (submitted) thanksRef.current?.focus();
  }, [submitted]);

  const idOf = (key: FieldKey) => `${uid}-${key}`;

  const onChange =
    (key: FieldKey) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const value = e.target.value;
      setValues((prev) => ({ ...prev, [key]: value }));
      setErrors((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
    };

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    const first = ORDER.find((key) => found[key]);
    if (first) {
      document.getElementById(idOf(first))?.focus();
      return;
    }
    // Demo only: nothing is sent. Show the thank-you message instead.
    setSubmitted(true);
  }

  const control = [
    'block w-full min-h-11 rounded-button border-2 bg-white px-3 py-2 text-base text-blue-950',
    'focus-visible:outline-2 focus-visible:outline-offset-2',
    onDark ? 'focus-visible:outline-bright-yellow' : 'focus-visible:outline-[#5e9ed6]',
  ].join(' ');
  const border = (key: FieldKey) =>
    errors[key]
      ? onDark
        ? 'border-[#ff9d85]'
        : 'border-[#cc3000]'
      : onDark
        ? 'border-white'
        : 'border-neutral-gray-3';
  const aria = (key: FieldKey, required?: boolean) => ({
    id: idOf(key),
    'aria-required': required ? true : undefined,
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? `${idOf(key)}-error` : undefined,
  });

  const thanks = (
    <div
      ref={thanksRef}
      tabIndex={-1}
      role="status"
      className={`rounded-panel border-2 p-6 outline-none ${
        onDark ? 'border-bright-yellow text-white' : 'border-bright-yellow text-blue-950'
      }`}
    >
      <h3 className="font-display text-2xl font-extrabold">{thankYouHeading}</h3>
      <p className="mt-2 text-base">{thankYouText}</p>
    </div>
  );

  if (submitted) return thanks;

  return (
    <>
      <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field id={idOf('firstName')} label="First Name" required error={errors.firstName} onDark={onDark}>
          <input
            {...aria('firstName', true)}
            type="text"
            autoComplete="given-name"
            value={values.firstName}
            onChange={onChange('firstName')}
            className={`${control} ${border('firstName')}`}
          />
        </Field>
        <Field id={idOf('lastName')} label="Last Name" required error={errors.lastName} onDark={onDark}>
          <input
            {...aria('lastName', true)}
            type="text"
            autoComplete="family-name"
            value={values.lastName}
            onChange={onChange('lastName')}
            className={`${control} ${border('lastName')}`}
          />
        </Field>
        <Field id={idOf('email')} label="Email" required error={errors.email} onDark={onDark}>
          <input
            {...aria('email', true)}
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={onChange('email')}
            className={`${control} ${border('email')}`}
          />
        </Field>
        <Field id={idOf('phone')} label="Phone" required error={errors.phone} onDark={onDark}>
          <input
            {...aria('phone', true)}
            type="tel"
            autoComplete="tel"
            value={values.phone}
            onChange={onChange('phone')}
            className={`${control} ${border('phone')}`}
          />
        </Field>
        {hideCompany ? null : (
          <Field id={idOf('company')} label="Company" onDark={onDark}>
            <input
              {...aria('company')}
              type="text"
              autoComplete="organization"
              value={values.company}
              onChange={onChange('company')}
              className={`${control} ${border('company')}`}
            />
          </Field>
        )}
        <Field id={idOf('contactMethod')} label="Preferred Method of Contact" onDark={onDark} wide={hideCompany}>
          <select
            {...aria('contactMethod')}
            value={values.contactMethod}
            onChange={onChange('contactMethod')}
            className={`${control} ${border('contactMethod')}`}
          >
            <option value="">-- Select an option --</option>
            <option value="Email">Email</option>
            <option value="Phone">Phone</option>
          </select>
        </Field>
        <Field id={idOf('message')} label="Message" onDark={onDark} wide>
          <textarea
            {...aria('message')}
            rows={4}
            value={values.message}
            onChange={onChange('message')}
            className={`${control} ${border('message')}`}
          />
        </Field>
        <div className="sm:col-span-2">
          <button type="submit" className={`btn w-full sm:w-auto ${onDark ? 'btn-on-dark' : ''}`}>
            {submitLabel}
          </button>
        </div>
      </form>
      {showThankYouPreview ? (
        <div className="mt-6 border-t border-dashed border-current pt-4">
          <p className="mb-3 text-sm font-bold">Thank-you message (shown after Submit)</p>
          <div className={`rounded-panel border-2 border-bright-yellow p-6`}>
            <h3 className="font-display text-2xl font-extrabold">{thankYouHeading}</h3>
            <p className="mt-2 text-base">{thankYouText}</p>
          </div>
        </div>
      ) : null}
    </>
  );
}