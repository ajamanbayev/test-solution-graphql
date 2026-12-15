import { Args, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { LedgerService } from './ledger.service.js';
import { AccountModel, MonthlyStatModel, UserModel } from './models.js';

@Resolver(() => UserModel)
export class UserResolver {
  constructor(private readonly ledger: LedgerService) {}

  @Query(() => UserModel, {
    nullable: true,
    description: 'Exact, case-sensitive lookup by user name.',
  })
  user(@Args('name') name: string): Promise<UserModel | null> {
    return this.ledger.findUserByName(name);
  }

  @ResolveField(() => [AccountModel])
  accounts(@Parent() user: UserModel): Promise<AccountModel[]> {
    return this.ledger.accountsForUser(user.id);
  }

  @ResolveField(() => [MonthlyStatModel])
  monthlyStats(@Parent() user: UserModel): Promise<MonthlyStatModel[]> {
    return this.ledger.monthlyStats(user.id);
  }
}
