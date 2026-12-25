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

Malformed metric filter expressions return an object with an `error` key instead
of throwing. Callers must inspect that key rather than treating every result as a
query selector. A valid condition has the form `field comparison-operator value`;
compound conditions require `&&` or `||` between complete conditions.

Comparison operators (`=`, `==`, `===`, `!=`, `!==`, `<`, `<=`, `>`, `>=`) are
valid only immediately after a field. A leading comparison operator, a repeated
comparison operator, an operator after a completed value, or one following `&&`
or `||` returns exactly:

```ts
{error: 'operator not allowed'}
```

The parser also rejects these malformed forms:

- trailing logical operators, such as `name == "x" ||` and `name == "x" &&`, with
  `{error: 'Missing operator or value'}`;
- a leading logical operator, such as `&& name == "x"`, with
  `{error: 'Operators and/or not allowed in that position.'}`;
- a value without a field, such as `"x"`, with
  `{error: 'Token with value not allowed in that position.'}`;
- adjacent conditions without a logical separator, such as
  `name == "x" age == 5`, with
  `{error: 'Operators and/or not allowed in that position.'}`;
- an incomplete field condition before `&&`, such as `name && age == 5`, with
  the same logical-position error;
- a comparison operator without a value before `&&`, such as
  `name == && age == 5`, with the same logical-position error.

For example, `age > 1 < 5` and `name == "x" == "y"` are rejected as repeated or
misplaced comparison operators with `{error: 'operator not allowed'}`. Other
invalid values return `Token with value not allowed in that position.`, incomplete
conditions return `Missing operator or value`, and invalid logical-operator
combinations return their specific parser error messages. The tokenizer and valid
logical-query behavior are unchanged.

## Queries and values

`&&` and `||` produce `$and` and `$or` arrays respectively. Mixing logical
operators is rejected. Values can be strings, numbers, booleans, `null`, or
`undefined`; numbers and booleans are coerced except for `metric_data.*` fields,
where they remain strings.

For example, with `availableFields = {name: {}, age: {}}`:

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
`&&` and `||`, and a nine-case malformed-formula regression table: trailing `||`
and `&&`, leading `&&`, a bare value, two repeated-operator forms, adjacent
conditions, a field without a comparison, and a comparison operator followed by
`&&`. Available fields include both `name` and `age`; valid simple, `$or`, `$and`,
and `age` compound controls retain their exact expected query objects. Malformed
cases assert both that parsing does not throw and that the result contains a
nonempty string `error` equal to the expected error object.

Run the material tests with `yarn test:ci:material` after installing
dependencies.
