/**
 * The shape of a message file: nested objects whose leaves are strings. Types only, so site/ can
 * import it without pulling in any code.
 */
export type MessageTree = { readonly [key: string]: string | MessageTree };

/** All message files of one source (the base, or the site), by language code. */
export type MessageCatalog = Readonly<Record<string, MessageTree>>;

/** site/messages/index.ts: the site's own message files, by CMS language code. */
export type SiteMessages = MessageCatalog;

/** Every dot-separated path to a string in a message file: { a: { b: 'x' } } -> 'a.b'. */
export type MessagePaths<T, Prefix extends string = ''> = T extends string
  ? Prefix
  : T extends object
    ? { [K in keyof T & string]: MessagePaths<T[K], Prefix extends '' ? K : `${Prefix}.${K}`> }[keyof T & string]
    : never;

/** Values for {placeholders} in a message. */
export type MessageVars = Readonly<Record<string, string | number>>;
