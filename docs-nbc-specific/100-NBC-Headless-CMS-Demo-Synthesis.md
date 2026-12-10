# NBC Headless CMS Demo - Detailed Session Synthesis

## 0. Original Ask

Hi Team, NBC is requesting a demo coming in September. Here is an overview of what they are looking to cover. 
 
The session should be no more than 60 minutes:

- 5 minutes: introductions and solution recap
- 30 minutes: guided product demonstration
- 25 minutes: questions and discussion

Please base the demonstration on a Help Centre article covering how a customer updates their payment method, using the existing NOW and Peacock articles as reference examples.
Within the demonstration, we would like to see:

- Structured article authoring and reusable content
- Peacock- and NOW-specific variations
- Translation and localisation workflows
- Editorial workflow, approvals, versioning and rollback
- Proposition separation, including how WOW and SkyShowtime would remain separate
- Preview and publishing
- Structured API delivery to Help Centre, search and chatbot consumers
- Stable identifiers and metadata for Adobe Analytics
- Relevant AI-assisted editorial capability available today
- The proposed approach to migrating content from Salesforce Knowledge

Please focus on the live product and keep presentation slides to a minimum. Where capability requires configuration, custom development or an additional licence, please make this clear during the session.

## 1. Purpose of the demo

NBC has requested a product-led demonstration of a headless CMS using a Help Centre article about updating a customer's payment method. The session is limited to 60 minutes:

- 5 minutes for introductions and a solution recap
- 30 minutes for a guided product demonstration
- 25 minutes for questions and discussion

The demonstration should use NBC's existing Peacock and NOW Help Centre articles as reference examples. Presentation slides should be kept to a minimum, and the session should clearly distinguish among:

- Capability available natively in the product
- Capability requiring configuration
- Capability requiring custom development or integration
- Capability requiring an additional licence

The most effective demo is not a tour of disconnected CMS screens. It is one end-to-end editorial story:

> A payment-related instruction changes. An editor updates structured content, adapts it for Peacock and NOW, uses AI where it is safe and valuable, sends the change through review and approval, previews and publishes it, and verifies that the approved content is available to the Help Centre, search, chatbot and analytics consumers.

This narrative connects every requested capability to an understandable customer and business outcome.

## 2. Why NBC likely selected this scenario

The payment-method article appears simple, but it exposes many of the hardest content-management requirements in a compact scenario.

### Same customer intent, different operational instructions

Customers of Peacock and NOW have the same basic goal: update a payment method or billing information. However, the instructions are not interchangeable.

- Peacock directs customers to its account experience and the **Plans & Payment** area.
- NOW includes its own account journey and additional guidance for customers billed through third parties such as Apple, Amazon, EE TV and TalkTalk.

This allows NBC to test whether the platform can reuse common structure without forcing every proposition to use identical content.

### Accuracy has direct business consequences

Incorrect payment instructions can prevent a customer from fixing a billing issue, increase support contacts, interrupt service or contribute to churn. This makes editorial approval, audit history, controlled publishing, versioning and rollback meaningful rather than administrative features.

### Localisation involves more than literal translation

Payment methods, billing partners, URLs, product terminology and legal language can vary by market. NBC therefore needs to determine whether the proposed solution treats localisation as governed market adaptation, not merely machine translation.

### Shared technology must preserve proposition autonomy

NBC specifically asked how WOW and SkyShowtime would remain separate. This suggests an organizational and governance concern: several propositions may share a platform and content model while retaining separate teams, permissions, workflows, content and delivery boundaries.

### The same knowledge must support several consumers

Payment guidance may be rendered in a Help Centre, indexed for search, retrieved by a chatbot and measured through Adobe Analytics. The scenario tests whether the CMS manages structured knowledge that can travel consistently across channels, rather than only managing web pages.

### The scenario connects the future platform to the current estate

The requested Salesforce Knowledge migration discussion makes this a practical platform evaluation. NBC is assessing not only what can be authored tomorrow, but also how existing articles, identifiers, relationships and redirects can be moved safely.

### The underlying evaluation question

The broader question behind the request is likely:

> Can our teams safely manage shared and proposition-specific knowledge at scale, without duplicating everything, losing control or tightly coupling the content to one presentation channel?

