# The Opal Workflow: What It Is, and Why It Matters to Digital Marketers

## The Short Version

You describe a business initiative in plain English — no forms, no dropdowns, no brief handed
off to a developer. Opal reads it, figures out who it's for and what they need right now, drafts
an on-brand content component for that exact audience, and stages it directly in CMS SaaS ready
for you to review and place. What used to take a content brief, a design review, and a dev ticket
now takes one message and a few seconds.

This document explains how that pipeline works (see `reasoning.md` for the full technical
breakdown) and why it's a meaningfully different way of working for marketing teams specifically.

---

## The Problem This Solves: The Content Supply Problem

Every digital marketing team runs into the same wall: personalization strategy is easy to
whiteboard and hard to ship. You know you should show a different message to a first-time visitor
than to a logged-in customer, or to someone in a hurry versus someone doing research — but
building that many content variants, correctly tagged and targeted, at the pace campaigns demand,
usually means:

* Marketers writing detailed briefs translating "who this is for" into rules a CMS can act on.
* Developers or CMS admins manually creating each component and wiring up targeting rules.
* A backlog, because there are only so many hours to hand-build 20 audience variants of one
  landing page section.

The result: most sites end up with one generic message for everyone, because the *supply* of
properly targeted content can't keep up with the *ambition* of the segmentation strategy.

Opal's multi-agent workflow exists to close that gap — by doing the segmentation reasoning and
the CMS authoring work itself, in the time it takes to read a paragraph.

---

## How the Workflow Works

Opal runs this as a chain of four specialized agents. You only ever interact with the first step —
the rest happens automatically.

1. **Agent 1 — Trigger & Ingestion.** You paste a raw, messy description of the initiative
   (a campaign brief, a product launch summary, an internal memo — whatever you already have)
   into Opal Chat. No structured input required.
2. **Agent 2 — Domain & Vertical Classifier.** Opal reads the text and works out what industry
   and sub-sector it belongs to (e.g. "Healthcare > Ambulatory Care," "SaaS > DevOps Tooling"),
   so it can reason with the right context for that business.
3. **Agent 3 — Behavioral Lens & Segment Reasoner.** This is where the segmentation thinking
   happens (see below) — Opal figures out *who* is reading this and *what state of mind* they're
   in, and turns that into a structured targeting profile.
4. **Agent 4 — Governed Primitive Author / Page Builder.** Opal drafts 2–3 content component
   concepts for the highest-impact segment, writes the copy within your brand voice and length
   rules, and — once you explicitly confirm — pushes the finished component into CMS SaaS with a
   preview link. Nothing publishes without that confirmation step.

## How Opal "Thinks" About Your Audience: The 4 Universal Lenses

Agent 3's reasoning isn't a black box — it evaluates every initiative against four lenses that
apply to any industry:

| Lens | What it captures | Example split |
|---|---|---|
| **1. Lifecycle Stage** | Where the visitor is in their journey | `explore → evaluate → transact → compliance` |
| **2. Decision Persona** | Who is actually reading this | Executive/outcome-focused vs. Practitioner/spec-focused |
| **3. Buyer Velocity** | How much time pressure they're under | High-urgency/crisis vs. deliberative researcher |
| **4. Relationship** | Whether they're known to you | Anonymous visitor vs. authenticated member/customer |

Opal identifies which lens is the *primary* driver for a given initiative (a patient with an
acute injury is a Lens 3 problem — urgency — not a Lens 1 problem), and generates content
accordingly instead of defaulting to generic brand copy. It also tags every component with a
`Geo` (region/locale) property alongside the lens output, so content is locale-aware without you
having to specify it manually.

---

## Why This Matters to Digital Marketers Specifically

**You stop writing briefs and start writing outcomes.** Instead of translating "this is for
high-urgency healthcare patients in the outpatient region" into a formal brief, form fields, and
a dev ticket, you describe the initiative once in plain language and Opal does the translation.

**You're not blocked on engineering to ship a variant.** Component authoring and the CMS write
happen inside the same workflow — there's no separate step where a developer has to build the
block or wire up the targeting rule before it can go live.

**Personalization logic is consistent instead of ad hoc.** Because every initiative is run through
the same 4-lens framework, your high-urgency healthcare page and your high-urgency financial-services
page get segmented with the same underlying logic — no reinventing the targeting model per
campaign or per team.

**Brand compliance is enforced automatically, not policed after the fact.** Agent 4 writes within
your brand voice rules and length thresholds as part of generation, rather than producing
something you then have to send back for a rewrite.

**You keep the final call.** The CMS write is gated behind your explicit confirmation — Opal
drafts and stages the component and gives you a preview link in Visual Builder; nothing goes live
without you approving it first. Speed doesn't come at the cost of editorial control.

**It scales personalization instead of just accelerating one piece of copy.** A chatbot that
drafts you one paragraph faster still leaves you to build the page, tag it, and target it
yourself. This workflow completes the full loop — reasoning, copy, and a governed CMS commit — so
producing 10 or 50 audience-specific variants a day becomes realistic instead of aspirational.

---

## What This Looks Like in Practice

A marketer pastes something like:

> "We're expanding our sameday outpatient clinics to help patients find immediate
> musculoskeletal care and reduce ER wait times. We need components ready in CMS SaaS for this
> rollout."

In seconds, Opal comes back having classified the vertical (Healthcare > Ambulatory Care),
identified that the dominant lens is Buyer Velocity — High-Urgency (not a deliberative research
persona), and drafted a card component built for that: a "Zero Wait Time / Walk-In / No Referral
Needed" message with a direct check-in link, rather than a generic hospital-overview paragraph
that would bounce an anxious, time-pressured visitor. It stages that component in CMS SaaS and
hands back a preview link — the marketer reviews it in Visual Builder and, if it's right,
confirms the push.

That's the shift: from a marketer manually deciding "which of our 12 personas is this for and
what should each one see," to describing the initiative once and getting a governed, on-brand,
correctly-targeted starting point back immediately.
