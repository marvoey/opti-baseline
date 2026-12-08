import { headers } from 'next/headers';
import { siteOrigin } from '@/lib/siteHost';
import { getNavTree } from '@/lib/navTree';
import { DEFAULT_LOCALE } from '@/lib/locales';

const strip = (url?: string) => (url ?? '').replace(/\/$/, '');

/**
 * Is this request for a chapter site (a second CMS application served by this same front end)?
 * The main ULI site is the one whose origin is DEPLOYED_URL; any other host is a chapter. Returns the
 * address of the global site to link back to: for a *.localhost chapter, the bare localhost on the
 * same port; otherwise DEPLOYED_URL.
 */
async function chapterContext(): Promise<{ globalUrl: string } | null> {
  const origin = strip(await siteOrigin());
  const main = strip(process.env.DEPLOYED_URL);
  if (!origin || !main || origin === main) return null;
  // Opened as <name>.localhost:<port>: link back to plain localhost on the same port.
  const host = (await headers()).get('host') ?? '';
  const local = /^[a-z0-9-]+\.localhost(:\d+)?$/i.test(host);
  return { globalUrl: local ? `http://${host.replace(/^[a-z0-9-]+\./i, '')}` : main };
}

/**
 * Thin strip under the menu on chapter sites: the chapter's name (the display name of its start
 * page in the CMS) and a link back to ULI Global. Renders nothing on the main site.
 */
export default async function ChapterBar({ locale }: { locale?: string }) {
  const ctx = await chapterContext();
  if (!ctx) return null;
  const tree = await getNavTree(locale ?? DEFAULT_LOCALE);
  const name = tree.home?.label ?? 'Local network';
  return (
    <div className="border-b border-blue-200 bg-uli-green-pale">
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-2 px-6 py-2 text-sm text-uli-charcoal">
        <p>
          <span className="font-bold">{name}</span>
          <span className="text-uli-slate"> {'\u00B7'} a local network of the Urban Land Institute</span>
        </p>
        <a href={ctx.globalUrl} className="font-bold text-blue-800 underline-offset-2 hover:underline">
          {'\u2190'} ULI Global
        </a>
      </div>
    </div>
  );
}
