'use client';

import { DEFAULT_FOLDERS } from '../_lib/folders';
import { resolveSite } from '../_lib/site';
import { Example } from './ui';
import { useGuide } from './GuideProvider';

/**
 * The demo site the reader created on this page, as it appears in "Set up Mark Desktop": its folder name and
 * where it lives on their computer. The opportunity and short name follow the boxes in "Create your demo site"
 * once they are filled in, and are the example "acme-corp" until then. The container folder is always the
 * example name (demo-sites); the page tells readers theirs is whatever they chose in Step 7.
 */
const EXAMPLE_SITE = 'acme-corp';

function useDemoSite() {
  const { site, folders } = useGuide();
  const result = resolveSite(site, folders.main);
  const opportunity = result.ok ? result.opportunity : EXAMPLE_SITE;
  const shortName = result.ok ? result.shortName : EXAMPLE_SITE;
  return { container: DEFAULT_FOLDERS.container, opportunity, folder: `opti-baseline-${shortName}` };
}

/** The demo site's folder name, for use inside a sentence: opti-baseline-acme-corp. */
export function DemoFolder() {
  return <>{useDemoSite().folder}</>;
}

/** The demo site's full location on this computer, as an example path. */
export function DemoSitePath({ kind }: { kind: 'mac' | 'native' | 'wsl' }) {
  const { container, opportunity, folder } = useDemoSite();
  const line = {
    mac: `/Users/jsmith/${container}/${opportunity}/${folder}`,
    native: `C:\\Users\\jsmith\\${container}\\${opportunity}\\${folder}`,
    wsl: `\\\\wsl.localhost\\Ubuntu\\home\\jsmith\\${container}\\${opportunity}\\${folder}`,
  }[kind];
  return <Example lines={[line]} />;
}
