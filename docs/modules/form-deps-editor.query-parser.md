---
title: Metric filter query parser
tags: [form-deps-editor, metrics, query-parser, vitest]
module: form-deps-editor.query-parser
ticket_id: DEVOTEST-2
updated_at: '2026-12-24'
---
# Metric filter query parser

`query-parser.ts` translates a metric's `filter_by` formula into a Mongo-style
query selector. Its public entry point is:

```ts
jsConditionToQuery(formula, availableFields)
```

`availableFields` is the selected metric collection schema's `properties` object.
Field names must be keys of that object; for dotted names, only the first segment
is checked.

## Results and errors

Valid input returns a query object. Malformed input returns an inline object such
as `{error: 'operator not allowed'}` instead of throwing; callers must check for
an `error` key.

Comparison operators (`=`, `==`, `===`, `!=`, `!==`, `<`, `<=`, `>`, `>=`) must
follow a field with an active field condition. A leading operator, or one after
`&&` or `||`, returns `{error: 'operator not allowed'}`. The guard is local to
comparison-operator assignment and does not change tokenizer or logical-query
behavior.

`&&` and `||` produce `$and` and `$or` arrays respectively. Mixing logical
operators is rejected. Values can be strings, numbers, booleans, `null`, or
`undefined`; numbers and booleans are coerced except for `metric_data.*` fields,
where they remain strings.

## Editor integration

`FormDepsEditor.getQueryForMetric` stores the parser result in
`row.query_selector`. The filter column displays `query_selector.error` inline.
When relationships are persisted, selectors containing an error are omitted
rather than saved.

## Tests

`query-parser.spec.ts` contains direct Vitest tests for leading operators,
operators after `&&` and `||`, and valid simple, `$or`, and `$and` controls.
Run the focused material suite with `yarn test:ci:material`.
