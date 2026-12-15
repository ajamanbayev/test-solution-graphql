import { Args, Int, Mutation, Resolver } from '@nestjs/graphql';
import { DecimalScalar } from './decimal.scalar.js';
import { LedgerService } from './ledger.service.js';
import { AccountModel, TransferPayload } from './models.js';

@Resolver()
export class MutationResolver {
  constructor(private readonly ledger: LedgerService) {}

  @Mutation(() => AccountModel, {
    description: 'Credit an account from outside the ledger.',
  })
  deposit(
    @Args('accountId', { type: () => Int }) accountId: number,
    @Args('amount', { type: () => DecimalScalar }) amount: string,
  ): Promise<AccountModel> {
    return this.ledger.deposit(accountId, amount);
  }

  @Mutation(() => AccountModel, {
    description:
      'Debit an account to outside the ledger when available funds cover the amount.',
  })
  withdraw(
    @Args('accountId', { type: () => Int }) accountId: number,
    @Args('amount', { type: () => DecimalScalar }) amount: string,
  ): Promise<AccountModel> {
    return this.ledger.withdraw(accountId, amount);
  }

  @Mutation(() => TransferPayload, {
    description: 'Move funds between two accounts of the same currency.',
  })
  transfer(
    @Args('fromAccountId', { type: () => Int }) fromAccountId: number,
    @Args('toAccountId', { type: () => Int }) toAccountId: number,
    @Args('amount', { type: () => DecimalScalar }) amount: string,
  ): Promise<TransferPayload> {
    return this.ledger.transfer(fromAccountId, toAccountId, amount);
  }
}
