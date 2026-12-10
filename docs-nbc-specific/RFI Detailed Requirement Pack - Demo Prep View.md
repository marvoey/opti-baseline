# RFI Detailed Requirement Pack — Demo Preparation View

## How to use this document

The source register (`RFI Detailed Requirement Pack.xlsx`) lists 80 requirements (CMS-001 to CMS-134) grouped into 10 epics, in the order they'll appear in vendor RFI responses. That grouping is right for scoring written responses, but not for planning a live walkthrough.

This version regroups the same requirements into the seven areas the RFI Invitation defines for the next-stage demonstration script: structured content authoring, metadata and content relationships, workflow/preview/version control, public vs. restricted content delivery, localisation and variants, API and event-based delivery, and migration/quality-control tooling. It also separates out items that don't belong in a live script at all: analytics/journey capabilities the script doesn't cover, non-functional/commercial items better confirmed via documentation, and open internal decisions (P3) that aren't vendor requirements.

All original `CMS-xxx` IDs are preserved unchanged, per the source register's instruction not to renumber. Each requirement appears exactly once. An appendix at the end restores the original epic-by-epic order for traceability back to the source file.

## Priority legend

- **P0** — baseline must-have; should be demonstrable, not just described
- **P1** — important differentiator; worth probing if time allows
- **P2** — nice to have; note vendor's roadmap/answer, don't need to see it live
- **P3** — open internal decision/dependency, not a vendor requirement

## Demo readiness summary

| # | Demo script area | P0 | P1 | P2 | Total | Source epics |
|---|---|---|---|---|---|---|
| 1 | Structured content authoring | 4 | 4 | 0 | 8 | E2 |
| 2 | Metadata and content relationships | 6 | 3 | 0 | 9 | E1, E5, E7 |
| 3 | Workflow, preview, and version control | 11 | 0 | 1 | 12 | E1, E3, E9 |
| 4 | Public vs. restricted/internal content delivery | 3 | 1 | 1 | 5 | E4, E5, E7 |
| 5 | Localisation and variants | 9 | 1 | 1 | 11 | E4 |
| 6 | API and event-based delivery | 2 | 3 | 1 | 6 | E8 |
| 7 | Migration and quality-control tooling | 6 | 3 | 1 | 10 | E1, E2, E3, E9 |
| — | Beyond the core script (analytics, journeys) | 4 | 1 | 6 | 11 | E6, E7 |
| — | Non-functional / commercial (confirm via docs) | 4 | 0 | 0 | 4 | E9 |
| — | Open decisions (not demoable) | 0 | 0 | 0 | 4 (P3) | E10 |

Areas 3 and 5 carry the heaviest P0 load — governance/version control and localisation are where a demo is most likely to expose gaps, and where the most prep time should go. Area 4 is the lightest area; a short segment should cover it.

---

## 1. Structured content authoring

*What to watch for: no-code editing of standard help content, a real component library, and whether layout is actually controlled or left to the author.*

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-011 | P0 | Provide a no-code editor for standard content (no HTML required for common patterns). |
| CMS-012 | P0 | Provide a reusable component library for articles (e.g. steps, callouts, accordions). |
| CMS-013 | P0 | Support rich content (images, links, embeds). |
| CMS-019 | P0 | Support creation of Help pages (not only articles). |
| CMS-014 | P1 | Provide layout controls that avoid no control over how content is laid out. |
| CMS-015 | P1 | Provide a visual checker/preview of how articles will appear. |
| CMS-018 | P1 | Provide autosave and reliable copy/paste behaviours. |
| CMS-020 | P1 | Enforce basic layout sizing guidelines (width/spacing consistency). |

## 2. Metadata and content relationships

