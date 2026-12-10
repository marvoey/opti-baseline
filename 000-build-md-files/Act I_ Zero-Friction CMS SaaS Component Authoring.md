# Act I Playbook: Zero-Friction Component Authoring in CMS SaaS (AI-First Multi-Agent Workflow)

## Overview & Demo Context
* **Target Audience:** Digital Leaders (CMO, CDO, VP of Digital, MarTech Architect, Content Director) across all 8 core enterprise verticals:
  1. Financial Services (Retail Banking, Insurance, Asset Management)
  2. Healthcare
  3. Software / SaaS
  4. Retail / E-Commerce
  5. Airlines / Travel
  6. Media / Streaming
  7. Manufacturing & Distribution (M&D)
  8. Professional Services
* **Stage in Demo:** Act I of the 3-Act Challenger Narrative (Minutes 0:00 – 3:30).
* **Strategic Objective:** Demonstrate the true **Agentic AI** power of Points 1–4. Instead of forcing human users to manually configure forms, wizards, or pick lenses from dropdowns, **Opal runs an autonomous multi-agent workflow**:
  * **Agent 1 (Trigger & Ingestion):** Ingests raw, unstructured business context.
  * **Agent 2 (Domain & Vertical Classifier):** Classifies the initiative into one of the 8 enterprise verticals.
  * **Agent 3 (Behavioral Lens & Segment Reasoner):** Evaluates the 4 Universal Lenses and determines the primary + secondary friction points.
  * **Agent 4 (Governed Primitive Author / Page Builder):** Generates concrete, brand-compliant component ideas and directly commits the selected primitive into CMS SaaS via API.

---

## 1. SA Preparation & Strategic Blueprint (Internal Reference)

> *Note: This section is for Solution Architect preparation before the call to internalize the framing, prepare realistic customer context snippets, and master the mental model. It gives you the commercial backing so you can answer any executive question with confidence.*

### A. The Setup (The AI-First Framing & Strategic Thesis)

#### The Executive Paradox:
Most enterprise software vendors show AI that operates like a glorified chatbot inside an iframe. They ask content creators to configure complex forms, pick audience segments from dropdown wizards, and dictate copy word-for-word. 

That is **not** an AI workforce—that is just extra homework for the marketing team. It accelerates the typing, but leaves the cognitive burden of taxonomy mapping, schema compliance, and CMS configuration squarely on human shoulders.

#### The Strategic Shift to Agentic Reasoning:
Optimizely Opal represents an **AI-first architecture**:
* It possesses **domain awareness** across core business verticals.
* It understands **human visitor psychology** through 4 universal audience lenses (Lifecycle, Persona, Velocity, and Relationship).
* It eliminates the "blank canvas problem" by chaining specialized agents that transform raw, messy business initiatives directly into structured, compliant CMS SaaS primitives.

---

### B. The 4 Distinct Universal Lenses
```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                              THE 4 UNIVERSAL AUDIENCE LENSES                           │
├─────────────────────────┬──────────────────────────────────┬───────────────────────────┤
│ Lens 1: Lifecycle Stage │ Discover → Evaluate → Transact   │ Universal across all sites│
├─────────────────────────┼──────────────────────────────────┼───────────────────────────┤
│ Lens 2: Decision Persona│ Executive vs. Practitioner       │ Who is reading? (Lens/POV)│
├─────────────────────────┼──────────────────────────────────┼───────────────────────────┤
│ Lens 3: Buyer Velocity  │ High-Urgency vs. Deliberative    │ How fast must they decide?│
├─────────────────────────┼──────────────────────────────────┼───────────────────────────┤
│ Lens 4: Relationship    │ Anonymous Guest vs. Known Member │ Are they logged in/known? │
└─────────────────────────┴──────────────────────────────────┴───────────────────────────┘
```

* **Lens 1: Customer Lifecycle Stage (`explore` → `evaluate` → `transact` → `support`):** Focuses on where the visitor is in their journey (unaware stranger vs. active evaluator vs. paying customer).
* **Lens 2: Decision-Maker Persona (Role / Perspective):** Focuses on WHO is reading (Executive outcome/ROI vs. Practitioner architecture/spec vs. Procurement SLA/price).
* **Lens 3: Buyer Velocity & Urgency (Pace of Decision):** Focuses on TIME and COGNITIVE LOAD (Immediate emergency/crisis need vs. Deliberative, multi-tab researcher).
* **Lens 4: Relationship & Access Gate (Known vs. Unknown):** Focuses on ACCOUNT STATE (Public anonymous guest vs. Cookied prospect vs. Authenticated member who must never see top-of-funnel pitch clutter).

---

### C. Cross-Vertical Matrix: How All 4 Lenses Map Across the 8 Target Industries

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

### D. The Autonomous Multi-Agent Reasoning Architecture

