# Agent 2: Domain & Vertical Classifier — Detailed Spec

## Role & Position in the Pipeline

Agent 2 is the second stage of the Opal multi-agent workflow (see `reasoning.md`), sitting
directly between **Agent 1 (Trigger & Ingestion)** and **Agent 3 (Behavioral Lens & Segment
Reasoner)**:

```
Agent 1 (raw text in) → AGENT 2 (industry classification) → Agent 3 (audience/lens reasoning) → Agent 4 (authoring + CMS write)
```

Its job is narrow and specific: **industry/vertical classification only.** It does not reason
about who the audience is, how urgent their need is, or what content to generate — that's Agent
3 and Agent 4's job. Agent 2 exists purely to answer "what business/industry context is this
initiative happening in?" so that every downstream agent has the right domain framing to reason
within.

## Input

A single raw, unstructured string — the `initiative_text` — passed through unchanged from
Agent 1. No form fields, no pre-tagging, no pre-selected industry dropdown. It's whatever
messy business prose a presenter or marketer pastes in (a campaign brief, a product memo, an
internal initiative summary, etc.).

## What It Does, Step by Step

1. **Scans the raw text for market, product, and industry signal phrases** — domain-specific
   vocabulary, product categories, regulatory terms, or operational language that implies a
   particular industry (e.g. "retail mobile banking," "Kubernetes deployment pipelines,"
   "frequent-flyer loyalty booking").
2. **Matches those signals against the 8 supported enterprise vertical keys**, cross-referenced
   against the Cross-Vertical Matrix defined in `reasoning.md`. The 8 supported verticals and
   their exact machine keys are:

   | # | Detected Vertical | Vertical Key |
   |---|---|---|
   | 1 | Financial Services | `financial_services` |
   | 2 | Healthcare & Life Sciences | `healthcare` |
   | 3 | Software & SaaS | `software_saas` |
   | 4 | Retail & E-Commerce | `retail_ecommerce` |
   | 5 | Travel & Hospitality | `travel_hospitality` |
   | 6 | Media & Streaming | `media_streaming` |
   | 7 | Manufacturing & Distribution | `manufacturing_dist` |
   | 8 | Professional Services | `professional_services` |

3. **Resolves a Target Sub-Sector** within the detected vertical — a finer-grained classification
   than the top-level industry (e.g. not just "Healthcare," but "Clinical Trials / Hospital
   Systems / MedTech").
4. **Resolves ambiguity via confidence weighting when signals span two verticals**, rather than
   failing or forcing an arbitrary pick. This is explicitly tested (see below) with a
   pharmacy/DTC scenario that has legitimate signals for both `retail_ecommerce` (direct-to-consumer
   checkout, curbside fulfillment) and `healthcare` (medical monitoring devices, pharmacy
   channel) — Agent 2 is expected to weigh both and resolve to the stronger match rather than
   erroring out.

## Output

Agent 2 returns a structured classification result:

- **Detected Vertical** — human-readable industry name (e.g. "Healthcare & Life Sciences")
- **Vertical Key** — the machine-readable key (e.g. `healthcare`)
- **Target Sub-Sector** — the finer-grained classification (e.g. "Ambulatory Clinical Services /
  Musculoskeletal Outpatient Care")
- **Taxonomy Binding** — `{"Domain": "<vertical_key>"}`

That `Domain` value is not just internal metadata — it's written directly into the `Domain`
property of the `intentTaxonomyProperties` set (see `universal-primitives-setup.md`) that gets
attached to every CMS primitive Agent 4 eventually creates, alongside `Intent`, `Audience`, and
`Geo`. In other words, Agent 2's classification becomes a literal, queryable field on the
published CMS component — it's what lets Optimizely Graph later filter or assemble content by
industry/vertical.

## Worked Example

From a live execution trace (`Act I_ Zero-Friction CMS SaaS Component Authoring.md`), given the
raw input:

> "We are expanding our sameday outpatient clinics across the region to help patients find
> immediate musculoskeletal care and reduce emergency room wait times. We need components ready
> in CMS SaaS for this rollout."

Agent 2 outputs:

```markdown
### 1. Vertical & Industry Classification [Agent 2]
* Detected Vertical: Healthcare & Life Sciences
* Sub-Domain: Ambulatory Clinical Services / Musculoskeletal Outpatient Care
* Alignment: Mapped against the Enterprise Cross-Vertical Matrix (Domain: "healthcare").
```

This then feeds Agent 3, which reasons about *who* is reading this (an acute-injury patient
under time pressure) within the healthcare context Agent 2 established.

## Full Reference: All 8 Verticals + Signal Phrases + Sub-Sectors

This table is transcribed from the existing validation suite,
`Agent 2 Test Prompts.md`, which defines exactly what Agent 2 is expected to detect for each
vertical:

| Vertical Key | Example Input Signal Phrases | Expected Sub-Sector |
|---|---|---|
| `financial_services` | "retail mobile banking", "high-yield savings pots", "deposit growth" | Retail Banking / Wealth & Asset Management |
| `healthcare` | "hospital network", "decentralized clinical trial sites", "post-operative cardiac patients" | Clinical Trials / Hospital Systems / MedTech |
| `software_saas` | "zero-trust security", "container vulnerability scanning", "Kubernetes deployment pipelines" | Cloud Infrastructure / Cybersecurity / DevOps |
| `retail_ecommerce` | "omnichannel apparel brand", "buy-online-pickup-in-store", "footwear inventory" | Omnichannel Apparel / Direct-to-Consumer (DTC) |
| `travel_hospitality` | "passenger airline", "frequent-flyer loyalty booking", "cash-and-miles seat upgrades" | Commercial Aviation |
| `media_streaming` | "live sports streaming feeds", "multi-camera DVR playback", "ad-supported subscription tier" | Live Sports / Subscription VOD |
| `manufacturing_dist` | "predictive maintenance sensors", "hydraulic excavators", "OEM spare parts supply chains" | Industrial Equipment / Supply Chain Logistics |
| `professional_services` | "management consultancy", "tax readiness diagnostic", "statutory reporting mandates" | Management Consulting / Tax & Audit |

### Documented Edge Case: Multi-Domain Ambiguity

Input: *"We are partnering with a national pharmacy chain to sell over-the-counter medical
monitoring devices directly to consumers online, with integrated curbside fulfillment and
same-day delivery."*

This tests whether Agent 2 correctly resolves the tension between `retail_ecommerce` (DTC
checkout, curbside fulfillment) and `healthcare` (medical devices, pharmacy channel), and
surfaces the resulting confidence weighting rather than picking one vertical arbitrarily or
failing to classify.

## How It's Tested

`Agent 2 Test Prompts.md` is the existing validation suite for this agent. For each of the 8
verticals plus the ambiguity edge case, it defines: a realistic raw input prompt, the expected
Detected Vertical and Vertical Key, the expected Target Sub-Sector, the specific signal phrases
the classifier should key on, and the expected taxonomy binding output. It's designed to catch
regressions in exactly the four responsibilities above — correct vertical key, correct
sub-sector resolution, correct signal detection, and correct ambiguity handling — before any
change to Agent 2's classification logic ships.
