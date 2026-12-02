/**
 * The "website address" boxes in the guide (Rebrand, Be creative). The address is only ever written into prompt
 * text for the reader to copy: it is not saved, not sent anywhere and never run. The box still drops anything
 * that doesn't belong in a web address, so a pasted line can't smuggle extra text into a prompt.
 *
 * Pure module: used by the browser.
 */

export const MAX_URL = 200;

/** What the address box keeps while the person types: no spaces or characters that don't belong in a web address. */
export const typedUrl = (raw: string) => raw.replace(/[^A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]/g, '').slice(0, MAX_URL);

/** The address to write into the prompts: "acme.com" becomes "https://acme.com". Empty when nothing was typed. */
export const finishedUrl = (typed: string) =>
  !typed ? '' : /^[a-z][a-z0-9+.-]*:\/\//i.test(typed) ? typed : `https://${typed}`;
