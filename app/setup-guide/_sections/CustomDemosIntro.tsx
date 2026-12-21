import Link from 'next/link';
import s from '../setup-guide.module.css';
import { FolderTree } from '../_components/FolderSetup';
import { Callout, Card, cx } from '../_components/ui';
import { DEFAULT_FOLDERS } from '../_lib/folders';

/**
 * Quick intro for the "Create Custom Demos" page (/setup-guide/create-custom-demos): what the setup
 * built (a framework for custom demos made with Mark AI), a recap of the folder layout from Step 7,
 * how the CMS is connected through the .env file (Steps 9–10 and "Why the main .env matters most"),
 * and the yarn commands used along the way. It only summarises the guide and links back to it, so keep
 * it in step with PrepSteps (Step 7), SessionSteps (Step 11) and MainEnv.
 */

const COMMANDS: { cmd: string; does: string }[] = [
  { cmd: 'yarn cms:align', does: 'Compares the project with your CMS. It only reads and changes nothing. Run it to check the connection.' },
  {
    cmd: 'yarn cms:push',
    does: 'Adds the project’s content types that your CMS is missing. It only adds, and never changes or deletes. Add --dry first to preview.',
  },
  { cmd: 'yarn dev', does: 'Starts the website on your laptop so you can see it in your browser.' },
  { cmd: 'yarn site:new:local', does: 'Creates a new demo site from the main project: its CMS setup and its own folder. The site gets an address on your laptop.' },
  {
    cmd: 'yarn site:new',
    does: 'The same job, but for a site with a public web address. This guide doesn’t use it. See the note under “How the CMS is connected”.',
  },
];

export default function CustomDemosIntro() {
  return (
    <Card id="framework">
      <h2>Create Custom Demos</h2>
      <p>
        Setting up your laptop built you a <b>framework</b>: a ready-made starting point for building custom demos with{' '}
        <b>Mark AI</b>. It rests on one <b>main</b> codebase, the <code>opti-baseline</code> project the Demo Manager downloaded for you in{' '}
        <Link href="/setup-guide#s8">Step 8</Link>. You never build a customer’s demo in the main project. You create a
        new demo site from it, so each demo gets its own folder and its own settings.
      </p>

      <h3 id="folders">The folders</h3>
      <p>
        Everything lives in one folder for all your demo work. The main project sits in its own folder inside it, and
        every demo site is created <b>next to it</b>, not inside it:
      </p>
      <FolderTree names={DEFAULT_FOLDERS} />
      <Callout kind="tip" title="Your folder names may be different">
        <code>{DEFAULT_FOLDERS.container}</code> and <code>{DEFAULT_FOLDERS.main}</code> are only examples. On your
        laptop, those folders have <b>whatever names you chose in <Link href="/setup-guide#s7">Step 7</Link></b>. Use
        your own names wherever you see these ones.
      </Callout>
      <p>
        <b>
          <code>{DEFAULT_FOLDERS.main}</code>
        </b>{' '}
        holds the main project. Leave it alone as the clean starting point. Each demo site you create gets its own folder
        in <b>
          <code>{DEFAULT_FOLDERS.container}</code>
        </b>
        , and that’s where you work on it.
      </p>

      <h3 id="cms">How the CMS is connected</h3>
      <p>
        The link to your Optimizely CMS (SaaS) is the <code>.env</code> file the Demo Manager made for you in{' '}
        <Link href="/setup-guide#s9">Step 9</Link>. It holds your CMS keys
        and the two IDs that say <b>where in the CMS</b> your content lives. The <code>.env</code> in the main folder is
        the <b>parent of every demo site</b>: if it’s right, every new site starts right.
      </p>
      <div className={s.flow}>
        <div className={cx(s.flowBox, s.flowStart)}>
          <b>1 · The main .env</b>
          CMS keys and where the CMS content lives.
        </div>
        <span className={s.flowArrow} aria-hidden="true">
          →
        </span>
        <div className={s.flowBox}>
          <b>2 · yarn site:new:local</b>
          Reads that file. Run it from the main folder.
        </div>
        <span className={s.flowArrow} aria-hidden="true">
          →
        </span>
        <div className={s.flowOut}>
          <div className={s.flowBox}>
            <b>3 · In the CMS</b>A start page, an asset folder and an application for the new site.
          </div>
          <div className={s.flowBox}>
            <b>4 · On your laptop</b>A folder for the site, with its own .env.
          </div>
        </div>
      </div>
      <Callout kind="tip" title="There is also yarn site:new">
        <code>yarn site:new</code> does the same job as <code>yarn site:new:local</code>, but the application it sets up in
        the CMS gets a <b>public web address</b>. It builds that address from the <code>DEPLOYED_URL</code> line in the
        main <code>.env</code> (for example <code>acme.</code> plus that line’s domain), and also registers your laptop’s
        address for the CMS preview. Nothing is deployed, and registering an address in the CMS doesn’t make it work: the
        hosting for it is a separate step. <code>yarn site:new:local</code> ignores <code>DEPLOYED_URL</code> and uses{' '}
        <code>http://localhost:</code> and your site’s port instead, so this guide uses that one.
      </Callout>
      <p>
        The full story is in <Link href="/setup-guide/manual-setup#mainenv">Why the main .env matters most</Link>. Treat the file like
        a password and never share it.
      </p>

      <h3 id="commands">The commands you’ll use</h3>
      <p>
        You run these in VS Code’s terminal with <code>yarn</code>, the tool that runs the project’s scripts. You met the
        first three in <Link href="/setup-guide#s10">Step 10</Link>, where the Demo Manager ran them for you.
      </p>
      <table>
        <thead>
          <tr>
            <th>Command</th>
            <th>What it does</th>
          </tr>
        </thead>
        <tbody>
          {COMMANDS.map(({ cmd, does }) => (
            <tr key={cmd}>
              <td>
                <code>{cmd}</code>
              </td>
              <td>{does}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Callout kind="tip" title="Ready to make your first demo?">
        Fill in the boxes below. Your two <code>yarn site:new:local</code> commands appear, ready to copy.
      </Callout>
    </Card>
  );
}