*What to watch for: whether the platform has a genuine single canonical repository with stable IDs, or whether "relationships" are really just manual links between articles.*

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-001 | P0 | Provide a single canonical repository for Help content (system of record). |
| CMS-002 | P0 | Provide stable, unique identifiers for content (article ID / linking key). |
| CMS-003 | P0 | Support explicit content relationships (related, dependencies, parent/child). |
| CMS-071 | P0 | Enforce a structured metadata model for search and SEO. |
| CMS-072 | P0 | Provide index-checking and health visibility for the search index (e.g. Elastic). |
| CMS-094 | P0 | Support dynamic next-best/related article suggestions defined in the CMS. |
| CMS-004 | P1 | Provide article prioritisation controls (e.g. what to show first). |
| CMS-006 | P1 | Support consistent categorisation and structure across content. |
| CMS-073 | P1 | Support assisted/suggested metadata entry and/or automation. |

## 3. Workflow, preview, and version control

*What to watch for: a real draft → review → approve → publish path with no shortcuts to production, genuine version diffing, and separation of duties baked into the tool (not just process).*

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-007 | P0 | Enable aggregation and comparison across versions and languages. |
| CMS-031 | P0 | Enforce workflow: draft to review to approval to publish. |
| CMS-032 | P0 | Provide a preview before final deployment (including Help-site preview). |
| CMS-033 | P0 | Provide version control with author/time and full history. |
| CMS-034 | P0 | Provide diffs between versions (what changed). |
| CMS-035 | P0 | Provide scheduled publishing and archiving (not limited to narrow windows). |
| CMS-036 | P0 | Prevent direct-to-production publishing (no workflow loopholes). |
| CMS-038 | P0 | Support a governance framework for local markets (roles, responsibilities, controls). |
| CMS-111 | P0 | Provide role-based access control (RBAC) for authors, reviewers, approvers, and admins. |
| CMS-112 | P0 | Provide separation of duties (no self-approval for publish). |
| CMS-113 | P0 | Provide audit logs for all content changes and workflow transitions. |
| CMS-039 | P2 | Treat knowledge as a prerequisite checklist for upstream launches (operating model). |

## 4. Public vs. restricted/internal content delivery

*What to watch for: a genuine agent-only/internal content layer distinct from customer-facing articles, and controls over what gets indexed publicly.*

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-074 | P0 | Support sitemap/category publishing controls (show on site or not). |
| CMS-075 | P0 | Support public search engine indexing controls (e.g. allow/deny indexing). |
| CMS-096 | P0 | Support signposting/personalisation for billing types (e.g. third-party billed vs direct). |
| CMS-093 | P1 | Support audience variations (segment content by audience). |
| CMS-062 | P2 | Provide internal-only contextual information for agent-facing knowledge views, separate from customer-facing article content. |

## 5. Localisation and variants

*What to watch for: this is the largest P0 cluster (9 of 11) — push for a live English-master-to-18-language translation flow, bulk publish across markets, and safeguards against wrong-language/wrong-market publication.*

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-051 | P0 | Support localisation per territory/market for each article. |
| CMS-052 | P0 | Use an English master as the default source version. |
| CMS-053 | P0 | Support machine translation and human translation workflows. |
| CMS-054 | P0 | Support translation glossaries/terminology control. |
| CMS-055 | P0 | Support bulk change and publish across languages and territories. |
| CMS-056 | P0 | Provide local-language metadata for search plus consistent English metadata for reporting. |
| CMS-057 | P0 | Provide systematic accuracy checks to prevent the publication of wrong-language content in the wrong market. |
| CMS-058 | P0 | Provide clear agent visibility of what content is localised (and for which market). |
| CMS-059 | P0 | Maintain a repository for localised variables (e.g. price) reusable across content. |
| CMS-061 | P1 | Provide image asset management that supports a shared global image and territory-specific variants. |
| CMS-060 | P2 | Support real-time translation / auto-publish translated articles (where appropriate). |

## 6. API and event-based delivery

