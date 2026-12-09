import FormContainer from './FormContainer';
import {
  FormChoice,
  FormNumber,
  FormRange,
  FormReset,
  FormSelection,
  FormSubmit,
  FormTextarea,
  FormTextbox,
  FormUrl,
} from './FormFields';

/**
 * Handlers for the SDK's `initForms()` (called once in cms/registry.ts). The keys are the SDK's
 * friendly names for the Optimizely Forms content types: container -> OptiFormsContainerData,
 * textbox -> OptiFormsTextboxElement, and so on. A handler left out renders a development-only
 * placeholder, so every element type the CMS offers is covered here.
 */
export const uliFormHandlers = {
  container: FormContainer,
  textbox: FormTextbox,
  textarea: FormTextarea,
  number: FormNumber,
  range: FormRange,
  url: FormUrl,
  choice: FormChoice,
  selection: FormSelection,
  submit: FormSubmit,
  reset: FormReset,
};
