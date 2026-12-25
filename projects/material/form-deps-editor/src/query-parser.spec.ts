/**
 * @license
 * Copyright (C) Gnucoop soc. coop.
 *
 * This file is part of the Dino (dino).
 *
 * Dino (dino) is free software: you can redistribute it and/or
 * modify it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the License,
 * or (at your option) any later version.
 *
 * Dino (dino) is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero
 * General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with Dino (dino).
 * If not, see http://www.gnu.org/licenses/.
 *
 */

import {jsConditionToQuery} from './query-parser';

describe('jsConditionToQuery', () => {
  const availableFields = {name: {}, age: {}};

  it.each(['= "x"', '== "x"', '!= "x"', '< "x"', '<= "x"', '> "x"', '>= "x"'])(
    'returns an error instead of throwing for the leading operator in %s',
    formula => {
      expect(() => jsConditionToQuery(formula, availableFields)).not.toThrow();
      expect(jsConditionToQuery(formula, availableFields)).toEqual({
        error: 'operator not allowed',
      });
    },
  );

  it.each(['||', '&&'])('returns an error when an operator follows %s', logicalOperator => {
    const formula = `name == "x" ${logicalOperator} = "y"`;

    expect(() => jsConditionToQuery(formula, availableFields)).not.toThrow();
    expect(jsConditionToQuery(formula, availableFields)).toEqual({
      error: 'operator not allowed',
    });
  });

  it.each([
    ['name == "x" ||', 'Missing operator or value'],
    ['name == "x" &&', 'Missing operator or value'],
    ['&& name == "x"', 'Operators and/or not allowed in that position.'],
    ['"x"', 'Token with value not allowed in that position.'],
    ['age > 1 < 5', 'operator not allowed'],
    ['name == "x" == "y"', 'operator not allowed'],
    ['name == "x" age == 5', 'Operators and/or not allowed in that position.'],
    ['name && age == 5', 'Operators and/or not allowed in that position.'],
    ['name == && age == 5', 'Operators and/or not allowed in that position.'],
  ])('returns an error instead of throwing for the malformed formula %s', (formula, error) => {
    expect(() => jsConditionToQuery(formula, availableFields)).not.toThrow();

    const result = jsConditionToQuery(formula, availableFields);
    expect(result.error).toEqual(expect.any(String));
    expect(result.error.length).toBeGreaterThan(0);
    expect(result).toEqual({error});
  });

  it('retains the query for a valid simple condition', () => {
    expect(jsConditionToQuery('name == "x"', availableFields)).toEqual({name: {$eq: 'x'}});
  });

  it('retains the $or query for a valid compound condition', () => {
    expect(jsConditionToQuery('name == "x" || name == "y"', availableFields)).toEqual({
      $or: [{name: {$eq: 'x'}}, {name: {$eq: 'y'}}],
    });
  });

  it('retains the $and query for a valid compound condition', () => {
    expect(jsConditionToQuery('name == "x" && name == "y"', availableFields)).toEqual({
      $and: [{name: {$eq: 'x'}}, {name: {$eq: 'y'}}],
    });
  });

  it('retains valid compound conditions using another available field', () => {
    expect(jsConditionToQuery('name == "x" && age >= 18', availableFields)).toEqual({
      $and: [{name: {$eq: 'x'}}, {age: {$gte: 18}}],
    });
    expect(jsConditionToQuery('age < 18 || age >= 18', availableFields)).toEqual({
      $or: [{age: {$lt: 18}}, {age: {$gte: 18}}],
    });
  });
});
