import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import pg from 'pg';
import {
  queryBalances,
  queryMonthlyStats,
} from '../dist/wallet/ledger.queries.js';
import { formatMoney } from '../dist/wallet/money.js';
import { monthlyStats, settle } from './oracle.ts';
import { loadSeed, type SeedTransaction } from './seed.ts';

const databaseUrl = process.env.DATABASE_URL;

describe('ledger sql', { skip: databaseUrl == null }, () => {
  it('matches the independent tally and the original seed amounts', async () => {
    const client = new pg.Client({ connectionString: databaseUrl });
    await client.connect();
    try {
      const query = async <T>(sql: string, params: readonly unknown[]) => {
        const result = await client.query(sql, params as unknown[]);
        return result.rows as T;
      };
      const seed = loadSeed();
      const stored = await client.query<{ id: number; amount: string }>(
        'SELECT id, amount::text AS amount FROM transactions',
      );
      const storedById = new Map(
        stored.rows.map((row) => [row.id, formatMoney(row.amount)]),
      );
      for (const transaction of seed.transactions) {
        assert.equal(storedById.get(transaction.id), formatMoney(transaction.amount));
      }

      const dbTransactions = await client.query<{
        id: number;
        from: number | null;
        to: number | null;
        amount: string;
        status: SeedTransaction['status'];
        parentId: number | null;
        createdAt: Date;
      }>(
        `SELECT id,
                account_from AS "from",
                account_to AS "to",
                amount::text AS amount,
                status::text AS status,
                parent_id AS "parentId",
                created_at AS "createdAt"
         FROM transactions`,
      );
      const transactions: SeedTransaction[] = dbTransactions.rows.map((row) => ({
        ...row,
        amount: formatMoney(row.amount),
        createdAt: new Date(row.createdAt),
      }));
      const balances = await queryBalances(
        query,
        seed.accounts.map((account) => account.id),
      );
      for (const account of seed.accounts) {
        assert.deepEqual(
          balances.get(account.id),
          settle(account.id, transactions),
          `account ${account.id}`,
        );
      }

      for (const name of ['Alice', 'Bob', 'Charlie']) {
        const userId = [...seed.users.entries()].find(
          ([, userName]) => userName === name,
        )?.[0];
        assert.ok(userId);
        const stats = await queryMonthlyStats(query, userId);
        assert.deepEqual(
          stats,
          monthlyStats(userId, seed.accounts, transactions),
          name,
        );
      }
    } finally {
      await client.end();
    }
  });
});
