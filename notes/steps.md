I'll pull up the context on this content type before proposing a change.Found it — NbcStepGroupBlock. Let me look at the full definition before proposing the change.Only one instance exists (Global Payment Steps, 4 steps), so this is a safe change to make now. Creating a proper repeatable step component first:Now migrating the existing block's four steps out of the JSON field:The property is defined correctly — the nested array is getting mangled in transit, so I'll push the migration through code instead:Component-array items aren't accepting values through the API on this instance, so I'll switch the field to a restricted content area — same authoring benefit, fully supported:That format works. Now migrating the real block and cleaning up the test item:Done — stepsJson is no longer the field authors have to fill in.
What changed
1. New component: NbcInstructionStep ("NBC Instruction Step")

























FieldTypeNotesStep TitleString (localized, searchable)Optional short label, max 120 charsStep InstructionsRich text (localized, required)Normal editor — bold the UI labels customers clickStep LinkLinkOptional page picker / URL per step
2. NbcStepGroupBlock now has a "Steps" field — a content area restricted to NbcInstructionStep, max 15 items, localized. Authors click + Add → NBC Instruction Step, type into real fields, and drag to reorder. stepNumber is gone deliberately: numbering comes from list order, so authors can't create gaps or duplicates when they reorder.
3. stepsJson is now optional and renamed to "Legacy Steps JSON (deprecated — use Steps)" rather than deleted, so nothing breaks mid-migration.
4. Migrated the one existing instance — "Global Payment Steps" (4 Peacock payment steps) now has them as proper Step blocks. This is sitting as draft version 271; review and publish it when you're happy.
Two things to close out

Front-end: your renderer still reads stepsJson. Point it at steps (each item exposes stepTitle, stepBody, ctaLink) before you remove the legacy field. In Graph, steps resolves as a typed collection rather than an opaque JSON scalar — so step text becomes searchable and facetable, which the JSON blob never was. That's a real win for a help centre with ~1,000 articles across 18+ languages.
Then delete stepsJson from the content type once the published version and the renderer are both on steps.

One note for the wider model: I also tried the tighter "array of component" property type first, but this instance's content API rejects values for it, so the content area is the working pattern here. If you have other JSON-typed fields in the NBC set, I'd apply the same treatment — say the word and I'll audit them.