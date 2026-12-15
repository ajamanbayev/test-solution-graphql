import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { monthlyStats, settle } from './oracle.ts';
import { loadSeed } from './seed.ts';

const seed = loadSeed();

function money(accountId: number) {
  return settle(accountId, seed.transactions);
}

describe('seed ledger', () => {
  it('parses every seeded user, account, and transaction', () => {
    assert.equal(seed.users.size, 10);
    assert.equal(seed.accounts.length, 19);
    assert.equal(seed.transactions.length, 70);
  });

  it('settles Alice, Bob, and Charlie from the raw seed rows', () => {
    assert.deepEqual(money(101), { balance: '5723.68', available: '5408.18' });
    assert.deepEqual(money(102), { balance: '501.23', available: '301.23' });
    assert.deepEqual(money(103), { balance: '972.62', available: '972.62' });
    assert.deepEqual(money(104), { balance: '0.00', available: '0.00' });
    assert.deepEqual(money(201), { balance: '620.57', available: '560.57' });
    assert.deepEqual(money(301), { balance: '1047.23', available: '1047.23' });
  });

  it('buckets Alice by UTC month and does not mix currencies', () => {
    const alice = [...seed.users.entries()].find(([, name]) => name === 'Alice');
    assert.ok(alice);
    assert.deepEqual(monthlyStats(alice[0], seed.accounts, seed.transactions), [
      {
        month: '2025-12',
        currency: 'USD',
        income: '2500.10',
        expense: '0.00',
        count: 1,
      },
      {
        month: '2026-01',
        currency: 'USD',
        income: '2550.40',
        expense: '265.66',
        count: 7,
      },
      {
        month: '2026-02',
        currency: 'EUR',
        income: '1012.00',
        expense: '59.97',
        count: 4,
      },
      {
        month: '2026-02',
        currency: 'USD',
        income: '226.77',
        expense: '1212.33',
        count: 10,
      },
      {
        month: '2026-03',
        currency: 'EUR',
        income: '20.69',
        expense: '0.10',
        count: 3,
      },
      {
        month: '2026-03',
        currency: 'USD',
        income: '2500.10',
        expense: '64.50',
        count: 2,
      },
      {
        month: '2026-12',
        currency: 'USD',
        income: '0.00',
        expense: '9.97',
        count: 1,
      },
    ]);
  });

  it('keeps an offset timestamp in its UTC month', () => {
    const februaryEdge = seed.transactions.find((row) => row.id === 11);
    const marchLocal = seed.transactions.find((row) => row.id === 21);
    assert.equal(februaryEdge?.createdAt.toISOString(), '2026-02-01T04:30:00.000Z');
    assert.equal(marchLocal?.createdAt.toISOString(), '2026-02-28T22:00:00.000Z');
  });
});
