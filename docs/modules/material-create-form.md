---
title: CreateForm relationship initialization
tags: [forms, relationships, create-form, rxjs]
module: material.create-form
ticket_id: DEVOTEST-8
updated_at: '2026-12-28'
---

# CreateForm relationship initialization

`CreateForm` (`dino-create-form`) loads external relationship data during initialization through
`FormSchemaManager.getExternalData`. After the schema dependencies, metric selection, initialized
state, and renderer form group have emitted (a null metric selection is valid), its subscription
zips the form-data and metric-choice result streams and applies relationship values to the form
context.

## Non-choice relationships

The subscriber walks eligible `deps_origin` entries in order and advances `extDocsIdx` once per
entry. For each non-choice relationship it reads its result slot defensively:

```ts
const docs = changes?.[extDocsIdx];
const extFormData = docs?.length ? docs[0].toJSON().data : null;
```

For every field in `fields_to_update`:

- The field is first set to `null`, clearing stale or pre-existing initialization values.
- A present field value from the related document replaces that `null`.
- Repeating-slide or choice-origin data can add a fixed choices origin when applicable.
- An empty, skipped, or missing result leaves the field `null`; it must not throw or borrow data
  from another relationship's result slot.

If new choices origins are produced, the component serializes an updated form through
`formChanges`. Otherwise it patches the accumulated external context into the existing form
group.

## Initialization safety

Both producer placeholders and defensive consumers are required. A skipped metric-filtered
relationship produces an empty single-form result slot, while a short or otherwise incomplete
`changes` array can still occur at a consumer boundary. Optional slot access and a `docs?.length`
check prevent `undefined.length` failures without changing query execution.

The metric-choice branches are bounds-checked separately. Metric documents are only processed
when their inner array is non-empty.

See [External form-data relationships](form-schema-manager.md) for the producer's single-form and
list-mode contracts, and [EditForm initialization](material-edit-form.md) for the matching
edit-form behavior.

[← Wiki home](../index.md)
