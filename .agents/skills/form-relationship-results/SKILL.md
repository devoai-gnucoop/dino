---
name: form-relationship-results
description: Use when changing FormSchemaManager.getExternalFormData/getExternalData relationship queries, or the relationship subscribers in material CreateForm/EditForm that consume their results.
metadata:
  tracked_globs: "projects/core/forms/src/form-schema-manager.ts projects/core/forms/src/form-schema-manager.spec.ts projects/material/create-form/src/create-form.ts projects/material/create-form/src/create-form.spec.ts projects/material/edit-form/src/edit-form.ts projects/material/edit-form/src/edit-form.spec.ts"
---

# Form relationship query results

Checklist for the relationship-data pipeline: `FormSchemaManager` produces result slots,
`CreateForm`/`EditForm` subscribers consume them by position.

## Producer: `getExternalFormData(fschemadeps, isList, metricSel)`

- Returns `Observable<RxDocument<FormData>[][] | null>` built with `forkJoin`: **one inner
  array per eligible `DepsOrigin`, in `deps_origin` order**. Eligible = has
  `form_schema_ref_id`, non-empty `fields_to_update`.
- Consumers `zip` it with `metricOptSource` and read `originData[0]` (form data) and
  `originData[1]` (metrics).

## Single-form mode (`isList === false`)

- Non-choice relationships get `limit: 1`; choice relationships (`is_choice: true`) get no limit.
- A dependency with `filter_by_metric` is **skipped** when any of its metrics is inactive
  (`MetricsService.activeMetrics`) or missing from `metricSel`.
- A skipped query still pushes an `obsOf([])` **placeholder**, so result slots stay aligned with
  `deps_origin`. Never drop skipped queries from the array — that shifts every later slot.
- When the filter does apply, the selector gets `<metric>_ref_id: {$eq: metricSel[metric].id}`.

## List mode (`isList === true`)

- Only `is_choice` relationships execute; metric filters are ignored; no `limit` is set.
- Skipped non-choice dependencies are omitted **without** a placeholder — list-mode slots are
  therefore *not* aligned with `deps_origin`.

## Consumers (CreateForm / EditForm subscribers)

- Always guard before indexing. Use `changes?.[extDocsIdx]`,
  `docs?.length ? docs[0].toJSON().data : null`, and `if (metricDocs.length)` before
  `metricDocs[0]`.
- Never read `changes[extDocsIdx].length` or `metricDocs[0]` unguarded: empty placeholders and
  deliberately short result arrays yield `undefined` and throw (`undefined.length` crashes were
  the DEVOTEST-8 bug).
- Advance `extDocsIdx` once per eligible `DepsOrigin`, matching the producer's ordering.

## Tests

- Regression specs cover skipped first/middle/last dependencies, inactive metrics, list mode, and
  deliberately short result arrays.
