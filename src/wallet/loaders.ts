import {
  type MoneyPair,
  type SqlQuery,
  type TransactionRow,
  queryBalances,
  queryTransactions,
} from './ledger.queries.js';

type QueryClient = {
  $queryRawUnsafe: <T>(query: string, ...values: unknown[]) => Promise<T>;
};

const ZERO: MoneyPair = { balance: '0.00', available: '0.00' };

class BatchLoader<T> {
  private readonly queued: number[] = [];
  private flush: Promise<void> | null = null;
  private readonly cache = new Map<number, Promise<T>>();
  private readonly pending = new Map<
    number,
    { resolve: (value: T) => void; reject: (error: unknown) => void }
  >();

  constructor(
    private readonly loadMany: (ids: number[]) => Promise<Map<number, T>>,
    private readonly empty: (id: number) => T,
  ) {}

  load(id: number): Promise<T> {
    const cached = this.cache.get(id);
    if (cached) return cached;
    const promise = new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
    this.cache.set(id, promise);
    this.queued.push(id);
    this.flush ??= Promise.resolve().then(() => this.run());
    return promise;
  }

  private async run(): Promise<void> {
    const ids = this.queued.splice(0);
    this.flush = null;
    try {
      const found = await this.loadMany(ids);
      for (const id of ids) {
        this.pending.get(id)?.resolve(found.get(id) ?? this.empty(id));
      }
    } catch (error) {
      for (const id of ids) this.pending.get(id)?.reject(error);
    }
  }
}

export type WalletLoaders = {
  balances: BatchLoader<MoneyPair>;
  transactions: BatchLoader<TransactionRow[]>;
};

export function createLoaders(client: QueryClient): WalletLoaders {
  const query: SqlQuery = (sql, params) =>
    client.$queryRawUnsafe(sql, ...params);

  return {
    balances: new BatchLoader(
      (ids) => queryBalances(query, ids),
      () => ZERO,
    ),
    transactions: new BatchLoader(
      async (ids) => {
        const rows = await queryTransactions(query, ids);
        const grouped = new Map<number, TransactionRow[]>(
          ids.map((id) => [id, []]),
        );
        for (const row of rows) {
          if (row.accountFromId != null) {
            grouped.get(row.accountFromId)?.push(row);
          }
          if (
            row.accountToId != null &&
            row.accountToId !== row.accountFromId
          ) {
            grouped.get(row.accountToId)?.push(row);
          }
        }
        return grouped;
      },
      () => [],
    ),
  };
}

export interface WalletContext {
  loaders: WalletLoaders;
}