*What to watch for: structured content APIs (not HTML scraping), a real bulk export path, and how LLM/bot consumption is actually supported today vs. on a roadmap.*

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-101 | P0 | Provide APIs exposing structured content (no HTML scraping). |
| CMS-102 | P0 | Provide ingestible export of CMS content data (bulk export). |
| CMS-103 | P1 | Support bot-only knowledge and channel-specific segmentation. |
| CMS-105 | P1 | Support LLM integrations into the editor and/or LLM consumption patterns. |
| CMS-106 | P1 | Support connecting to local commerce data (content/price) as sources. |
| CMS-104 | P2 | Support embedding journeys/components via API ingestion within pages. |

## 7. Migration and quality-control tooling

*What to watch for: concrete migration tooling from Salesforce Knowledge (not just "we've done migrations before"), legacy URL/ID preservation, and automated quality checks (links, accessibility, tone) rather than manual review only.*

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-005 | P0 | Detect and surface broken links across the Help estate. |
| CMS-116 | P0 | Provide migration support from Salesforce Knowledge (bulk import plus retries). |
| CMS-117 | P0 | Preserve or redirect legacy URLs/IDs to avoid broken links and SEO loss. |
| CMS-118 | P0 | Provide parallel run/coexistence capabilities during transition. |
| CMS-119 | P0 | Provide multiple environments (dev/test/stage/prod) with controlled promotion. |
| CMS-120 | P0 | Provide rollback capability for content releases. |
| CMS-008 | P1 | Support matching content between systems (traceability between old/new or channel variants). |
| CMS-017 | P1 | Provide an accessibility checker. |
| CMS-037 | P1 | Provide systematic quality checks (spell/grammar consistency). |
| CMS-016 | P2 | Provide tone of voice and quality assist (e.g. tone checker). |

---

## Beyond the core demo script

The RFI's seven-area walkthrough script doesn't explicitly cover analytics/feedback or journey orchestration. These are real requirements and worth a question-and-answer segment or a short bolt-on demo if time allows, but they shouldn't be scripted as core scenarios.

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-081 | P0 | Capture article performance metrics (views/engagement). |
| CMS-082 | P0 | Capture scroll depth metrics and enable optimisations. |
| CMS-083 | P0 | Capture onward journey analytics (what users do next). |
| CMS-084 | P0 | Capture structured article feedback ("helpful", "why not", broken link, wrong instructions, etc.). |
| CMS-085 | P1 | Provide dashboards/pipeline views and review alerts for editors. |
| CMS-086 | P2 | Identify knowledge gaps based on conversations with agents/chats (signal capture). |
| CMS-087 | P2 | Provide AI-assisted improvement suggestions/optimisation scoring. |
| CMS-091 | P2 | Provide a simple, intuitive view of customer journeys. |
| CMS-092 | P2 | Provide fast-track escalation for circular journeys/dead ends. |
| CMS-095 | P2 | Support intent recognition inputs to guide journeys. |
| CMS-097 | P2 | Provide reporting on dynamic option availability at article level, so teams can identify where and when options such as Get in Touch were or were not shown and better explain changes in contact trends. |

## Non-functional / commercial — confirm via documentation, not live demo

These are all P0 but aren't demonstrable in a walkthrough; verify through vendor documentation, references, and commercial terms instead.

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-114 | P0 | Provide performance SLAs for editor and end-user experiences. |
| CMS-115 | P0 | Provide availability and resilience targets. |
| CMS-121 | P0 | API throughput/limits support required scale (no punitive caps). |
| CMS-122 | P0 | Licensing/commercial model supports scale without per-locale penalties. |

## Open decisions — not vendor requirements (P3)

Internal dependencies to resolve before or alongside the demo stage; vendor input is welcome but these aren't pass/fail criteria.

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-131 | P3 | Decide feasibility/cost model for real-time translation. |
| CMS-132 | P3 | Decide whether a single global knowledge base is required. |
| CMS-133 | P3 | Decide target knowledge consumption model (bots/help/agents separation). |
| CMS-134 | P3 | Decide the role of GenAI in translation (where, when, controls). |

