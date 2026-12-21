import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanFieldOrder, fieldRole, findRoleField, isExitReasonField, sideFieldDirection, sideRole } from '../src/lib/tradeCustomFields.js';
import { journalPayload } from '../src/journals/journalConfiguration.js';

const select = (id, label, extra = {}) => ({ id, label, field_type: 'select', options: ['A'], ...extra });

test('a field with a role keeps its feature after a rename', () => {
  const renamed = select(1, 'Why I closed', { role: 'exit_reason' });
  assert.equal(isExitReasonField(renamed), true);
  assert.equal(sideFieldDirection(select(2, 'Long labels', { role: 'side_buy' })), 'BUY');
  assert.equal(sideFieldDirection(select(3, 'Short labels', { role: 'side_sell' })), 'SELL');
});

test('fields without a role are still matched by their original label', () => {
  assert.equal(fieldRole(select(1, ' Exit Reason ')), 'exit_reason');
  assert.equal(fieldRole(select(2, 'BUY side labels')), 'side_buy');
  assert.equal(fieldRole({ id: 3, label: 'Exit reason', field_type: 'text' }), null);
  assert.equal(fieldRole(select(4, 'Setup quality')), null);
});

test('the field carrying the role wins over an older field with the same label', () => {
  const fields = [select(1, 'Exit reason'), select(2, 'Close reason', { role: 'exit_reason' })];
  assert.equal(findRoleField(fields, 'exit_reason').id, 2);
  assert.equal(findRoleField([select(1, 'Exit reason')], 'exit_reason').id, 1);
  assert.equal(findRoleField([], 'side_sell'), null);
  assert.equal(sideRole('SELL'), 'side_sell');
  assert.equal(sideRole('BUY'), 'side_buy');
});

test('field order keeps only known slots, once each', () => {
  assert.deepEqual(cleanFieldOrder(['asset', 'custom-12', 'asset', 'trade-exit-reason', 'Bad Id', 7, 'screenshots']), ['asset', 'custom-12', 'trade-exit-reason', 'screenshots']);
  assert.deepEqual(cleanFieldOrder(null), []);
  assert.equal(cleanFieldOrder(Array.from({ length: 300 }, (_, i) => `custom-${i}`)).length, 200);
});

test('journal entry defaults are sent with the journal settings', () => {
  assert.deepEqual(journalPayload({ entryRiskUnit: 'USD', entryPnlUnit: 'R', ratingStyle: 'stars', name: 'Live' }), { name: 'Live', entry_risk_unit: 'USD', entry_pnl_unit: 'R', rating_style: 'stars' });
});
