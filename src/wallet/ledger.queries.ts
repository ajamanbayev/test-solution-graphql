import { formatMoney } from './money.js';

export type SqlQuery = <T>(
  sql: string,
  params: readonly unknown[],
) => Promise<T>;

export type MoneyPair = {
  balance: string;
  available: string;
};

export type TransactionRow = {
  id: number;
  accountFromId: number | null;
  accountToId: number | null;
  amount: string;
  status: string;
  createdAt: Date;
};

type BalanceRow = {
  accountId: number;
  balance: string;
  available: string;
};

const BALANCES_SQL = `
WITH completed AS (
  SELECT account_to AS account_id, amount
  FROM transactions
  WHERE status = 'COMPLETED'
    AND account_to = ANY($1::int[])
  UNION ALL
  SELECT account_from, -amount
  FROM transactions
  WHERE status = 'COMPLETED'
    AND account_from = ANY($1::int[])
),
balances AS (
  SELECT account_id, SUM(amount) AS balance
  FROM completed
  GROUP BY account_id
),
holds AS (
  SELECT
    h.account_from AS account_id,
    SUM(
      GREATEST(
        h.amount
        - COALESCE((
            SELECT SUM(c.amount)
            FROM transactions c
            WHERE c.parent_id = h.id
              AND c.status = 'COMPLETED'
              AND c.account_from IS NOT DISTINCT FROM h.account_from
              AND c.account_to IS NOT DISTINCT FROM h.account_to
          ), 0)
        - COALESCE((
            SELECT SUM(c.amount)
            FROM transactions c
            WHERE c.parent_id = h.id
              AND c.status = 'FAILED'
          ), 0),
        0
      )
    ) AS held
  FROM transactions h
  WHERE h.status = 'HELD'
    AND h.account_from = ANY($1::int[])
  GROUP BY h.account_from
)
SELECT
  ids.id AS "accountId",
  COALESCE(b.balance, 0)::text AS balance,
  (COALESCE(b.balance, 0) - COALESCE(h.held, 0))::text AS available
FROM unnest($1::int[]) AS ids(id)
LEFT JOIN balances b ON b.account_id = ids.id
LEFT JOIN holds h ON h.account_id = ids.id
`;

const MONTHLY_SQL = `
SELECT
  to_char(
    date_trunc('month', t.created_at AT TIME ZONE 'UTC'),
    'YYYY-MM'
  ) AS month,
  btrim(touched.currency) AS currency,
  SUM(
    CASE WHEN t.account_to = touched.id THEN t.amount ELSE 0 END
  )::text AS income,
  SUM(
    CASE WHEN t.account_from = touched.id THEN t.amount ELSE 0 END
  )::text AS expense,
  COUNT(*)::int AS count
FROM transactions t
JOIN accounts touched
  ON touched.user_id = $1
 AND (touched.id = t.account_from OR touched.id = t.account_to)
LEFT JOIN accounts src ON src.id = t.account_from
LEFT JOIN accounts dst ON dst.id = t.account_to
WHERE t.status = 'COMPLETED'
  AND NOT (
    src.id IS NOT NULL
    AND dst.id IS NOT NULL
    AND src.user_id = dst.user_id
    AND btrim(src.currency) = btrim(dst.currency)
  )
GROUP BY 1, 2
ORDER BY 1, 2
`;

const TRANSACTIONS_SQL = `
SELECT
  id,
  account_from AS "accountFromId",
  account_to AS "accountToId",
  amount::text AS amount,
  status::text AS status,
  created_at AS "createdAt"
FROM transactions
WHERE account_from = ANY($1::int[])
   OR account_to = ANY($1::int[])
ORDER BY created_at ASC, id ASC
`;

const ZERO: MoneyPair = { balance: '0.00', available: '0.00' };

export async function queryBalances(
  query: SqlQuery,
  accountIds: number[],
): Promise<Map<number, MoneyPair>> {
  const result = new Map<number, MoneyPair>();
  if (accountIds.length === 0) return result;
  const rows = await query<BalanceRow[]>(BALANCES_SQL, [accountIds]);
  for (const id of accountIds) result.set(id, ZERO);
  for (const row of rows) {
    result.set(row.accountId, {
      balance: formatMoney(row.balance),
      available: formatMoney(row.available),
    });
  }
  return result;
}

export type MonthlyRow = {
  month: string;
  currency: string;
  income: string;
  expense: string;
  count: number;
};

export async function queryMonthlyStats(
  query: SqlQuery,
  userId: number,
): Promise<MonthlyRow[]> {
  const rows = await query<MonthlyRow[]>(MONTHLY_SQL, [userId]);
  return rows.map((row) => ({
    month: row.month,
    currency: row.currency.trim(),
    income: formatMoney(row.income),
    expense: formatMoney(row.expense),
    count: Number(row.count),
  }));
}

export async function queryTransactions(
  query: SqlQuery,
  accountIds: number[],
): Promise<TransactionRow[]> {
  if (accountIds.length === 0) return [];
  const rows = await query<TransactionRow[]>(TRANSACTIONS_SQL, [accountIds]);
  return rows.map((row) => ({
    ...row,
    amount: formatMoney(row.amount),
    createdAt:
      row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt),
  }));
}