---

## Appendix: original register order (by epic)

Preserved for cross-checking against the source `RFI Detailed Requirement Pack.xlsx` and vendor written responses, which will reference requirements in this order.

### E1 — Content Architecture & Single Source of Truth

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-001 | P0 | Provide a single canonical repository for Help content (system of record). |
| CMS-002 | P0 | Provide stable, unique identifiers for content (article ID / linking key). |
| CMS-003 | P0 | Support explicit content relationships (related, dependencies, parent/child). |
| CMS-004 | P1 | Provide article prioritisation controls (e.g. what to show first). |
| CMS-005 | P0 | Detect and surface broken links across the Help estate. |
| CMS-006 | P1 | Support consistent categorisation and structure across content. |
| CMS-007 | P0 | Enable aggregation and comparison across versions and languages. |
| CMS-008 | P1 | Support matching content between systems (traceability between old/new or channel variants). |

### E2 — Authoring Experience & Components

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-011 | P0 | Provide a no-code editor for standard content (no HTML required for common patterns). |
| CMS-012 | P0 | Provide a reusable component library for articles (e.g. steps, callouts, accordions). |
| CMS-013 | P0 | Support rich content (images, links, embeds). |
| CMS-014 | P1 | Provide layout controls that avoid no control over how content is laid out. |
| CMS-015 | P1 | Provide a visual checker/preview of how articles will appear. |
| CMS-016 | P2 | Provide tone of voice and quality assist (e.g. tone checker). |
| CMS-017 | P1 | Provide an accessibility checker. |
| CMS-018 | P1 | Provide autosave and reliable copy/paste behaviours. |
| CMS-019 | P0 | Support creation of Help pages (not only articles). |
| CMS-020 | P1 | Enforce basic layout sizing guidelines (width/spacing consistency). |

### E3 — Workflow, Governance & Quality Control

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-031 | P0 | Enforce workflow: draft to review to approval to publish. |
| CMS-032 | P0 | Provide a preview before final deployment (including Help-site preview). |
| CMS-033 | P0 | Provide version control with author/time and full history. |
| CMS-034 | P0 | Provide diffs between versions (what changed). |
| CMS-035 | P0 | Provide scheduled publishing and archiving (not limited to narrow windows). |
| CMS-036 | P0 | Prevent direct-to-production publishing (no workflow loopholes). |
| CMS-037 | P1 | Provide systematic quality checks (spell/grammar consistency). |
| CMS-038 | P0 | Support a governance framework for local markets (roles, responsibilities, controls). |
| CMS-039 | P2 | Treat knowledge as a prerequisite checklist for upstream launches (operating model). |

### E4 — Localisation, Variants & Market Control

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-051 | P0 | Support localisation per territory/market for each article. |
| CMS-052 | P0 | Use an English master as the default source version. |
| CMS-053 | P0 | Support machine translation and human translation workflows. |
| CMS-054 | P0 | Support translation glossaries/terminology control. |
| CMS-055 | P0 | Support bulk change and publish across languages and territories. |
| CMS-056 | P0 | Provide local-language metadata for search plus consistent English metadata for reporting. |
| CMS-057 | P0 | Provide systematic accuracy checks to prevent the publication of wrong-language content in the wrong market. |
| CMS-058 | P0 | Provide clear agent visibility of what content is localised (and for which market). |
| CMS-059 | P0 | Maintain a repository for localised variables (e.g. price) reusable across content. |
| CMS-060 | P2 | Support real-time translation / auto-publish translated articles (where appropriate). |
| CMS-061 | P1 | Provide image asset management that supports a shared global image and territory-specific variants. |
| CMS-062 | P2 | Provide internal-only contextual information for agent-facing knowledge views, separate from customer-facing article content. |

