---
name: form-deps-query-parser
description: Use when changing the form-deps-editor metric filter parser (query-parser.ts) or its Vitest spec. Covers jsConditionToQuery formula-to-query translation, its {error} results instead of throws, and how to run its tests.
metadata:
  tracked_globs: "projects/material/form-deps-editor/src/query-parser.ts projects/material/form-deps-editor/src/query-parser.spec.ts"
---
# Form deps query parser

`query-parser.ts` translates a JS-like filter formula into a Mongo-style query
selector. Its only export is `jsConditionToQuery(formula, availableFields)`;
`availableFields` is the metric collection schema's `properties` object.

## Behavior checklist

- **Never throws.** Malformed input returns `{error: '<message>'}`. Lexer failures
  (unterminated string, unrecognized token, leading whitespace) become an `Error`
  token inside `tokenize`, returned as `{error: <lexer message>}`; parser failures
  are returned objects. Callers must check the result for an `error` key
  (`getQueryForMetric` in `form-deps-editor.ts` stores the whole result in
  `row.query_selector`; its `row.hasError` check is commented out).
- **Comparison operators** (`= == === != !== < <= > >=`) map to `$eq $ne $lt $lte
  $gt $gte` and are only valid immediately after a field. A leading operator, or an
  operator after `&&`/`||` (even a completed condition), returns
  `{error: 'operator not allowed'}`.
- **Values** allowed after an operator: string, number, boolean, `null`, `undefined`.
  Anything else returns `{error: 'Token with value not allowed in that position.'}`;
  a missing value/operator at end of input returns `{error: 'Missing operator or value'}`.
- **Logical operators:** `&&` builds `$and`, `||` builds `$or`. Mixing both in one
  formula is rejected (`use same operator in expression` / `Use only one type of
  operator and/or in the formula.`); `||` in an incomplete condition returns
  `Operators and/or not allowed in that position.`
- **Coercion:** numbers and booleans are coerced (`+tok.text`, `JSON.parse`) except
  for `metric_data.*` fields, where they stay strings. `null` -> `null`,
  `undefined` -> `undefined`; quoted strings have their quotes stripped.
- **Fields:** must be keys of `availableFields`; for dotted names only the first
  segment is checked. Unknown identifiers are lexer errors, surfaced as `{error}`.

## Tests

- Spec lives beside the parser as `query-parser.spec.ts` (Vitest, `describe`/
  `it.each` on `jsConditionToQuery`); every source file needs the AGPL license header.
  Keep malformed-input cases assertion pairs: `expect(...).not.toThrow()` plus an
  `toEqual({error: ...})` check, and keep valid simple/`$or`/`$and` controls to
  guard the query shapes.
- Run with `yarn test:ci:material` (Angular `unit-test` builder, `runner: vitest`,
  `runnerConfig: true` -> `vitest-base.config.ts`, setup `vitest-setup.ts`).
  The suite cannot run without installed `node_modules` (`yarn` may also be absent
  on `PATH`); assert parser behavior with direct calls in that case.
