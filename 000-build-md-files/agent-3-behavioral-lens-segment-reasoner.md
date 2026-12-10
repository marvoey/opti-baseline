# Agent 3: Behavioral Lens & Segment Reasoner — Detailed Spec

## Role & Position in the Pipeline

Agent 3 is the third stage of the Opal multi-agent workflow (see `reasoning.md`), sitting
between **Agent 2 (Domain & Vertical Classifier)** and **Agent 4 (Governed Primitive Author /
Page Builder)**:

```
Agent 2 (industry classification) → AGENT 3 (audience/lens reasoning) → Agent 4 (authoring + CMS write)
```

Where Agent 2 answers "what industry is this?", Agent 3 answers the much harder question: "who,
specifically, is this content for, and what mental/emotional state are they in right now?" It's
the agent responsible for translating a vague notion of "our customers" into a concrete,
structured targeting profile that Agent 4 can actually design content around.

## Input

- The same raw `initiative_text` Agent 2 received.
- Agent 2's classification output — Vertical Key, Detected Vertical, and Target Sub-Sector — as
  context, so lens reasoning happens inside the correct industry frame (a "high-urgency" signal
  means something different in Healthcare than it does in Media & Streaming).

## What It Does, Step by Step

1. **Evaluates the text against all 4 Universal Lenses** defined in `reasoning.md`:

   | Lens | What it captures | Spectrum |
   |---|---|---|
   | 1. Lifecycle Stage | Where the visitor is in their journey | `explore → evaluate → transact → compliance` |
   | 2. Decision Persona | Who is actually reading this | e.g. Patient/Family vs. Referring Physician |
   | 3. Buyer Velocity | How much time pressure they're under | High-urgency/crisis vs. deliberative researcher |
   | 4. Relationship | Whether they're known to the business | Anonymous guest vs. authenticated member |

   For each lens it doesn't just pick a generic default — it derives a lens-specific value from
   the actual initiative text (e.g. "post-operative cardiac patients" implies something different
   on the Velocity lens than "quarterly software evaluation" would).

2. **Identifies the primary friction point** — of the 4 lenses evaluated, Agent 3 designates one
   as the **PRIMARY LEVERAGE LENS**: the single dimension that should actually drive the content
   strategy for this initiative. In the documented healthcare example, Lifecycle, Persona, and
   Relationship are all evaluated, but **Lens 3 (Buyer Velocity — High-Urgency)** is flagged as
   primary, because an acute-injury patient's dominant characteristic is time pressure, not their
   place in a research journey.

3. **Determines secondary persona/stage considerations** — the non-primary lenses aren't
   discarded; they're evaluated and recorded (e.g. "Patient / Family Caregiver vs. Referring
   Physician" as the Persona split), but they inform nuance rather than the headline strategy.

4. **Writes a Strategic Deduction** — a short natural-language paragraph explaining *why* the
   primary lens matters and what it implies for content, e.g. concluding that generic brand prose
   would cause high bounce rates for a distressed, time-pressured visitor, and that the real
   requirement is instant friction reduction (live wait times, booking, confirmation).

5. **Formulates the Intent Taxonomy Contract** — the structured output that Agent 4 consumes
   directly:
   - `Intent` — derived from the Lifecycle Stage lens (e.g. `"transact"`)
   - `Audience` — a single synthesized tag representing the primary-lens finding (e.g.
     `"high_urgency"`, drawn from whichever lens was flagged as primary — in the example this is
     the Velocity lens's value, not a literal blend of all three non-Lifecycle lenses)
   - `Domain` — carried forward unchanged from Agent 2's classification (e.g. `"healthcare"`)
   - `Geo` — **not derived from any of the 4 lenses.** It's a standalone taxonomy property
     (region/locale) defined independently in `universal-primitives-setup.md`'s content schema;
     Agent 3 attaches it alongside the lens-derived fields rather than reasoning it out of the
     behavioral lenses.

## Output

A structured lens evaluation (all 4 lenses assessed, one marked primary), a prose Strategic
Deduction, and the finished Intent Taxonomy Contract object — the only piece of this output
Agent 4 strictly requires to start authoring.

## Worked Example

From the same live execution trace as the Agent 2 example (`Act I_ Zero-Friction CMS SaaS
Component Authoring.md`), given the outpatient-clinic initiative already classified by Agent 2 as
Healthcare & Life Sciences:

```markdown
### 2. Strategic Audience Lens Evaluation [Agent 3]
* Evaluated Lenses:
  * Lens 1 (Lifecycle): Post-discovery consideration (evaluate).
  * Lens 2 (Persona): Patient / Family Caregiver vs. Referring Physician.
  * Lens 3 (Buyer Velocity): PRIMARY LEVERAGE LENS — High-Urgency / Acute Need.
  * Lens 4 (Relationship): Anonymous Guest looking for immediate physical triage.
* Strategic Deduction:
  > "A patient with an acute musculoskeletal injury is experiencing physical distress and high
  > cognitive friction. Deliberative brand prose or generic hospital overviews will trigger high
  > bounce rates. The primary requirement is instant friction reduction: live wait times, walk-in
  > confirmation, and rapid booking."
* Inferred Taxonomy Contract:
  * Intent: "transact" (Immediate action / check-in)
  * Audience: "high_urgency" (Acute need)
  * Domain: "healthcare"
  * Geo: "regional"
```

Note that the Lifecycle lens here actually resolved to `evaluate`, not the Intent value
`"transact"` written into the contract — Agent 3's `Intent` field reflects the *action* the
content should drive the visitor toward next (checking in immediately), which in this case is one
stage further along than where Lens 1 assessed the visitor currently sitting. The taxonomy
contract is a forward-looking targeting instruction for Agent 4, not a literal restatement of the
raw lens readings.

## How It's Tested

Unlike Agent 2, there is currently no dedicated test-prompt suite for Agent 3 in this corpus (no
`Agent 3 Test Prompts.md` exists alongside `Agent 2 Test Prompts.md`). The only documented
validation today is the single worked example embedded in the Act I demo script above. A
follow-on test suite for Agent 3 would need to cover: correct per-lens value derivation, correct
selection of the primary leverage lens across different initiative types, and correct synthesis
of the 4 lens readings down into a single `Audience` taxonomy value — mirroring the structure
`Agent 2 Test Prompts.md` already uses for vertical classification.
