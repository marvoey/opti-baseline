# Agent 4: Governed Primitive Author / Page Builder — Detailed Spec

## Role & Position in the Pipeline

Agent 4 is the fourth and final stage of the Opal multi-agent workflow (see `reasoning.md`),
consuming Agent 3's output directly:

```
Agent 3 (Intent Taxonomy Contract) → AGENT 4 (authoring + governed CMS write) → done
```

It's the only agent in the pipeline that produces user-facing content and the only one that
touches CMS SaaS. It bundles three distinct responsibilities into one stage: concept generation,
brand-governed copywriting, and the (confirmation-gated) CMS write itself. No file in this corpus
splits these into separate agents — this bundling is Agent 4's documented design as-is.

## Input

- The Intent Taxonomy Contract from Agent 3: `Intent`, `Audience`, `Domain`, `Geo`.
- Agent 2's Detected Vertical / Sub-Sector, for industry-appropriate language and terminology.
- The original raw `initiative_text`, for concrete details Agent 4 pulls into the actual copy
  (e.g. "on-site digital X-ray," "no referral needed") rather than generic boilerplate.

## What It Does, Step by Step

1. **Synthesizes 2–3 structured component concepts** tailored to the target segment, choosing
   from the **5 Universal Primitives** defined in `universal-primitives-setup.md` and made
   placeable in Visual Builder via `visual-builder-layout-architecture.md`'s composition model:

   | Primitive | Content type key | Purpose |
   |---|---|---|
   | Prose | `RichTextBlock` | Editorial narrative and formatted prose |
   | Card | `CardBlock` | Self-contained micro-container for modular grids |
   | Action | `ActionBlock` | Call-to-action / conversion trigger |
   | Media | `MediaBlock` | Visual asset container |
   | Wayfinding | `WayfindingBlock` | Step indicators, breadcrumbs, progressive disclosure |

   All 5 share `baseType: '_component'` and `compositionBehaviors: ['elementEnabled',
   'sectionEnabled']`, which is what makes them droppable into Visual Builder section/row/column
   slots rather than requiring a bespoke layout schema.

2. **Selects the highest-impact concept** from the 2–3 it generated and marks it as the
   recommendation — in the documented example, Agent 4 evaluates a deliberative directory card, a
   high-urgency triage card, and a wayfinding decision navigator, then recommends the high-urgency
   card because it matches Agent 3's primary leverage lens.

3. **Formats the copy strictly against brand voice rules and length thresholds** (100–200 words)
   as part of generation — this happens inline with authoring, not as a separate review step
   afterward.

4. **Writes the taxonomy contract onto the component's properties** — the `Intent`, `Audience`,
   `Domain`, and `Geo` values Agent 3 produced are set directly on the new content item's
   `intentTaxonomyProperties` fields (`cms/shared.ts`). This is what later lets Optimizely Graph
   query components deterministically by targeting criteria, e.g.:

   ```graphql
   CardPrimitiveBlock(where: { Intent: { eq: $intent }, Audience: { eq: $audience }, Domain: { eq: $domain } })
   ```

   (see `visual-builder-layout-architecture.md`'s Intent-Driven Assembly query pattern).

5. **Writes to CMS SaaS via REST API — gated behind explicit user confirmation before the push
   executes.** This is a real, documented safety behavior, not just a courtesy: per
   `zesty-bubbling-grove.md`, pushing schema/content changes to CMS SaaS is treated as "a
   separate, explicitly-confirmed step — not run automatically." The actual push tooling is
   `npm run cms:push` / `npm run cms:push:all`, with `npm run cms:check` available first as a
   **read-only** diff against the live CMS instance (flagging what's new vs. changed) before
   anything is written. Both commands perform a real OAuth `client_credentials` write against a
   shared, live CMS SaaS instance using credentials from `.env` — which is exactly why the
   confirmation gate exists.

6. **Returns a verification link and Visual Builder preview state** once the write is confirmed
   and executed, so the result can be inspected and placed into an experience immediately.

## Output

The fully authored component — every field populated, not a template — tagged with the Intent
Taxonomy Contract, plus a CMS status confirmation and a deep link into CMS SaaS / Visual Builder.

## Worked Example

Continuing the same execution trace (`Act I_ Zero-Friction CMS SaaS Component Authoring.md`),
given Agent 3's healthcare/high-urgency taxonomy contract:

```markdown
### 3. Component Concepts & Governed Generation [Agent 4]
I evaluated 3 potential component concepts across our 5 Universal Primitives:
1. Concept A (Deliberative): Orthopedic Specialist Directory (CardPrimitiveBlock - Physician credentials).
2. Concept B (High-Urgency - RECOMMENDED): Walk-In Clinic & Urgent Triage Card (CardPrimitiveBlock).
3. Concept C (Wayfinding): ER vs. Urgent Care Decision Navigator (WayfindingPrimitiveBlock).

Generating Recommended Component: CardPrimitiveBlock (Concept B)

* Heading: "Sameday Orthopedic Urgent Care"
* SubHeading / Eyebrow: "Walk-In Clinic & Rapid Triage"
* Body: "<p>Skip the emergency room wait. Board-certified orthopedic specialists available
  immediately for sprains, fractures, and acute sports injuries with on-site digital X-ray.</p>"
* Badges: ["Zero Wait Time", "On-Site X-Ray", "No Referral Needed"]
* CardLink:
  * text: "View Live Wait Times & Check In"
  * url: "/clinics/sameday-ortho"
* Bound Taxonomy: Intent: "transact" | Audience: "high_urgency" | Domain: "healthcare" | Geo: "regional"

### 4. CMS SaaS Direct API Execution
* Status: Successfully committed to CMS SaaS repository
* Content Type: CardPrimitiveBlock (_component)
* Folder Path: Sites/Global/Shared Blocks/Cards/sameday-orthopedic-urgent-care
* Preview Action: [Open in CMS SaaS / Visual Builder]
```

## How It's Tested / Verified

There's no dedicated Agent 4 test-prompt suite in this corpus. Verification instead happens at
the CMS/schema level, per `universal-primitives-setup.md` and `zesty-bubbling-grove.md`:

1. `npx tsc --noEmit` and `npm run lint` — type-check the generated content type / component code.
2. `npm run cms:check` — read-only diff against the live CMS instance; confirms what Agent 4's
   output would add or change before anything is pushed.
3. After a confirmed `npm run cms:push` (or `cms:push:all`), manually verify in the CMS SaaS Admin
   UI → Content Types: the new component has `baseType: '_component'`, "Available for composition
   in Visual Builder" is active, and the `Intent`, `Audience`, `Domain`, and `Geo` taxonomy
   properties are present and populated with Agent 3's values.
