# Jackson Hewitt Demo – Content Readiness Review

Synthesis of a review of the Jackson Hewitt demo site against the Sandler demo agenda
(segments A–E). It records what is actually published in the CMS, where the site falls
short of what each segment needs, and what to fix before showing it to Jackson Hewitt (JH).

> **Provenance.** This summarises a review pasted in from another working session; it has not
> been independently re-checked against the CMS. Items marked **Verify** should be confirmed
> before they are relied on or said out loud in the demo.

## Scope and corrections

- The review covers **only the seven pages published in the CMS**. Earlier observations that
  came from the internal `/demo` page (presenter notes, tax-block figures, the $3,500 and
  $4,000 Refund Advance amounts, "Opal" labels) were **withdrawn**: `/demo` is a mock-up and
  not published content, so it is not evidence of what the site says.
- Two earlier claims were corrected:
  - **Refund Advance amounts:** published pages consistently say "$300 to $1,500". The
    inconsistency was only ever on `/demo`.
  - **Article count:** the Filing Your Taxes page has **23** article teasers, not 22.

## What the published pages contain

| Page | State |
|---|---|
| Home | Full content. Refund Advance hero ($1,500, starts Dec 10) |
| File Taxes Online | Full content |
| Refund Advance | Full content, dated Dec 10 to Jan 31, 2027 |
| Filing Your Taxes | 23 article teasers in 6 groups, dated Nov 2025 to Jan 2026 |
| Ways to File, Tax Help, Tax Tips & Topics | Empty: a heading and a blank container |

The Refund Advance finance-charge maths holds up: each example equals
amount × 35.99% × 66/365 ($19.52, $32.54, $65.08, $97.62).

## Readiness by demo segment

| Segment | What is real | Gap |
|---|---|---|
| **A · Seasonal refresh** | The season schedule on Refund Advance; 23 teasers from last season (e.g. "Key filing deadlines this season") | No tax figures anywhere, so there are no stale thresholds for the tool to find. Articles are teasers in a single block and every link is `#` |
| **B · Hygiene** | See "Real finds" below | Nav and footer are front-end code (`lib/siteConfig.ts`), not CMS content, so don't promise they can be edited by the tool. No real 404s, only `#` placeholders |
| **C · Categorize and hubs** | The six groupings exist as headings; two hub pages are empty and ready to fill | No category property and no article items to hold one; no related-articles block |
| **D · Experimentation** | The homepage hero is a clean test candidate | No variations are set up |
| **E · Personalization map** | None needed | None |

**Bottom line:** segments A–C need seed content before the demo; D needs variations created.

## Real finds worth using in the demo

- **®/™ inconsistency.** "Lifetime Accuracy Guarantee®" carries the mark in the homepage card
  but not in the disclosure text. The same guarantee also appears as "Biggest Refund,
  Guaranteed", "Maximum Refund Guarantee" and "100% Accuracy Guarantees". Only apply marks from
  a list of registered terms supplied by the JH contact (Dana), and **verify** JH's current
  official names first.
- **Duplicate SEO text.** All seven pages share one meta description, and the homepage title
  reads "jacksonhewitt | Jackson Hewitt". Good SEO story, but **verify** whether meta fields are
  set per page in the CMS or at site level.
- **Season mismatch.** Refund Advance is already on the 2026–27 season while the articles are
  last season's. That is the "outdated content" narrative for segment A.
- **Dates that will go stale.** The "Coming soon" badge on Refund Advance and the "© 2026"
  footer will both be out of date soon.

## Don't click during the demo

- **Dead links:** most links are `#`. Only four go anywhere: Ways to File, Filing Your Taxes,
  File Online and Refund Advance.
- **Empty pages:** "File Your Taxes" in the main nav, plus the "Tax Help" and "Tax Tips & Topics"
  breadcrumbs, land on empty pages.
- **Dead anchor:** "Sign up for updates" on Refund Advance points to `#signup`, which doesn't exist.

## Exposure risks before sharing with JH

- **`/demo` is on the live domain** and names a JH contact in a presenter note. Take it off the
  public domain (or protect it) before sharing any link with JH.
- **The internal agenda file** (`public/Jackson Hewitt – Mark on CMS 13 Sandler Demo Agenda.html`)
  is a static file served publicly on the same domain. Anyone with the URL can load it.
  Move it out of `public/` or put it behind authentication before the site is shared.

## Recommended next steps

1. **Agenda update:** add an "on screen" column that reflects what the site supports today,
   plus a seed-first checklist.
2. **Seed content:** draft a few article bodies carrying last season's figures and the new
   season's updates, plus a small trademark list for the ®/™ demo.
   - TY2025 standard deduction: $15,750 single / $31,500 married filing jointly / $23,625 head of household.
   - TY2026 update: $16,100 / $32,200 / $24,150, cited as IRS Rev. Proc. 2025-32.
   - **Verify** all of these figures against IRS sources before they go into content.
3. **Add category data** (a category property or article items) so segment C has something to organise.
4. **Create hero variations** on the homepage for segment D.
5. **Fill or hide the empty hub pages** and replace `#` links on the paths the demo will touch.

## Open questions

- Are page meta fields editable per page in the CMS, or only at site level?
- What are JH's current registered trademark terms (the list Dana would supply)?
- Should the nav and footer be moved into the CMS for segment B? (A separate `header-footer-nav`
  branch exists on the remote, "manage the nav through cms", and has not been reviewed here.)