### E5 — Search, Metadata & SEO

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-071 | P0 | Enforce a structured metadata model for search and SEO. |
| CMS-072 | P0 | Provide index-checking and health visibility for the search index (e.g. Elastic). |
| CMS-073 | P1 | Support assisted/suggested metadata entry and/or automation. |
| CMS-074 | P0 | Support sitemap/category publishing controls (show on site or not). |
| CMS-075 | P0 | Support public search engine indexing controls (e.g. allow/deny indexing). |

### E6 — Analytics, Feedback & Continuous Improvement

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-081 | P0 | Capture article performance metrics (views/engagement). |
| CMS-082 | P0 | Capture scroll depth metrics and enable optimisations. |
| CMS-083 | P0 | Capture onward journey analytics (what users do next). |
| CMS-084 | P0 | Capture structured article feedback ("helpful", "why not", broken link, wrong instructions, etc.). |
| CMS-085 | P1 | Provide dashboards/pipeline views and review alerts for editors. |
| CMS-086 | P2 | Identify knowledge gaps based on conversations with agents/chats (signal capture). |
| CMS-087 | P2 | Provide AI-assisted improvement suggestions/optimisation scoring. |

### E7 — Journey Orchestration & Personalisation

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-091 | P2 | Provide a simple, intuitive view of customer journeys. |
| CMS-092 | P2 | Provide fast-track escalation for circular journeys/dead ends. |
| CMS-093 | P1 | Support audience variations (segment content by audience). |
| CMS-094 | P0 | Support dynamic next-best/related article suggestions defined in the CMS. |
| CMS-095 | P2 | Support intent recognition inputs to guide journeys. |
| CMS-096 | P0 | Support signposting/personalisation for billing types (e.g. third-party billed vs direct). |
| CMS-097 | P2 | Provide reporting on dynamic option availability at article level, so teams can identify where and when options such as Get in Touch were or were not shown and better explain changes in contact trends. |

### E8 — Integrations, Channel Delivery & AI Enablement

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-101 | P0 | Provide APIs exposing structured content (no HTML scraping). |
| CMS-102 | P0 | Provide ingestible export of CMS content data (bulk export). |
| CMS-103 | P1 | Support bot-only knowledge and channel-specific segmentation. |
| CMS-104 | P2 | Support embedding journeys/components via API ingestion within pages. |
| CMS-105 | P1 | Support LLM integrations into the editor and/or LLM consumption patterns. |
| CMS-106 | P1 | Support connecting to local commerce data (content/price) as sources. |

### E9 — Security, Non-Functional, Delivery & Platform

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-111 | P0 | Provide role-based access control (RBAC) for authors, reviewers, approvers, and admins. |
| CMS-112 | P0 | Provide separation of duties (no self-approval for publish). |
| CMS-113 | P0 | Provide audit logs for all content changes and workflow transitions. |
| CMS-114 | P0 | Provide performance SLAs for editor and end-user experiences. |
| CMS-115 | P0 | Provide availability and resilience targets. |
| CMS-116 | P0 | Provide migration support from Salesforce Knowledge (bulk import plus retries). |
| CMS-117 | P0 | Preserve or redirect legacy URLs/IDs to avoid broken links and SEO loss. |
| CMS-118 | P0 | Provide parallel run/coexistence capabilities during transition. |
| CMS-119 | P0 | Provide multiple environments (dev/test/stage/prod) with controlled promotion. |
| CMS-120 | P0 | Provide rollback capability for content releases. |
| CMS-121 | P0 | API throughput/limits support required scale (no punitive caps). |
| CMS-122 | P0 | Licensing/commercial model supports scale without per-locale penalties. |

### E10 — Decisions & Dependencies

| Req ID | Priority | Requirement |
|---|---|---|
| CMS-131 | P3 | Decide feasibility/cost model for real-time translation. |
| CMS-132 | P3 | Decide whether a single global knowledge base is required. |
| CMS-133 | P3 | Decide target knowledge consumption model (bots/help/agents separation). |
| CMS-134 | P3 | Decide the role of GenAI in translation (where, when, controls). |
