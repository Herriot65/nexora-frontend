import test from 'node:test';
import assert from 'node:assert/strict';
import {FormulaError, evaluateFormula, parseFormula} from '../src/lib/formula.js';
import {computeFormula, formulaProblem} from '../src/lib/tradeCustomFields.js';

const run = (text, values = {}) => evaluateFormula(parseFormula(text), name => values[name] ?? null);

test('formulas follow arithmetic order and the listed functions', () => {
  assert.equal(run('1 + 2 * 3'), 7);
  assert.equal(run('(1 + 2) * 3'), 9);
  assert.equal(run('-{A} + 1', {A: 4}), -3);
  assert.equal(run('round({A} / 3, 2)', {A: 10}), 3.33);
  assert.equal(run('if({A} > 0, 1, 0)', {A: -2}), 0);
  assert.equal(run('max(1, {A}, 3)', {A: 5}), 5);
  assert.equal(run('{A} / 0', {A: 1}), null);
  assert.equal(run('{Missing} + 1'), null);
});

test('formulas refuse anything but names in braces, numbers and operators', () => {
  for (const bad of ['alert(1)', '{A', '1 +', 'a.b', '`x`']) assert.throws(() => parseFormula(bad), FormulaError, bad);
});

test('formula fields read trade values and other custom fields', () => {
  const score = {id: 1, field_type: 'rating', label: 'Focus'};
  const formula = {id: 2, field_type: 'formula', label: 'Weighted', config: {expression: '{PnL R} * {Focus}'}};
  assert.equal(computeFormula(formula, {pnl_r: '1.5', custom_fields: {1: 4}}, [score, formula]), 6);
  const hold = {id: 3, field_type: 'formula', label: 'Hold', config: {expression: '{Hold minutes}'}};
  assert.equal(computeFormula(hold, {entry_datetime: '2026-01-01T10:00:00Z', exit_datetime: '2026-01-01T10:45:00Z'}, [hold]), 45);
  assert.equal(formulaProblem('{Focus} * 2', [score]), '');
  assert.match(formulaProblem('{Nope}', [score]), /no field named/);
});
