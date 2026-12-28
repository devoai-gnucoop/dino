---
title: External form-data relationships
tags: [forms, relationships, metrics, rxjs]
module: core.forms.form-schema-manager
ticket_id: DEVOTEST-8
updated_at: '2026-12-28'
---

# External form-data relationships

`FormSchemaManager.getExternalFormData` builds external form-data queries from eligible entries in
`FormSchemaDeps.deps_origin`. In single-form mode it emits one `RxDocument<FormData>[]` result
per eligible relationship, including placeholders for skipped queries. `getExternalData` returns
that stream alongside the metric-choice stream.

An eligible external dependency has a non-null `form_schema_ref_id` and at least one entry in
`fields_to_update`.

## Result slots

In single-form mode (`isList === false`), the outer result array follows the eligible
`deps_origin` order. Each inner array contains the documents returned for that relationship.

| Relationship state | Single-form result slot | Query executed |
| --- | --- | --- |
| Executes normally | Returned documents | Yes |
| Metric-filtered but skipped | `[]` placeholder | No |
| No eligible relationships | `null` | No |

The placeholder is required even when every relationship is skipped: `forkJoin` must still
produce one result per dependency so consumers can advance their dependency index without
shifting later results.

### Metric filtering

For a dependency with `filter_by_metric`, every listed metric must be active in
`MetricsService.activeMetrics` and have an entry in the nullable `metricSel` mapping. Otherwise
the query is skipped and the single-form result contains an empty array.

When all requirements are met, each metric adds a selector such as:

```ts
{project_ref_id: {$eq: selectedProject.id}}
```

Unfiltered relationships continue to execute normally. Non-choice single-form queries use
`limit: 1`; choice queries do not. Executed queries select the related `form_schema_ref_id` and
exclude documents with `is_deleted: true`, sorted by `created_at` descending. Query errors are
propagated rather than converted into empty results.

## List mode

List mode (`isList === true`) is intentionally different:

- Only choice relationships execute.
- Non-choice dependencies are omitted **without** placeholders.
- Metric filters are ignored.
- No `limit: 1` is added.

Therefore, list-mode result positions identify executed choice queries only; they are not
aligned with all `deps_origin` entries. Do not reuse the single-form placeholder assumption in
list-mode consumers.

## Consumer contract and pitfalls

Create/edit consumers advance `extDocsIdx` once for each eligible external dependency. In
single-form mode that index addresses the corresponding result slot, including an empty slot for
a skipped relationship.

Always use a nullish-safe slot read and check for documents before reading the first document:

```ts
const docs = changes?.[extDocsIdx];
const extFormData = docs?.length ? docs[0].toJSON().data : null;
```

An empty, missing, or deliberately short result must not cause an initialization exception.
Choice consumers must also bounds-check their slot before reading it.

See [CreateForm initialization](material-create-form.md) and
[EditForm initialization](material-edit-form.md) for field-population behavior.

[← Wiki home](../index.md)
