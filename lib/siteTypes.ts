import type { ComponentType, ReactNode } from 'react';
import type { initContentTypeRegistry, initDisplayTemplateRegistry } from '@optimizely/cms-sdk';
import type { Locale } from '@/lib/locales';
import type { Site } from '@/lib/site';

/**
 * The shapes of the files a demo edits under site/. Types only: the app imports site/ through a few
 * named seams (see tests/siteBoundary.test.ts), and these are the contracts of those seams.
 */

/** A React Server Component, async ones included. */
type ServerComponent<P = object> = (props: P) => ReactNode | Promise<ReactNode>;

/**
 * site/overrides.ts: replace a part of the base chrome with your own component. Leave a slot out to
 * keep the base version, which reads its text and links from site/site.config.ts. To read that file in
 * the page's language, call siteConfigFor(locale.key) from lib/siteConfig.ts. To hide a part,
 * use a component that returns null. All of these are server components: do not add 'use client' to
 * the file that exports them (a client component can sit inside one).
 */
export type SiteOverrides = {
  /** The thin bar above the header (utility links and the language switcher). Receives the page's locale. */
  TopNav?: ServerComponent<{ locale: Locale }>;
  /** The header: logo, main navigation and call to action. Receives the site and locale for the CMS-driven nav. */
  MainNav?: ServerComponent<{ site: Site; locale: Locale }>;
  /** The footer. Receives the page's locale. */
  Footer?: ServerComponent<{ locale: Locale }>;
  /** The "page not found" message, shown inside the site chrome. For text in the page's language, render a client component that calls useT(). */
  NotFound?: ServerComponent;
};

/**
 * site/blocks/index.ts: this demo's own content types. cms/registry.ts adds them to the base ones,
 * so a demo never edits the registry. A key in `resolver` that the base also uses (for example
 * `RichTextBlock`) replaces the base component.
 */
export type SiteBlocks = {
  /** The contentType() definitions (also pushed to the CMS by `yarn cms:push`). */
  contentTypes: Parameters<typeof initContentTypeRegistry>[0];
  displayTemplates: Parameters<typeof initDisplayTemplateRegistry>[0];
  /** Content type key -> the React component that renders it. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each component has its own props type
  resolver: Record<string, ComponentType<any>>;
};
