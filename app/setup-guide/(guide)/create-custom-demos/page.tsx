import type { Metadata } from 'next';
import s from '../../setup-guide.module.css';
import Toc, { type TocItem } from '../../_components/Toc';
import { recordView } from '../../_lib/recordView';
import MarkDesktop from '../../_sections/MarkDesktop';
import Rebrand from '../../_sections/Rebrand';
import Recreate from '../../_sections/Recreate';
import CustomDemosIntro from '../../_sections/CustomDemosIntro';
import { ComingBack, EnvReference, GroundRules, Ready } from '../../_sections/Reference';
import { DEFAULT_FOLDERS } from '../../_lib/folders';
import { requireUser } from '@/lib/guide/session';

/** The side contents list: the intro's parts, then the sections below it. */
const TOC_ITEMS: TocItem[] = [
  { href: '#framework', label: 'Create Custom Demos' },
  { href: '#folders', label: 'The folders' },
  { href: '#cms', label: 'How the CMS is connected' },
  { href: '#commands', label: 'The commands you’ll use' },
  { href: '#ready', label: 'Create your demo site' },
  { href: '#before', label: 'Before you run the commands' },
  { href: '#run', label: 'Run the commands' },
  { href: '#after', label: 'After the commands have run' },
  { href: '#mark', label: 'Set up Mark Desktop' },
  { href: '#rebrand', label: 'Rebrand your demo site' },
  { href: '#recreate', label: 'Be creative: recreate pages' },
  { href: '#later', label: 'Coming back later' },
  { href: '#rules', label: 'Ground rules' },
  { href: '#envref', label: '.env reference' },
];

export const metadata: Metadata = { title: 'Create Custom Demos · Setup guide' };

/**
 * /setup-guide/create-custom-demos — a quick intro to the framework (folders, the .env link to the
 * CMS, the yarn commands) with a side contents list, then the site boxes and commands: the
 * reader tells the guide about their site and gets the two commands that create it. The guide's
 * progress state comes from the shared layout. "Coming back later" (how to reopen a site), "Ground rules" and the .env reference end the page.
 */
export default async function CreateCustomDemosPage() {
  recordView(await requireUser());

  return (
    <div className={s.wrap}>
      <Toc items={TOC_ITEMS} />
      <main className={s.main} id="start">
        <CustomDemosIntro />
        <Ready container={DEFAULT_FOLDERS.container} />
        <MarkDesktop />
        <Rebrand />
        <Recreate />
        <ComingBack />
        <GroundRules />
        <EnvReference />
      </main>
    </div>
  );
}
