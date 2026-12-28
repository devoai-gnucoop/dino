---
title: EditForm relationship initialization
tags: [forms, relationships, edit-form, rxjs]
module: material.edit-form
ticket_id: DEVOTEST-8
updated_at: '2026-12-28'
---

# EditForm relationship initialization

`EditForm` (`dino-edit-form`) resolves the current form data and schema, then uses
`FormSchemaManager.getExternalData` to initialize relationship-backed fields. Its subscription
combines the schema dependencies, metric selection, initialized state, and renderer form group
(a null metric selection is valid), and zips the external form-data and metric-choice streams.

## Non-choice relationships

Eligible external dependencies are processed in `deps_origin` order. `extDocsIdx` advances once
per eligible entry, matching the single-form result slots produced by the schema manager.

For each non-choice relationship, the subscriber safely reads the current slot and derives form
data only when documents are present:

```ts
const docs = changes?.[extDocsIdx];
const extFormData = docs?.length ? docs[0].toJSON().data : null;
```

Each field in `fields_to_update` is reset to `null` before its related value is considered. A
present value populates the field; a skipped, empty, or missing result leaves it `null`. This
prevents both initialization crashes and stale values or data shifted from a later relationship.
Repeating-slide and choice-origin handling remains available when the related data supplies it.

When choices origins are added, the updated schema is serialized into `formChanges`. Without new
choices origins, the external context is patched into the existing form group.

## Initialization safety

The empty-array placeholder for a skipped single-form query preserves positional alignment, but
the subscriber must still tolerate an absent slot or a deliberately short `changes` array.
Choice branches use their own bounds checks, and metric-choice documents are processed only from
non-empty arrays.

These changes affect create/edit consumption only. List-mode relationship queries retain their
existing omission behavior.

See [External form-data relationships](form-schema-manager.md) for query and result slot
semantics, and [CreateForm initialization](material-create-form.md) for the matching create-form
behavior.

[← Wiki home](../index.md)
