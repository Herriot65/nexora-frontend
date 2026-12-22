import test from 'node:test';
import assert from 'node:assert/strict';
import { archivedChoices, normalizeField, optionId, optionLabel, optionPayload } from '../src/lib/tradeCustomFields.js';

const field = normalizeField({ id: 7, field_type: 'select', options: [
  { id: 'o_tp0001', label: 'TP', archived: false },
  { id: 'o_sl0002', label: 'SL', archived: false },
  { id: 'o_old003', label: 'Trailing', archived: true },
] });

test('active labels feed the pickers and archived choices stay readable', () => {
  assert.deepEqual(field.options, ['TP', 'SL']);
  assert.equal(optionLabel(field, 'o_old003'), 'Trailing');
  assert.equal(optionLabel(field, 'o_tp0001'), 'TP');
  assert.equal(optionLabel(field, 'Manual'), 'Manual');
  assert.equal(optionLabel(field, ''), '');
});

test('a picked label is stored as its choice ID', () => {
  assert.equal(optionId(field, 'SL'), 'o_sl0002');
  assert.equal(optionId(field, 'Trailing'), 'o_old003');
  assert.equal(optionId(field, 'Unknown'), 'Unknown');
});

test('edits keep IDs for kept, renamed and reordered choices', () => {
  assert.deepEqual(optionPayload(field, ['Take profit', 'SL']), [{ id: 'o_tp0001', label: 'Take profit' }, { id: 'o_sl0002', label: 'SL' }]);
  assert.deepEqual(optionPayload(field, ['SL', 'TP']), [{ id: 'o_sl0002', label: 'SL' }, { id: 'o_tp0001', label: 'TP' }]);
  assert.deepEqual(optionPayload(field, ['TP', 'SL', 'Manual']), [{ id: 'o_tp0001', label: 'TP' }, { id: 'o_sl0002', label: 'SL' }, 'Manual']);
  assert.deepEqual(optionPayload(field, ['SL']), [{ id: 'o_sl0002', label: 'SL' }]);
});

test('older string options still work, with the text as their ID', () => {
  const legacy = normalizeField({ id: 8, field_type: 'select', options: ['Long', 'Short'] });
  assert.deepEqual(legacy.options, ['Long', 'Short']);
  assert.equal(optionId(legacy, 'Short'), 'Short');
  assert.equal(optionLabel(legacy, 'Long'), 'Long');
  assert.deepEqual(optionPayload(legacy, ['Long', 'Sell short']), ['Long', 'Sell short']);
  assert.equal(normalizeField({ id: 9, field_type: 'text' }).optionItems, undefined);
});

test('archived choices are listed for the settings, and restoring one keeps its ID', () => {
  assert.deepEqual(archivedChoices(field), [{ value: 'Trailing', label: 'Trailing' }]);
  assert.deepEqual(archivedChoices(normalizeField({ id: 3, field_type: 'select', options: ['A'] })), []);
  assert.deepEqual(archivedChoices(null), []);
  // Restoring sends the label back; the server matches it to the archived choice by name.
  assert.deepEqual(optionPayload(field, ['TP', 'SL', 'Trailing']), [{ id: 'o_tp0001', label: 'TP' }, { id: 'o_sl0002', label: 'SL' }, 'Trailing']);
});
