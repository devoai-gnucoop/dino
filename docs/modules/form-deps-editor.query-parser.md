---
title: Metric filter query parser
tags: [form-deps-editor, metrics, query-parser, vitest]
module: form-deps-editor.query-parser
ticket_id: DEVOTEST-2
updated_at: '2026-12-25'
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

For the malformed comparison-operator cases covered by this change, parsing
returns an object with an `error` key instead of throwing. Callers must inspect
that key rather than treating every result as a query selector.

Comparison operators (`=`, `==`, `===`, `!=`, `!==`, `<`, `<=`, `>`, `>=`) are
valid only immediately after a field. A leading comparison operator, or one
following `&&` or `||`, returns exactly:

```ts
{error: 'operator not allowed'}
```

The guard checks that a field name and its condition object exist before the
operator is assigned. It does not alter tokenizer or valid logical-query
behavior.

Other malformed input also returns errors rather than throwing: invalid values
return `Token with value not allowed in that position.`, incomplete conditions
return `Missing operator or value`, and invalid logical-operator combinations
return their specific parser error messages.

## Queries and values

`&&` and `||` produce `$and` and `$or` arrays respectively. Mixing logical
operators is rejected. Values can be strings, numbers, booleans, `null`, or
`undefined`; numbers and booleans are coerced except for `metric_data.*` fields,
where they remain strings.

For example, with `availableFields = {name: {}}`:

```ts
jsConditionToQuery('name == "x"', availableFields);
// {name: {$eq: 'x'}}

jsConditionToQuery('name == "x" || name == "y"', availableFields);
// {$or: [{name: {$eq: 'x'}}, {name: {$eq: 'y'}}]}
```

## Editor integration

`FormDepsEditor.getQueryForMetric` passes `row.filter_by` and the selected
metric's collection-schema `properties` to the parser, then stores the complete
result in `row.query_selector`. The filter column displays
`query_selector.error` inline beneath the input.

If no filter is present, the selector is `undefined`. If a metric is required
but not selected, the selector is `{error: 'Select a metric'}`. On the write
path, selectors containing an `error` key are omitted rather than persisted.

## Tests

`query-parser.spec.ts` covers leading comparison operators, operators after both
`&&` and `||`, and valid simple, `$or`, and `$and` controls. Malformed cases
assert both that parsing does not throw and that the result equals the expected
error object.

Run the material tests with `yarn test:ci:material` after installing
dependencies.
