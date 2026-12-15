import { Injectable } from '@nestjs/common';
import { AmountError, cmpMoney, parseAmount } from './money.js';
import { walletError } from './errors.js';
import {
  type MonthlyRow,
  type SqlQuery,
  queryBalances,
  queryMonthlyStats,
} from './ledger.queries.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AccountModel } from './models.js';

type QueryClient = {
  $queryRawUnsafe: <T>(query: string, ...values: unknown[]) => Promise<T>;
  $executeRawUnsafe: (query: string, ...values: unknown[]) => Promise<number>;
};

type LockedAccount = {
  id: number;
  userId: number;
  currency: string;
};

const INSERT_SQL = `
INSERT INTO transactions (account_from, account_to, amount, status, created_at)
VALUES ($1, $2, $3::numeric, 'COMPLETED'::transaction_status, CURRENT_TIMESTAMP)
`;

@Injectable()
export class LedgerService {
  constructor(private readonly prisma: PrismaService) {}

  async findUserByName(
    name: string,
  ): Promise<{ id: number; name: string } | null> {
    return this.prisma.user.findUnique({
      where: { name },
      select: { id: true, name: true },
    });
  }

  async accountsForUser(userId: number): Promise<AccountModel[]> {
    const rows = await this.prisma.account.findMany({
      where: { userId },
      orderBy: { id: 'asc' },
      select: { id: true, currency: true },
    });
    return rows.map((row) => ({
      id: row.id,
      currency: row.currency.trim(),
    }));
  }

  monthlyStats(userId: number): Promise<MonthlyRow[]> {
    return queryMonthlyStats(this.sql(this.prisma), userId);
  }

  async deposit(accountId: number, rawAmount: string): Promise<AccountModel> {
    const amount = this.amount(rawAmount);
    return this.prisma.$transaction((tx) => this.credit(tx, accountId, amount));
  }

  async withdraw(accountId: number, rawAmount: string): Promise<AccountModel> {
    const amount = this.amount(rawAmount);
    return this.prisma.$transaction((tx) => this.debit(tx, accountId, amount));
  }

  async transfer(
    fromAccountId: number,
    toAccountId: number,
    rawAmount: string,
  ): Promise<{ from: AccountModel; to: AccountModel }> {
    if (fromAccountId === toAccountId) {
      throw walletError(
        'Transfer source and destination must be different accounts',
        'SAME_ACCOUNT',
      );
    }
    const amount = this.amount(rawAmount);
    return this.prisma.$transaction(async (tx) => {
      const locked = await this.lockAccounts(tx, [fromAccountId, toAccountId]);
      const source = this.requireAccount(locked, fromAccountId);
      const destination = this.requireAccount(locked, toAccountId);
      if (source.currency !== destination.currency) {
        throw walletError(
          `Cannot transfer ${source.currency} to ${destination.currency}`,
          'CURRENCY_MISMATCH',
          { from: source.currency, to: destination.currency },
        );
      }
      await this.ensureAvailable(tx, source.id, amount);
      await tx.$executeRawUnsafe(INSERT_SQL, source.id, destination.id, amount);
      return {
        from: await this.snapshot(tx, source),
        to: await this.snapshot(tx, destination),
      };
    });
  }

  private async credit(
    tx: QueryClient,
    accountId: number,
    amount: string,
  ): Promise<AccountModel> {
    const locked = await this.lockAccounts(tx, [accountId]);
    const account = this.requireAccount(locked, accountId);
    await tx.$executeRawUnsafe(INSERT_SQL, null, account.id, amount);
    return this.snapshot(tx, account);
  }

  private async debit(
    tx: QueryClient,
    accountId: number,
    amount: string,
  ): Promise<AccountModel> {
    const locked = await this.lockAccounts(tx, [accountId]);
    const account = this.requireAccount(locked, accountId);
    await this.ensureAvailable(tx, account.id, amount);
    await tx.$executeRawUnsafe(INSERT_SQL, account.id, null, amount);
    return this.snapshot(tx, account);
  }

  private async ensureAvailable(
    tx: QueryClient,
    accountId: number,
    amount: string,
  ): Promise<void> {
    const balances = await queryBalances(this.sql(tx), [accountId]);
    const available = balances.get(accountId)?.available ?? '0.00';
    if (cmpMoney(available, amount) < 0) {
      throw walletError('Insufficient available funds', 'INSUFFICIENT_FUNDS', {
        accountId,
        available,
        amount,
      });
    }
  }

  private async snapshot(
    tx: QueryClient,
    account: LockedAccount,
  ): Promise<AccountModel> {
    const balances = await queryBalances(this.sql(tx), [account.id]);
    const money = balances.get(account.id) ?? {
      balance: '0.00',
      available: '0.00',
    };
    return {
      id: account.id,
      currency: account.currency,
      balance: money.balance,
      available: money.available,
    };
  }

  private async lockAccounts(
    tx: QueryClient,
    accountIds: number[],
  ): Promise<Map<number, LockedAccount>> {
    const locked = new Map<number, LockedAccount>();
    const ordered = [...new Set(accountIds)].sort(
      (left, right) => left - right,
    );
    for (const accountId of ordered) {
      const rows = await tx.$queryRawUnsafe<LockedAccount[]>(
        `SELECT id, user_id AS "userId", btrim(currency) AS currency
         FROM accounts
         WHERE id = $1
         FOR UPDATE`,
        accountId,
      );
      const row = rows[0];
      if (row) locked.set(row.id, row);
    }
    return locked;
  }

  private requireAccount(
    locked: Map<number, LockedAccount>,
    accountId: number,
  ): LockedAccount {
    const account = locked.get(accountId);
    if (!account) {
      throw walletError(
        `Account ${accountId} was not found`,
        'ACCOUNT_NOT_FOUND',
        {
          accountId,
        },
      );
    }
    return account;
  }

  private amount(raw: string): string {
    try {
      return parseAmount(raw);
    } catch (error) {
      if (error instanceof AmountError) {
        throw walletError(error.message, 'INVALID_AMOUNT');
      }
      throw error;
    }
  }

  private sql(client: QueryClient): SqlQuery {
    return (sql, params) => client.$queryRawUnsafe(sql, ...params);
  }
}
