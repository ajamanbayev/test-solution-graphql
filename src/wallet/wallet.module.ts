import { Module } from '@nestjs/common';
import { AccountResolver } from './account.resolver.js';
import { DecimalScalar } from './decimal.scalar.js';
import { LedgerService } from './ledger.service.js';
import { MutationResolver } from './mutation.resolver.js';
import { UserResolver } from './user.resolver.js';

@Module({
  providers: [
    DecimalScalar,
    LedgerService,
    UserResolver,
    AccountResolver,
    MutationResolver,
  ],
})
export class WalletModule {}
