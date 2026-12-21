'use client';

import { useGuide } from './GuideProvider';
import { resolveSite, typeKeyPrefix } from '../_lib/site';

/**
 * "After the commands have run": what `yarn site:new:local` did, in plain words, with the reader's own
 * site name, folder and prefix once they have filled in the boxes. Keep in step with scripts/site-new.mjs
 * (its header lists the steps) and with "Why the main .env matters most".
 * `container` replaces the reader's own container folder name, as in SiteCommands.
 */
export default function WhatHappened({ container }: { container?: string }) {
  const { site, folders } = useGuide();
  const result = resolveSite(site, folders.main);
  const name = result.ok ? result.name : 'your site name';
  const prefix = result.ok ? typeKeyPrefix(result.prefix) : 'Acm';
  const shortName = result.ok ? result.shortName : 'your-short-name';
  const path = result.ok
    ? `${container ?? folders.container}/${result.opportunity}/opti-baseline-${shortName}`
    : 'your new site’s folder';

  return (
    <>
      <p>
        The second command did two things: it set up your site in the CMS, and it made a copy of the project on your
        laptop for that site. Here is exactly what it did.
      </p>

      <h3>In your CMS</h3>
      <ul>
        <li>
          <b>A start page</b> called <b>{name}</b>. It’s an empty page, published, placed inside the top of your CMS’s page
          tree (the <code>HOME_PAGE_CONTENT_ID</code> line in your main <code>.env</code>).
        </li>
        <li>
          <b>An asset folder</b> called <b>{name}</b>, for the site’s shared blocks and media. It’s placed inside the top of
          your CMS’s assets (the <code>ASSET_BASE_FOLDER_ID</code> line).
        </li>
        <li>
          <b>An application</b>, which is the CMS’s record of one website. It has one address, on your own laptop:{' '}
          <code>http://localhost:</code> and the first free port number from 3035, such as <code>http://localhost:3035</code>.
          Its start page is the page above. It is not made the CMS’s default application, so your other sites are not
          affected.
        </li>
      </ul>

      <h3>On your laptop</h3>
      <ul>
        <li>
          <b>A new folder</b> at <code>{path}</code>. It’s a copy of the main project on its own branch, called{' '}
          <code>{shortName}</code>. A branch keeps your changes separate, so nothing you do in this folder changes the main
          project.
        </li>
        <li>
          <b>Its own <code>.env</code> file</b>, written for you. It copies your CMS keys from the main <code>.env</code>,
          points the two IDs at your new start page and asset folder, and adds your site name, short name, the prefix{' '}
          <code>{prefix}</code>, the port number, and a new random token.
        </li>
        <li>
          <b>The project’s packages</b>, installed in the new folder, as the manager did for the base project in Step 10, so the site is ready to run.
        </li>
      </ul>

      <h3>What it did not do</h3>
      <ul>
        <li>
          It did <b>not</b> put anything on the internet. The only address registered in the CMS is on your own laptop, and
          nothing was deployed.
        </li>
        <li>
          It did <b>not</b> change the main project, and nothing was committed.
        </li>
        <li>
          It did <b>not</b> add content types. It only checked that no existing content type starts with{' '}
          <code>{prefix}</code>, so your site’s own types can use it later, for example <code>{prefix}HeroBlock</code>.
        </li>
      </ul>
    </>
  );
}
