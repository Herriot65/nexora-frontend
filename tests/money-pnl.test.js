import test from 'node:test';
import assert from 'node:assert/strict';
import { effectiveStatus, tradeAmount } from '../src/lib/analytics.js';
import { journalRows } from '../src/lib/journalRows.js';

// A PnL typed in money with no risk is kept as money (product decision, 2026-12-25).
const moneyOnly = { pnl_r: null, pnl_amount: '-40.00', risk_amount: null, capital_basis: '10000.00', exit_datetime: null };

test('a money-only PnL has a money and % result but no R', () => {
  assert.equal(tradeAmount(moneyOnly, 'USD'), -40);
  assert.equal(tradeAmount(moneyOnly, 'PCT'), -0.4);
  assert.equal(tradeAmount(moneyOnly, 'R'), null);
  assert.equal(tradeAmount({ ...moneyOnly, capital_basis: null }, 'PCT'), null);
});

test('a money-only PnL closes the trade and is classified by its sign', () => {
  assert.equal(effectiveStatus(moneyOnly), 'LOSS');
  assert.equal(effectiveStatus({ ...moneyOnly, pnl_amount: '12' }), 'WIN');
  assert.equal(effectiveStatus({ ...moneyOnly, pnl_amount: '0' }), 'BE');
});

test('expectancy in R counts only trades whose R is known; money still adds up', () => {
  const journal = { id: 1, name: 'Live', currency: 'USD' };
  const [row] = journalRows([
    { journal, pnl_r: '2', pnl_amount: '200', exit_datetime: '2026-12-01T10:00:00Z' },
    { journal, ...moneyOnly },
  ]);
  assert.equal(row.count, 2);
  assert.equal(row.losses, 1);
  assert.equal(row.expectancy, 2);
  assert.equal(row.money, 160);
});
