import siteMessages from '@/site/messages';
import type { MessageCatalog, MessagePaths } from './types';
import de from './messages/de.json';
import en from './messages/en.json';
import es from './messages/es.json';
import fr from './messages/fr.json';
import sv from './messages/sv.json';

/**
 * The message files, base and site. The only module that reads site/messages (see
 * tests/siteBoundary.test.ts); everything else goes through t() in lib/i18n/t.ts.
 *
 * The base ships the UI text every demo needs, in the languages below. A CMS language without a file
 * here shows English until the site adds one (site/messages). Imported statically, so the files are
 * bundled; they are small.
 */
export const BASE_MESSAGES: MessageCatalog = { en, es, sv, fr, de };

export const SITE_MESSAGES: MessageCatalog = siteMessages;

/** The language every message is written in first, and the last fallback. */
export const SOURCE_LANGUAGE = 'en';

/** Every message key: the base's, plus the ones the site adds in site/messages/en.json. */
export type MessageKey = MessagePaths<typeof en> | MessagePaths<(typeof siteMessages)['en']>;