The request to identify configuration, custom development and additional licensing also indicates that NBC is evaluating implementation credibility, effort, cost and risk alongside product capability.

## 3. Recommended demo message

The central message should be:

> Create once where content is truly common, vary it where the customer journey differs, govern every change and deliver trusted structured knowledge to every authorized consumer.

Three principles should be reinforced throughout the demonstration:

1. **Shared structure does not require shared copy.** Peacock and NOW can use a common Help Article model while independently owning their instructions.
2. **AI assists editorial judgment; it does not replace it.** AI can improve clarity, propose metadata, assist translation and accelerate migration, while human reviewers retain control.
3. **The CMS is the source of governed content, not the entire delivery solution.** Frontends, search platforms, chatbots and Adobe Analytics consume CMS content and metadata through integrations.

## 4. Recommended 60-minute agenda

| Time | Segment | Objective |
| --- | --- | --- |
| 0:00-0:05 | Introductions and solution recap | Confirm the problem, introduce the payment-method scenario and establish the architectural proposition. |
| 0:05-0:35 | Guided live demonstration | Follow one content change from authoring through governed, multichannel delivery. |
| 0:35-1:00 | Questions and discussion | Explore architecture, security, governance, licensing, implementation and migration details. |

Use one opening slide showing the CMS and its consumers. Optionally keep one scope matrix available for later discussion. The live product should remain the primary visual experience.

## 5. Detailed 30-minute demonstration flow

### 0-2 minutes: Establish the customer problem

Show the current Peacock and NOW customer experiences side by side.

Point out that the customer intent is the same but the instructions differ. Peacock uses its own account navigation, while NOW contains proposition- and billing-provider-specific guidance.

**Narrative:** "These are related answers to the same customer intent, but they are not merely two branded renderings of identical copy. Our content design must preserve that distinction."

This creates the reason for the rest of the demo.

### 2-6 minutes: Structured authoring and reusable content

Open the payment-method article in the CMS and show its structured fields. Useful fields include:

- Title
- Summary
- Ordered instruction steps
- Conditional billing-provider guidance
- Call to action
- Related articles
- Proposition
- Market and locale
- Topic or intent
- Analytics and source metadata

Open one reusable content component, such as an approved support disclaimer or generic confirmation statement. Show where it is referenced and explain the change-impact behavior.

Important questions to answer explicitly:

- Does changing the component update all references immediately?
- Do dependent articles need to be republished?
- Can an article pin a particular component version?
- Can editors see every article affected before changing shared content?

Avoid claiming that all similar words should be shared. Reuse only content whose wording, ownership, lifecycle and meaning are genuinely common.

### 6-10 minutes: Peacock and NOW variations, plus proposition separation

Switch between the Peacock and NOW versions. Show that they share an underlying schema and possibly a topic-family relationship, but maintain distinct instructions, links, owners and publication states.

Then demonstrate separation using an account with constrained access, if possible. Show that a Peacock editor cannot inadvertently modify or publish WOW or SkyShowtime content.

Possible separation mechanisms include:

- Role- and group-based permissions
- Separate spaces, repositories or projects
- Proposition-specific workflows and publishing targets
- Separate API credentials and delivery filters
- Independent webhooks and environments

A proposition selector or folder alone is not proof of separation. The demonstration should clarify whether the separation is a true authorization boundary or simply a content organization convention.

### 10-14 minutes: AI-assisted editing and localisation

Use AI for one editorial task that is valuable, easy to understand and safe to demonstrate. For example:

> "Rewrite this summary in plain language. Preserve all payment rules, interface labels, provider names and links. Do not introduce new instructions."

Show the proposed change as a suggestion or diff, and have the editor accept, revise or reject it.

Next, create or update a target-language version using a controlled terminology glossary. Show that the translation enters a local review workflow rather than being published immediately.

The demonstration should distinguish:

- Language translation
- Market-specific adaptation
- Proposition-specific variation

An AI translation of a UK article should not automatically become valid guidance for another market. Payment providers, terminology, links and legal requirements may differ.

### 14-19 minutes: Editorial workflow, approvals, versioning and rollback

