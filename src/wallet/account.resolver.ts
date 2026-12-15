import { Context, Parent, ResolveField, Resolver } from '@nestjs/graphql';
import type { WalletContext } from './loaders.js';
import { DecimalScalar } from './decimal.scalar.js';
import { AccountModel, TransactionModel } from './models.js';

@Resolver(() => AccountModel)
export class AccountResolver {
  @ResolveField(() => DecimalScalar)
  async balance(
    @Parent() account: AccountModel,
    @Context() ctx: WalletContext,
  ): Promise<string> {
    if (account.balance !== undefined) return account.balance;
    const money = await ctx.loaders.balances.load(account.id);
    return money.balance;
  }

  @ResolveField(() => DecimalScalar)
  async available(
    @Parent() account: AccountModel,
    @Context() ctx: WalletContext,
  ): Promise<string> {
    if (account.available !== undefined) return account.available;
    const money = await ctx.loaders.balances.load(account.id);
    return money.available;
  }

  @ResolveField(() => [TransactionModel])
  async transactions(
    @Parent() account: AccountModel,
    @Context() ctx: WalletContext,
  ): Promise<TransactionModel[]> {
    const rows = await ctx.loaders.transactions.load(account.id);
    return rows.map((row) => ({
      amount: row.amount,
      status: row.status as TransactionModel['status'],
      createdAt: row.createdAt,
    }));
  }
}
