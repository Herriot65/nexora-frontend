import test from 'node:test';
import assert from 'node:assert/strict';
import { journalRows } from '../src/lib/journalRows.js';

const trade = (journal, pnl_r, extra = {}) => ({ journal, pnl_r, exit_datetime: '2026-12-01T10:00:00Z', ...extra });
const usd = { id: 1, name: 'Live USD', currency: 'USD' }, eur = { id: 2, name: 'Live EUR', currency: 'EUR' };

test('each journal gets its own R results and money in its own currency', () => {
  const rows = journalRows([
    trade(usd, 2, { pnl_amount: '200' }), trade(usd, -1, { pnl_amount: '-100' }), trade(usd, 0, { effective_status: 'BE' }),
    trade(eur, 1.5, { pnl_amount: '150' }), trade(eur, null, { exit_datetime: null }), trade(eur, null),
  ]);
  const live = rows.find(row => row.id === '1'), euro = rows.find(row => row.id === '2');
  assert.deepEqual([live.count, live.wins, live.losses, live.net, live.money, live.winRate], [3, 1, 1, 1, 100, 50]);
  assert.equal(live.expectancy, 1 / 3);
  assert.deepEqual([euro.count, euro.open, euro.net, euro.money, euro.currency], [1, 1, 1.5, 150, 'EUR']);
});

test('a journal with only open trades has no win rate or expectancy', () => {
  const [row] = journalRows([trade(usd, null, { exit_datetime: null })]);
  assert.deepEqual([row.count, row.open, row.winRate, row.expectancy, row.hasMoney], [0, 1, null, null, false]);
});