Submit the draft for review. Switch to an approver or use a prepared second account.

Show:

- Assigned workflow state
- Reviewer comments or tasks
- Field- or document-level differences
- Author and timestamp
- Approval decision
- Full version history

Approve the update and then demonstrate restoration of an earlier version. Explain the exact semantics of rollback:

- Does rollback create a new draft from an earlier version?
- Does it immediately change published content?
- Is another approval and publication required?
- What happens to translations and referenced components?
- How are search and chatbot caches updated afterward?

The message is that payment guidance is accountable, reviewable and recoverable.

### 19-22 minutes: Preview and publishing

Preview the draft in the correct proposition, market and locale. The preview should resemble the real Help Centre and resolve referenced content correctly.

Publish the approved revision, making the publication scope explicit. Demonstrate whether it is being published to:

- One proposition
- One or more locales
- A specific environment
- A specific channel or delivery endpoint

If preview requires a custom frontend or preview integration, state that plainly.

### 22-27 minutes: Structured API delivery and analytics

Inspect a clean, readable API response. The payload should demonstrate structured content rather than one undifferentiated HTML body. Suggested fields include:

```json
{
  "articleId": "help-payment-004271",
  "topicFamilyId": "update-payment-method",
  "proposition": "peacock",
  "market": "us",
  "locale": "en-US",
  "revision": 12,
  "title": "How do I change my payment method?",
  "steps": [],
  "billingProviders": [],
  "canonicalUrl": "/help/article/how-do-i-change-my-payment-method"
}
```

Trace the same published article to the following consumers:

- **Help Centre:** renders the appropriate structured fields and proposition presentation.
- **Search:** indexes only authorized, published content for the correct proposition and locale.
- **Chatbot:** retrieves the applicable article, constructs an answer and cites or links to the source.
- **Adobe Analytics:** receives the stable article ID and useful dimensions such as proposition, market, locale and revision.

Clarify system responsibilities. The CMS provides governed content, stable identifiers, metadata and delivery APIs. Consumer applications implement presentation, indexing, retrieval, caching and analytics event emission, unless a separate product or integration provides those functions.

Also explain content propagation. Publishing and rollback may need to trigger search reindexing, chatbot cache invalidation and frontend cache purging.

### 27-30 minutes: Salesforce Knowledge migration

Show one representative article migrated from Salesforce Knowledge alongside:

- Its source record
- The transformed target content
- Its legacy/source identifier
- Validation results
- Any issues requiring editorial review

Summarize the broader migration process and conclude by returning to the customer-facing article.

## 6. Recommended Help Article content model

| Area | Suggested fields | Purpose |
| --- | --- | --- |
| Identity | Immutable article ID, topic-family ID, slug | Maintains continuity across systems and relates proposition-specific answers. |
| Applicability | Proposition, market, locale, audience, product, billing provider | Ensures consumers retrieve the correct guidance. |
| Content | Title, summary, ordered steps, conditional sections, CTA, related content | Enables consistent structured delivery across channels. |
| Governance | Owner, workflow state, approver, revision, review date | Supports accountability and content lifecycle management. |
| Discovery | Topic, customer intent, taxonomy, keywords, search synonyms | Supports findability and retrieval. |
| Analytics | Stable analytics ID and reporting dimensions | Supports durable measurement independent of titles and URLs. |
| Migration lineage | Salesforce record ID, legacy URL, migration batch, source revision | Supports reconciliation, auditing and redirect mapping. |

### Identity design

Avoid using titles, slugs or URLs as the primary identity. Those values may change during editorial work or localisation.

Use:

- An immutable `articleId` for the specific content item
- A stable `topicFamilyId` to connect related answers to the same customer intent
- Explicit proposition, market and locale metadata
- A revision or publication version for traceability

This enables Adobe Analytics and downstream systems to retain reporting continuity even if an article is renamed or its URL changes.

## 7. Where AI is most valuable

AI should be positioned as a collection of controlled editorial accelerators rather than a single autonomous author.

