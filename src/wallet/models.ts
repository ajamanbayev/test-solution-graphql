import {
  Field,
  GraphQLISODateTime,
  HideField,
  Int,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import { DecimalScalar } from './decimal.scalar.js';

export enum TransactionStatus {
  HELD = 'HELD',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

registerEnumType(TransactionStatus, { name: 'TransactionStatus' });

@ObjectType({ description: 'Wallet owner.' })
export class UserModel {
  @HideField()
  id!: number;

  @Field()
  name!: string;
}

@ObjectType({ description: 'A single-currency account.' })
export class AccountModel {
  @Field(() => Int)
  id!: number;

  @Field()
  currency!: string;

  balance?: string;
  available?: string;
}

@ObjectType({ description: 'One ledger row that touches an account.' })
export class TransactionModel {
  @Field(() => DecimalScalar)
  amount!: string;

  @Field(() => TransactionStatus)
  status!: TransactionStatus;

  @Field(() => GraphQLISODateTime)
  createdAt!: Date;
}

@ObjectType({
  description:
    'Settled income and expense for one currency in one UTC calendar month. Currencies are never added together.',
})
export class MonthlyStatModel {
  @Field()
  month!: string;

  @Field()
  currency!: string;

  @Field(() => DecimalScalar)
  income!: string;

  @Field(() => DecimalScalar)
  expense!: string;

  @Field(() => Int)
  count!: number;
}

@ObjectType()
export class TransferPayload {
  @Field(() => AccountModel)
  from!: AccountModel;

  @Field(() => AccountModel)
  to!: AccountModel;
}
