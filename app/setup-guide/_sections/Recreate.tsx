import s from '../setup-guide.module.css';
import { Callout, Card, Cmd, Example, Help } from '../_components/ui';
import RecreatePrompts from '../_components/RecreatePrompts';

/**
 * Be creative, on the Create Custom Demos page after "Rebrand your demo site": the reader asks Mark to recreate
 * the pages of a customer's website as CMS blocks (content types plus the components that show them), then to
 * build the pages from them. The prompts and the project rules they rely on are in RecreatePrompts.tsx.
 *
 * Mark can read and edit files in the workspace but cannot run commands, so the yarn commands here are for the
 * reader. On a demo site (not main) `yarn cms:push` needs no --allow-main.
 */

/** What usually comes out of each kind of page, to help the reader pick a page and judge Mark's block list. */
const PAGE_IDEAS: { page: string; blocks: string }[] = [
  { page: 'Home page', blocks: 'hero banner, feature cards, logo wall, testimonial, call-to-action strip' },
  { page: 'Pricing', blocks: 'plan comparison, FAQ, call-to-action strip' },
  { page: 'Product or service page', blocks: 'hero banner, text next to an image, feature list, customer quote' },
  { page: 'Article or blog post', blocks: 'article header, rich text, pull quote, author box, related articles' },
  { page: 'About us', blocks: 'story text, key numbers, team grid, timeline' },
  { page: 'Contact or store finder', blocks: 'contact details, opening hours, map, form intro' },
];

function AddBlocksToCms() {
  return (
    <>
      <h3>Add the new blocks to your CMS</h3>
      <p>
        Mark has changed files in your demo site, but your CMS doesn’t know about the new blocks yet. Mark can’t run
        commands, so you do this part. In VS Code, open the terminal on your demo site (see{' '}
        <a href="#mark">Set up Mark Desktop</a>, part b) and run these commands, one at a time. First a preview:
      </p>
      <Cmd c="yarn cms:push --dry" what="Lists the content types your CMS is missing. Changes nothing." />
      <p>
        The list should show <b>exactly the blocks Mark just built</b>, each starting with your prefix. If it shows
        something else, stop and ask your facilitator. Then add them for real:
      </p>
      <Cmd
        c="yarn cms:push"
        what="Adds the new blocks to your CMS. It only adds what is missing, so it never changes or deletes anything that’s already there."
      />
      <p>
        The <b>Page</b> content type is already in your CMS, so it doesn’t know yet that it may now hold your new blocks.
        This command adds them to its list. It never takes anything away:
      </p>
      <Cmd c="yarn cms:align --fix-allowed" what="Lets Page accept the new blocks. It only adds to the list of accepted blocks." />
      <p>Finally, check that everything matches:</p>
      <Cmd c="yarn cms:align" what="Compares the project with your CMS. It only reads, and changes nothing." />
      <Example
        label="Simplified example. Don’t type this."
        lines={[
          '  ✓ Page                           in sync',
          '  ✓ AcmHeroBanner                  in sync',
          '  ✓ AcmFeatureCards                in sync',
          '',
          '  3 in sync · 0 missing · 0 drift · 0 lint error(s) · 0 lint warning(s)',
        ]}
      />
      <p>
        If it shows errors instead, don’t worry: see <i>The check shows errors</i> at the end of this section. Mark can
        fix them.
      </p>
    </>
  );
}