| Opportunity | Value | Recommended guardrail |
| --- | --- | --- |
| Plain-language improvement | Makes articles clearer and easier to scan. | Preserve business rules, interface labels, links and provider names; show a diff before acceptance. |
| Structured-content conversion | Converts prose into summaries, steps, warnings and FAQs. | Validate output against the content schema and require editor review. |
| Localisation assistance | Produces first-draft translations using approved terminology. | Require local-market review and prevent automatic publication. |
| Metadata suggestions | Proposes taxonomy, customer intent, keywords and synonyms. | Restrict values to controlled vocabularies where appropriate. |
| Consistency checking | Flags contradictions, missing steps, stale labels and inconsistent terminology. | Present issues as findings, not automatic corrections. |
| Reuse discovery | Identifies similar passages that might become reusable content. | Have a content architect decide whether ownership and lifecycle are truly shared. |
| Migration mapping | Maps Salesforce fields and HTML fragments to the new structured model. | Combine deterministic rules, validation and exception queues with human review. |
| Migration quality assurance | Identifies broken links, duplicate articles, missing metadata and suspicious transformations. | Retain source-to-target lineage and measurable reconciliation reports. |

### Recommended live AI moments

The two strongest live AI examples are:

1. Improve a passage for clarity while explicitly preserving factual instructions.
2. Generate a draft translation using a controlled glossary, then route it for human review.

Migration AI is valuable but more reliable as a prepared example because live migrations can consume time and produce unpredictable output.

### What AI should not decide

AI should not independently:

- Invent payment processes or provider exceptions
- Determine that one market's instructions apply to another
- Publish content without governed review
- Create the authoritative stable identifier
- Set permissions or proposition boundaries
- Decide whether high-impact shared content should update every proposition

The strongest AI message for this scenario is restraint: the system increases editorial speed without weakening control over payment guidance.

## 8. Proposed Salesforce Knowledge migration approach

### Phase 1: Discovery and inventory

- Inventory articles, article types, languages and publication states.
- Identify categories, audiences, data categories, permissions and ownership.
- Analyze rich text, attachments, embedded media and internal links.
- Identify duplicates, near-duplicates, obsolete articles and proposition overlap.
- Establish volume, quality baselines and migration acceptance criteria.

### Phase 2: Content mapping

- Map Salesforce article types and fields to the target CMS schemas.
- Define transformation rules for HTML, lists, tables, accordions and links.
- Map taxonomy, proposition, market and locale.
- Define stable target identifiers and preserve Salesforce record IDs as lineage metadata.
- Decide how translations and related-article relationships will be represented.

### Phase 3: Automated transformation

- Extract source records through an approved Salesforce interface.
- Apply deterministic field and markup transformations.
- Use AI selectively for classification, structural recommendations and exception analysis.
- Generate source-to-target reconciliation records.

### Phase 4: Validation and editorial review

- Validate required fields and schema compliance.
- Test links, attachments and references.
- Compare source and target content.
- Route ambiguous or low-confidence transformations to editors.
- Confirm permissions and proposition assignments.
- Conduct sample-based and aggregate quality checks.

### Phase 5: Rehearsal and cutover

- Run one or more full migration rehearsals.
- Measure throughput, exception rates and content quality.
- Apply a content freeze or planned delta strategy.
- Migrate changes created since the previous extraction.
- Activate redirects from legacy URLs.
- Reindex search and refresh chatbot retrieval sources.
- Retain reports for audit and reconciliation.

### Migration points that require explicit answers

Do not imply that every Salesforce artifact transfers automatically. Clarify the proposed handling of:

- Historical versions
- Approval and audit history
- Comments and internal notes
- Attachments and embedded media
- Translation relationships
- Data-category visibility
- Existing article IDs
- Legacy URL redirects
- Archived and expired content

## 9. Capability and scope transparency

Every major capability should be classified during the demo:

| Label | Definition |
| --- | --- |
| Native | Available in the proposed product and edition as demonstrated. |
| Configuration | Requires content models, roles, workflows, locales, webhooks or other platform setup. |
| Integration/custom development | Requires implementation in a frontend, search engine, chatbot, analytics layer or middleware. |
| Additional licence | Requires another product, entitlement, AI service, translation service or premium feature. |

Examples that commonly require careful qualification include:

- Branded preview applications
- Adobe Analytics event implementation
- Search indexing and relevance configuration
- Chatbot retrieval and grounding
- Translation-provider integration
- AI models or editorial assistants
- Salesforce extraction and migration tooling
- Cache invalidation and downstream publishing automation

The precise classification must be confirmed for the selected CMS product, edition and proposed architecture.

## 10. Demo preparation checklist

### Content and data

- Prepare one Peacock article and one NOW article linked by a common topic family.
- Include realistic proposition, market, locale and billing-provider metadata.
- Prepare one reusable component with visible usage references.
- Create at least two article versions with a meaningful difference.
- Prepare a draft translation and approved terminology glossary.
- Prepare one migrated Salesforce Knowledge example with a validation report.

### Users and workflow

- Create an author account and an approver account.
- Configure a clear draft-review-approved-published workflow.
- Prepare proposition-scoped roles or spaces for the separation demonstration.
- Confirm that the rollback behavior is understood and rehearsed.

### Delivery integrations

- Have the Help Centre preview open and authenticated.
- Prepare a readable API query or explorer view.
- Prepare a search result tied to the article ID.
- Prepare a chatbot response that cites the published article.
- Prepare an Adobe Analytics data-layer or event-payload view.

### AI

- Use short, rehearsed prompts with explicit factual constraints.
- Ensure AI output is shown as a proposal requiring human action.
- Verify which AI capabilities are available in the proposed product today.
- Identify external models, services and licence dependencies.
- Have a deterministic fallback if the live AI output is slow or unsuitable.

### Presentation resilience

- Preload pages and authenticate accounts before the meeting.
- Use bookmarks or tabs arranged in demo order.
- Seed versions, comments, translations and approvals in advance.
- Keep screenshots or short recordings available for integration dependencies.
- Rehearse the live product portion to stay within 30 minutes.
- Assign a timekeeper and decide who answers architecture and licensing questions.

## 11. Suggested opening and closing

### Opening

> "Today we will follow one high-impact Help Centre change from authoring through delivery. The customer intent is the same across Peacock and NOW, but the actual payment journeys differ. We will show how the platform preserves those differences while providing shared structure, governance, localisation, AI assistance and multichannel delivery."

### Closing

> "We began with one customer question and two proposition-specific answers. We structured the content, reused only what was genuinely common, applied controlled variations, used AI with human review, approved and published the change, and delivered the same governed knowledge to the Help Centre, search, chatbot and analytics. The result is faster content operations without sacrificing proposition autonomy or customer trust."

## 12. Questions to anticipate in discussion

- What is the recommended tenancy or repository model for Peacock, NOW, WOW and SkyShowtime?
- Which users can see, edit, approve and publish content for each proposition?
- Can common components be centrally governed while proposition teams retain control?
- How are locale fallback and market inheritance handled?
- How does a downstream consumer know which article applies to a customer?
- What happens to consumers when an article is unpublished or rolled back?
- How quickly do search and chatbot systems receive a content change?
- Can a chatbot be restricted to published content for one proposition and market?
- How are preview URLs secured?
- Which identifiers remain stable across title, URL and translation changes?
- How does Adobe Analytics maintain reporting continuity across migration?
- What AI capability is included today, and what uses external services?
- Is customer or unpublished content used to train AI models?
- How are AI prompts, outputs and approvals audited?
- How much Salesforce history can be preserved?
- How will migration completeness and fidelity be measured?
- What is native, what must be configured and what must be built?

## 13. Final recommendation

The demo should feel like a controlled operational journey, not a CMS feature checklist. Spend the most time on the transitions that expose real architecture and governance:

- Shared structure to proposition-specific guidance
- AI suggestion to human editorial decision
- Draft to approved and published revision
- Published article to multiple downstream consumers
- Salesforce source record to validated target content

If NBC sees one content change pass credibly through those transitions, the demonstration will answer its deeper question: whether the proposed headless CMS can become a trusted, scalable knowledge foundation for multiple streaming propositions and customer-service channels.

## Reference examples

- [Peacock: How do I change my payment method or billing address?](https://www.peacocktv.com/help/article/how-do-i-change-my-payment-method)
- [NOW: Change your payment method or billing address](https://www.nowtv.com/gb/help/article/change-my-payment-method-or-billing-address)
