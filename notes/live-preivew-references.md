# Live Preview & Content References in CMS SaaS

**Yes, that is accurate for referenced (shared) content.** 

Here is why that happens, along with the key distinction between **Content References** and **Inline Components**:

---

### 1. How Live Preview Resolves Content

When an editor previews a page in SaaS CMS, the CMS loads the front-end application in an iframe and passes URL query parameters including:
* `key` (Content GUID)
* `ver` (Specific draft version number)
* `loc` (Locale)
* `preview_token` (JWT for authenticating against Optimizely Graph)

The front-end queries Optimizely Graph using `Authorization: Bearer <preview_token>` to fetch that exact draft version (`ver`) of the root page/content item.

---

### 2. Content References vs. Inline Components

The way nested content behaves in preview depends on whether it is an **independent referenced entity** or an **inline component**:

| Type | How It Is Stored | Preview Behavior |
|---|---|---|
| **Inline Components / Elements** (e.g., Visual Builder outline, inline blocks in content areas) | Stored directly within the parent item's draft payload | **Pulls latest draft automatically**, because the data lives inside the parent's version snapshot. |
| **Content References / Shared Blocks** (e.g., `ContentReference`, `List<ContentReference>`, or shared blocks in a Content Area linked via `cms://content/{guid}`) | Stored as pointers to separate, independent content items | **Resolves to the Published version by default**. Graph resolves the pointer to the target item's active published state unless explicitly queried otherwise. |

---

### 3. Why Content References Default to Published

1. **Independent Lifecycles:** Shared blocks and referenced pages have their own version trees and publish states independent of the parent page referencing them.
2. **Graph Reference Expansion:** When Optimizely Graph expands a reference field (e.g., `item { ... }`), it resolves the referenced entity using standard delivery rules. Without explicit version targeting on that child node, it serves the latest published version.
3. **Preventing Broken Previews:** If an author is actively editing an unrelated draft of a shared global block (like a global header, payment step, or shared disclaimer), pages referencing that block default to the stable published version rather than rendering someone else's work-in-progress.

---

### 4. Practical Implications & Best Practices

* **For 1:1 Page Content:** Use **inline components** (or Visual Builder elements) so all edits stay in sync with the parent page's draft and preview in real-time.
* **For Shared / Reusable Content:** Inform editors that changes made to a standalone shared block will not reflect in parent page previews until that shared block is published (or unless the front-end preview query specifically fetches drafts with `preview: true`).