In Opal, this workflow is executed by chaining specialized agents or letting a single orchestrator invoke sub-agents:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                      OPAL MULTI-AGENT WORKFLOW ORCHESTRATION                           │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ [Trigger: Input Prompt]                                                                │
│   Presenter pastes raw, unformatted initiative / brief into Opal Chat                  │
│                                                                                        │
│ ┌────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ AGENT 2: Domain & Vertical Classifier                                               │ │
│ │ • Analyzes raw text for market, product, and industry signals                       │ │
│ │ • Matches against the 8 core enterprise verticals in the Matrix                    │ │
│ │ • Outputs: Primary Domain + Sub-Sector (e.g. Healthcare > Ambulatory Care)          │ │
│ └────────────────────────────────────────────────────────────────────────────────────┘ │
│                                          │                                             │
│                                          ▼                                             │
│ ┌────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ AGENT 3: Behavioral Lens & Segment Reasoner                                         │ │
│ │ • Evaluates text against the 4 Universal Lenses: Lifecycle, Persona, Velocity, Rel. │ │
│ │ • Identifies the primary friction point & target customer mindset                   │ │
│ │ • Determines secondary persona/stage considerations                                 │ │
│ │ • Formulates Intent Taxonomy Contract: Intent, Audience, Domain, Geo               │ │
│ └────────────────────────────────────────────────────────────────────────────────────┘ │
│                                          │                                             │
│                                          ▼                                             │
│ ┌────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ AGENT 4: Governed Primitive Author / Page Builder                                   │ │
│ │ • Synthesizes 2–3 structured component concepts tailored to the segment            │ │
│ │ • Formats copy strictly against brand voice rules & length thresholds (100–200 words│ │
│ │ • Executes direct CMS REST API write into CMS SaaS folder                           │ │
│ │ • Returns verification link + Visual Builder preview state                          │ │
│ └────────────────────────────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Live Demo Script & Click-by-Click Execution Flow (Act I)

> *Total Duration: ~3:00 to 3:30 Minutes. Starts immediately on screen in Opal Chat.*

### Step 1: Ingesting Raw Business Context (Live on Screen)
**Time:** 0:00 – 1:00  
**Screen:** Optimizely Opal Chat

#### SA Action:
Open Opal Chat and paste a realistic, messy business initiative snippet without configuring any dropdowns, forms, or pre-selected parameters:

```text
@page_builder 
Here is our new initiative: 
"We are expanding our sameday outpatient clinics across the region to help patients find immediate musculoskeletal care and reduce emergency room wait times. We need components ready in CMS SaaS for this rollout."

Analyze this context:
1. Infer the vertical and the primary strategic audience lens (from Lifecycle, Persona, Velocity, or Relationship).
2. Recommend the highest-impact CardPrimitiveBlock concept for the most critical segment.
3. Automatically generate and commit that component into Sites/Global/Shared Blocks/Cards.
```

*(Alternative variant for SaaS / Tech deals):*
```text
@page_builder 
Here is our new initiative: 
"We are launching an automated telemetry intelligence tier for our enterprise cloud platform to help SRE teams resolve outages under 5 minutes, while giving CTOs audit-ready compliance reporting."

Analyze this context:
1. Infer the vertical and the primary strategic audience lens (from Lifecycle, Persona, Velocity, or Relationship).
2. Recommend the highest-impact CardPrimitiveBlock concept for the most critical segment.
3. Automatically generate and commit that component into Sites/Global/Shared Blocks/Cards.
```

#### Speaker Track (What you say while pressing Enter):
> *"Notice what we just pasted into Opal: no form fields, no dropdown menus, no manual configuration wizards. Just a raw, realistic business initiative.
>
> In traditional tools, you have to spend 15 minutes configuring settings and dictating copy word-for-word. Watch how an agentic workflow actually functions: Opal is reading the initiative, determining our industry domain, inferring the underlying visitor psychology, and proposing the exact architectural component we need in CMS SaaS."*

---

### Step 2: The Autonomous Reasoning & Governed Execution Reveal
**Time:** 1:00 – 2:00  
**Screen:** Opal Execution & Response Card

#### What Opal Outputs in Chat (Strictly Adhering to the 4 Lenses & Vertical Matrix):

Opal outputs a structured execution card that explicitly reflects the 3 specialized agent stages:

```markdown
### 1. Vertical & Industry Classification [Agent 2]
* **Detected Vertical:** Healthcare & Life Sciences
* **Sub-Domain:** Ambulatory Clinical Services / Musculoskeletal Outpatient Care
* **Alignment:** Mapped against the Enterprise Cross-Vertical Matrix (`Domain: "healthcare"`).

---

### 2. Strategic Audience Lens Evaluation [Agent 3]
* **Evaluated Lenses:**
  * *Lens 1 (Lifecycle):* Post-discovery consideration (`evaluate`).
  * *Lens 2 (Persona):* Patient / Family Caregiver vs. Referring Physician.
  * *Lens 3 (Buyer Velocity):* **PRIMARY LEVERAGE LENS — High-Urgency / Acute Need.**
  * *Lens 4 (Relationship):* Anonymous Guest looking for immediate physical triage.
* **Strategic Deduction:**
  > *"A patient with an acute musculoskeletal injury is experiencing physical distress and high cognitive friction. Deliberative brand prose or generic hospital overviews will trigger high bounce rates. The primary requirement is instant friction reduction: live wait times, walk-in confirmation, and rapid booking."*
* **Inferred Taxonomy Contract:**
  * `Intent`: `"transact"` (Immediate action / check-in)
  * `Audience`: `"high_urgency"` (Acute need)
  * `Domain`: `"healthcare"`
  * `Geo`: `"regional"`

---

### 3. Component Concepts & Governed Generation [Agent 4]
I evaluated 3 potential component concepts across our 5 Universal Primitives:
1. *Concept A (Deliberative):* Orthopedic Specialist Directory (`CardPrimitiveBlock` - Physician credentials).
2. *Concept B (High-Urgency - RECOMMENDED):* Walk-In Clinic & Urgent Triage Card (`CardPrimitiveBlock`).
3. *Concept C (Wayfinding):* ER vs. Urgent Care Decision Navigator (`WayfindingPrimitiveBlock`).

**Generating Recommended Component:** `CardPrimitiveBlock` (Concept B)

* **Heading:** *"Sameday Orthopedic Urgent Care"*
* **SubHeading / Eyebrow:** *"Walk-In Clinic & Rapid Triage"*
* **Body:** *"<p>Skip the emergency room wait. Board-certified orthopedic specialists available immediately for sprains, fractures, and acute sports injuries with on-site digital X-ray.</p>"*
* **Badges:** `["Zero Wait Time", "On-Site X-Ray", "No Referral Needed"]`
* **CardLink:**
  * `text`: *"View Live Wait Times & Check In"*
  * `url`: `"/clinics/sameday-ortho"`
* **Bound Taxonomy:** `Intent: "transact"` | `Audience: "high_urgency"` | `Domain: "healthcare"` | `Geo: "regional"`

---

### 4. CMS SaaS Direct API Execution
* **Status:**  Successfully committed to CMS SaaS repository
* **Content Type:** `CardPrimitiveBlock` (`_component`)
* **Folder Path:** `Sites/Global/Shared Blocks/Cards/sameday-orthopedic-urgent-care`
* **Preview Action:** [Open in CMS SaaS / Visual Builder]
```

#### Speaker Track:
> *"Look at the reasoning chain Opal just delivered in seconds:
> 1. **Agent 2** classified the exact vertical (**Healthcare**) without being told.
> 2. **Agent 3** evaluated all four universal lenses and deduced that an acute injury patient isn't a casual researcher—it prioritized the **High-Urgency Velocity Lens** and mapped the taxonomy contract (`Intent: transact`, `Audience: high_urgency`).
> 3. **Agent 4** evaluated three concept options, generated the winning card within our strict brand guidelines, and committed the JSON component directly into CMS SaaS via API.
>
> Zero copy-pasting. Zero broken layouts. Fully governed content authored at the speed of thought."*

---

### Step 3: Verification in CMS SaaS & Visual Builder
**Time:** 2:00 – 3:30  
**Screen:** CMS SaaS ➔ Visual Builder

#### SA Action:
1. Click the deep link generated in Opal Chat to open the item in CMS SaaS (`Sites/Global/Shared Blocks/Cards`).
2. Switch to an active Visual Builder Experience (or open a 3-column Section Blueprint).
3. Select or drag the newly created `CardPrimitiveBlock` into a column slot.
4. Show live on-page rendering with styling and preview overlays (`{...pa()}`) intact.

#### Speaker Track (The Pivot to Act II):
> *"In under two minutes, raw executive intent became an active, fully-governed, compliant component inside CMS SaaS.
>
> This is how Optimizely solves the **Content Supply Problem**. Contentful, Sanity, or Adobe will show you a chatbot generating copy in a sidebar, but you still have to manually build the pages.
>
> Now, your marketing team can produce 50 or 100 of these a day for every audience segment and lifecycle stage. But here is the multi-million dollar boardroom question: **Where are you going to put them?** Are you going to build 50 new landing pages in your menu tree that nobody can find? Or does your digital estate need to assemble them dynamically around customer intent?
>
> Let's talk about the consumption crisis."*

---

## 3. Tactical Cheat Sheet: Why This AI-First Flow Wins

| Traditional "Chatbot" Demo (Weak) | Opal AI-First Context Engine (Unbeatable) |
|---|---|
| User has to configure settings, pick lenses, and dictate copy word-for-word. | User provides raw business context; **Opal autonomously reasons through Vertical ➔ Lens ➔ Segment ➔ Component**. |
| Feels like a toy or a generic wrapper around ChatGPT. | Exhibits **strategic martech reasoning** grounded in enterprise domain knowledge. |
| Risky: Presenter might pick the wrong option or fumble through dropdowns. | Foolproof: Presenter pastes a single realistic paragraph; the AI does all the heavy lifting live on stage. |
| Trapped in copy generation. | Completes the full loop: Strategic reasoning ➔ Schema validation ➔ Direct API commit to CMS SaaS. |
| Lacks enterprise cross-vertical proof. | Backed by the **4 Universal Lenses** and **8-Vertical Matrix**, showing the architecture works for Banking, Healthcare, Airlines, and M&D seamlessly. |
