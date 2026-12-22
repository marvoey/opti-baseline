import type { SiteMessages } from '@/lib/i18n/types';
import en from './en.json';

/**
 * This demo's own UI text, one JSON file per language, laid over the base text in
 * lib/i18n/messages/ (header labels, the 404, error and "coming soon" pages). Two uses:
 *
 *   - Change a base string: put the same key in en.json (and in the other languages you serve).
 *       { "notFound": { "title": "Not a winning page" } }
 *   - Add this demo's own strings, for a block in blocks/: give them a namespace of their own (not one
 *     the base uses, such as "notFound"), write them in en.json first, then translate.
 *       { "offer": { "cta": "Claim your {percent}% discount" } }
 *     Server components: t(locale.key, 'offer.cta', { percent: 20 })  (import { t } from '@/lib/i18n/t')
 *     Client components: const t = useT(); t('offer.cta', { percent: 20 })  (from '@/lib/i18n/LocaleProvider')
 *
 * A string missing in a language falls back to the base text in that language, then to the default
 * language, then to English. To add a language: create <language>.json, named after the CMS language code
 * (es, sv, fr-CA, ...), import it below and add it to the object. `yarn messages:check` lists what is
 * missing or misspelled.
 *
 * Plain data only: client components read this too.
 */
const messages = {
  en,
} satisfies SiteMessages;

export default messages;
