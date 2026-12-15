import { fromCents, toCents } from '../src/wallet/money.ts';
import type { SeedAccount, SeedTransaction } from './seed.ts';

export type MoneyPair = { balance: string; available: string };

function childrenOf(
  transactions: SeedTransaction[],
): Map<number, SeedTransaction[]> {
  const grouped = new Map<number, SeedTransaction[]>();
  for (const transaction of transactions) {
    if (transaction.parentId == null) continue;
    const list = grouped.get(transaction.parentId) ?? [];
    list.push(transaction);
    grouped.set(transaction.parentId, list);
  }
  return grouped;
}

export function settle(
  accountId: number,
  transactions: SeedTransaction[],
): MoneyPair {
  const children = childrenOf(transactions);
  let balance = 0n;
  let held = 0n;
  for (const transaction of transactions) {
    if (transaction.status === 'COMPLETED') {
      if (transaction.to === accountId) balance += toCents(transaction.amount);
      if (transaction.from === accountId) balance -= toCents(transaction.amount);
    }
    if (transaction.status !== 'HELD' || transaction.from !== accountId) {
      continue;
    }
    let captured = 0n;
    let released = 0n;
    for (const child of children.get(transaction.id) ?? []) {
      if (
        child.status === 'COMPLETED' &&
        child.from === transaction.from &&
        child.to === transaction.to
      ) {
        captured += toCents(child.amount);
      } else if (child.status === 'FAILED') {
        released += toCents(child.amount);
      }
    }
    const remaining = toCents(transaction.amount) - captured - released;
    if (remaining > 0n) held += remaining;
  }
  return {
    balance: fromCents(balance),
    available: fromCents(balance - held),
  };
}

export type MonthlyStat = {
  month: string;
  currency: string;
  income: string;
  expense: string;
  count: number;
};

function utcMonth(date: Date): string {
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${date.getUTCFullYear()}-${month}`;
}

export function monthlyStats(
  userId: number,
  accounts: SeedAccount[],
  transactions: SeedTransaction[],
): MonthlyStat[] {
  const byId = new Map(accounts.map((account) => [account.id, account]));
  const totals = new Map<
    string,
    { income: bigint; expense: bigint; count: number }
  >();

  const add = (
    month: string,
    currency: string,
    field: 'income' | 'expense',
    amount: bigint,
  ) => {
    const key = `${month}\u0000${currency}`;
    const row = totals.get(key) ?? { income: 0n, expense: 0n, count: 0 };
    row[field] += amount;
    row.count += 1;
    totals.set(key, row);
  };

  for (const transaction of transactions) {
    if (transaction.status !== 'COMPLETED') continue;
    const source = transaction.from == null ? undefined : byId.get(transaction.from);
    const destination = transaction.to == null ? undefined : byId.get(transaction.to);
    if (
      source &&
      destination &&
      source.userId === destination.userId &&
      source.currency === destination.currency
    ) {
      continue;
    }
    const month = utcMonth(transaction.createdAt);
    const cents = toCents(transaction.amount);
    if (
      destination &&
      destination.userId === userId &&
      (!source ||
        source.userId !== userId ||
        source.currency !== destination.currency)
    ) {
      add(month, destination.currency, 'income', cents);
    }
    if (
      source &&
      source.userId === userId &&
      (!destination ||
        destination.userId !== userId ||
        destination.currency !== source.currency)
    ) {
      add(month, source.currency, 'expense', cents);
    }
  }

  return [...totals.entries()]
    .map(([key, row]) => {
      const [month, currency] = key.split('\u0000');
      return {
        month,
        currency,
        income: fromCents(row.income),
        expense: fromCents(row.expense),
        count: row.count,
      };
    })
    .sort((left, right) =>
      left.month === right.month
        ? left.currency.localeCompare(right.currency)
        : left.month.localeCompare(right.month),
    );
}
