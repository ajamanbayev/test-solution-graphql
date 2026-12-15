import { CustomScalar, Scalar } from '@nestjs/graphql';
import { GraphQLError, Kind, type ValueNode } from 'graphql';
import { AmountError, formatMoney, parseAmount } from './money.js';

@Scalar('Decimal', () => DecimalScalar)
export class DecimalScalar implements CustomScalar<string, string> {
  description =
    'Money amount with exactly two decimal places, transported as a string so binary floating point never rounds it.';

  parseValue(value: unknown): string {
    if (typeof value !== 'string') {
      throw new GraphQLError(
        'Decimal must be sent as a string with at most 2 decimal places',
        { extensions: { code: 'INVALID_AMOUNT' } },
      );
    }
    return this.parse(value);
  }

  parseLiteral(ast: ValueNode): string {
    if (
      ast.kind === Kind.STRING ||
      ast.kind === Kind.FLOAT ||
      ast.kind === Kind.INT
    ) {
      return this.parse(ast.value);
    }
    throw new GraphQLError('Decimal must be a numeric string', {
      extensions: { code: 'INVALID_AMOUNT' },
    });
  }

  serialize(value: unknown): string {
    return formatMoney(String(value));
  }

  private parse(value: string): string {
    try {
      return parseAmount(value);
    } catch (error) {
      if (error instanceof AmountError) {
        throw new GraphQLError(error.message, {
          extensions: { code: 'INVALID_AMOUNT' },
        });
      }
      throw error;
    }
  }
}
