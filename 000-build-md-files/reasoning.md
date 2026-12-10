### The 4 Distinct Universal Lenses
```
┌───────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                    THE 4 UNIVERSAL AUDIENCE LENSES                                    │
├──────────────────────────┬───────────────────────────────────────────────┼────────────────────────────┤
│ Lens 1: Lifecycle Stage  │ Explore → Evaluate → Transact → Compliance    │ Universal across all sites │
├──────────────────────────┼───────────────────────────────────────────────┼────────────────────────────┤
│ Lens 2: Decision Persona │ Executive vs. Practitioner                    │ Who is reading? (Lens/POV) │
├──────────────────────────┼───────────────────────────────────────────────┼────────────────────────────┤
│ Lens 3: Buyer Velocity   │ High-Urgency vs. Deliberative                 │ How fast must they decide? │
├──────────────────────────┼───────────────────────────────────────────────┼────────────────────────────┤
│ Lens 4: Relationship     │ Anonymous Guest vs. Known Member              │ Are they logged in/known?  │
└──────────────────────────┴───────────────────────────────────────────────┴────────────────────────────┘
```

* **Lens 1: Customer Lifecycle Stage (`explore` → `evaluate` → `transact` → `compliance`):** Focuses on where the visitor is in their journey (unaware stranger vs. active evaluator vs. paying customer vs. post-purchase/regulatory obligation).
* **Lens 2: Decision-Maker Persona (Role / Perspective):** Focuses on WHO is reading (Executive outcome/ROI vs. Practitioner architecture/spec vs. Procurement SLA/price).
* **Lens 3: Buyer Velocity & Urgency (Pace of Decision):** Focuses on TIME and COGNITIVE LOAD (Immediate emergency/crisis need vs. Deliberative, multi-tab researcher).
* **Lens 4: Relationship & Access Gate (Known vs. Unknown):** Focuses on ACCOUNT STATE (Public anonymous guest vs. Cookied prospect vs. Authenticated member who must never see top-of-funnel pitch clutter).

> **Note on `Geo`:** The Intent Taxonomy Contract (see Agent 3 below) also carries a `Geo` field (region/locale). This is a standalone content property — not derived from any of the 4 lenses above — as defined in `universal-primitives-setup.md`'s content schema.

---

### Cross-Vertical Matrix: How All 4 Lenses Map Across the 8 Target Industries

| Industry / Vertical | Lens 1: Lifecycle (`Intent`) | Lens 2: Decision Persona (`Audience`) | Lens 3: Buyer Velocity (`Audience`) | Lens 4: Relationship (`Audience`) |
|---|---|---|---|---|
| **Financial Services**<br>• Retail Banking<br>• Insurance<br>• Asset Management | • Rates → Apply<br>• Coverage → Quote<br>• Yields → Prospectus | • Retail Consumer vs. Family Office CFO<br>• Policyholder vs. Risk Officer<br>• Retail Investor vs. Institutional LP | • Fraud Alert / Card Lock vs. Mortgage Research<br>• Post-Accident Claim vs. Policy Shopping<br>• Margin Call / Market Drop vs. Fund Due Diligence | Public Visitor vs. Authenticated Online Banking / Policyholder |
| **Healthcare** | Symptom → Specialist → Book Appointment | Patient / Family vs. Clinical Physician / Medical Staff | ER / Urgent Care Booking vs. Treatment & Research Exploration | Guest Visitor vs. Authenticated Patient Portal |
| **Software / SaaS** | Product Intro → Architecture → Trial / Demo | CIO / Business Sponsor vs. Lead Developer / DevOps Engineer | Live Outage / Status Alert vs. Quarterly Software Evaluation | Website Visitor vs. Authenticated Workspace Admin |
| **Retail / E-Com** | Trend Discovery → Specs / Reviews → Add to Cart | Everyday Shopper vs. Professional / Bulk B2B Buyer | Flash Sale / In-Store Pickup vs. Multi-Brand Comparison | Anonymous Browser vs. VIP Loyalty Member |
| **Airlines / Travel** | Destination Guide → Cabin Compare → Book Flight | Leisure Vacationer vs. Corporate Travel Manager | Gate Change / Rebook Cancelled vs. Planning Trip Next Summer | Non-Member vs. Frequent Flyer / Elite Tier Member |
| **Media / Streaming** | Catalog Browse → Subscription Tier → Subscribe | Casual Viewer vs. Household Account Controller | Breaking Live Stream vs. Weekend Binge Browsing | Free Trial Visitor vs. Paid Premium Subscriber |
| **M&D (Mfg & Dist)** | Parts Catalog → CAD / Engineering Specs → RFQ | VP of Supply Chain vs. Maintenance Engineer on Shop Floor | Assembly Line Down (Emergency Part) vs. Annual Contract RFQ | Anonymous Public vs. Contracted B2B Distributor |
| **Professional Services**| Thought Leadership → Credentials → Engagement | CEO / Board Member vs. Internal Legal / Project Lead | Cyber Incident / Regulatory Crisis vs. Planned Strategic Review | Inbound Inquiry vs. Retained Enterprise Client |

---

### The Autonomous Multi-Agent Reasoning Architecture

In Opal, this workflow is executed by chaining specialized agents or letting a single orchestrator invoke sub-agents:

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│                         OPAL MULTI-AGENT WORKFLOW ORCHESTRATION                          │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ AGENT 1: Trigger & Ingestion                                                         │ │
│ │ • Presenter pastes raw, unformatted initiative / brief into Opal Chat                │ │
│ │ • Ingests raw, unstructured business context as the pipeline's entry point           │ │
│ └──────────────────────────────────────────────────────────────────────────────────────┘ │
│                                          │                                               │
│                                          ▼                                               │
│ ┌──────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ AGENT 2: Domain & Vertical Classifier                                                │ │
│ │ • Analyzes raw text for market, product, and industry signals                        │ │
│ │ • Matches against the 8 core enterprise verticals in the Matrix                      │ │
│ │ • Outputs: Primary Domain + Sub-Sector (e.g. Healthcare > Ambulatory Care)           │ │
│ └──────────────────────────────────────────────────────────────────────────────────────┘ │
│                                          │                                               │
│                                          ▼                                               │
│ ┌──────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ AGENT 3: Behavioral Lens & Segment Reasoner                                          │ │
│ │ • Evaluates text against the 4 Universal Lenses: Lifecycle, Persona, Velocity, Rel.  │ │
│ │ • Identifies the primary friction point & target customer mindset                    │ │
│ │ • Determines secondary persona/stage considerations                                  │ │
│ │ • Formulates Intent Taxonomy Contract: Intent, Audience, Domain, Geo                 │ │
│ └──────────────────────────────────────────────────────────────────────────────────────┘ │
│                                          │                                               │
│                                          ▼                                               │
│ ┌──────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ AGENT 4: Governed Primitive Author / Page Builder                                    │ │
│ │ • Synthesizes 2-3 structured component concepts tailored to the segment              │ │
│ │ • Formats copy strictly against brand voice rules & length thresholds (100-200 words)│ │
│ │ • Writes to CMS SaaS via REST API - gated behind explicit user confirmation          │ │
│ │ • Returns verification link + Visual Builder preview state                           │ │
│ └──────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```