export default function Recreate() {
  return (
    <Card id="recreate">
      <h2>Be creative: recreate a website’s pages as blocks</h2>
      <div className={s.meta}>About 30 min for your first page</div>
      <p>
        Now the fun part. A customer demo is far more convincing when it looks like <i>their</i> pages. Instead of building
        each page by hand, you can ask Mark to study a page of the customer’s website, turn its sections into reusable{' '}
        <b>blocks</b>, and build the page from them.
      </p>
      <p>
        A <b>block</b> is a building piece an editor adds to a page in the CMS, such as a banner, a row of cards or a FAQ.
        Each block has its own <b>fields</b> the editor fills in: a heading, some text, an image, a button. The recipe for
        a block, which fields it has and how it looks, is called a <b>content type</b>. Mark writes that recipe for you.
        Once the blocks exist, you can build many pages from them, and so can anyone who edits the demo later.
      </p>

      <h3>How it works</h3>
      <ol>
        <li>
          <b>Mark looks</b> at one page and proposes a list of blocks. Nothing changes yet.
        </li>
        <li>
          <b>Mark builds</b> the blocks in your demo site’s files.
        </li>
        <li>
          <b>You add the blocks to your CMS</b> with a few commands.
        </li>
        <li>
          <b>Mark creates the page</b> from the blocks and fills it with the real content.
        </li>
        <li>
          <b>Repeat</b> for the next page. Mark reuses the blocks it has and only makes new ones when it has to.
        </li>
      </ol>

      <h3>Pick a page to start with</h3>
      <p>
        Start with <b>one page</b>. The home page is the usual choice. Here is what typically comes out of each kind of
        page, which helps you judge the list Mark proposes:
      </p>
      <ul>
        {PAGE_IDEAS.map((i) => (
          <li key={i.page}>
            <b>{i.page}:</b> {i.blocks}
          </li>
        ))}
      </ul>

      <Callout kind="warn" title="For demos only">
        These pages are for showing the CMS to the customer, not for publishing. Don’t put the demo site on the public
        internet as if it were the customer’s real website. The text and images belong to the customer, so only use them
        for the demo, and ask your facilitator if you’re unsure.
      </Callout>
      <Callout kind="tip" title="Before you start">
        Check that Mark Desktop has your demo site’s folder in <b>Workspaces</b> and your CMS instance chosen at the top
        right (both from <a href="#mark">Set up Mark Desktop</a>). Paste the prompts into the chat box one at a time, in
        order, and read Mark’s answer before the next one. If you don’t like something, tell Mark: <i>“Undo that last
        change.”</i>
      </Callout>

      <RecreatePrompts
        afterCheck={<AddBlocksToCms />}
        beforeIdeas={
          <>
            <h3>Make it your own</h3>
            <p>
              Once a page works, these prompts are where it gets creative. They are all optional, and you can run them in
              any order.
            </p>
          </>
        }
      />

      <h3>If something goes wrong</h3>
      <Help q="Mark proposes far too many blocks">
        Tell Mark: <i>“That is too many. Merge blocks that look alike into one block with options, and give me a list of
        at most 6.”</i> Fewer, more flexible blocks are easier to use and make a better demo.
      </Help>
      <Help q="The website looks different from what Mark builds">
        Mark builds an approximation, not a copy. Describe what to fix, for example <i>“The banner is too tall, and the
        cards should have three columns on a laptop and one on a phone.”</i> Then look at the page on your laptop with{' '}
        <code>yarn dev</code>. If the colours and fonts are off, run the prompts in{' '}
        <a href="#rebrand">Rebrand your demo site</a> first: the blocks then pick up the brand automatically.
      </Help>
      <Help q="The check shows errors">
        Copy everything <code>yarn cms:align</code> printed, paste it into Mark’s chat box and add this:{' '}
        <i>“Here is the output of yarn cms:align. Explain in plain words what it means, then fix the files in this
        project. Do not change anything in the CMS.”</i> Then run the commands again. If it says <b>DRIFT</b> on Page
        and mentions the accepted blocks, <code>yarn cms:align --fix-allowed</code> fixes it.
      </Help>
      <Help q="I can’t find my new blocks when I edit the page in the CMS">
        The CMS only offers a block if all three of these are done: the block was added with <code>yarn cms:push</code>,
        the Page was updated with <code>yarn cms:align --fix-allowed</code>, and Mark added the block to the accepted blocks
        in <code>cms/Page.tsx</code>. Run <code>yarn cms:align</code>: it says which one is missing.
      </Help>
      <Help q="Mark can’t open the page, or only sees part of it">
        Some websites block automated visitors or load their content in a way Mark can’t see. Open the page yourself,
        select all the text (<kbd>Ctrl</kbd> <kbd>A</kbd> on Windows, <kbd>Cmd ⌘</kbd> <kbd>A</kbd> on a Mac), copy it,
        and paste it into Mark’s chat together with a short description of the layout: what comes first, what comes
        next, and where the pictures are. Mark can plan the blocks from that.
      </Help>
    </Card>
  );
}
