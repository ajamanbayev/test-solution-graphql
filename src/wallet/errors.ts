import { GraphQLError } from 'graphql';

export function walletError(
  message: string,
  code: string,
  details?: Record<string, string | number>,
): GraphQLError {
  return new GraphQLError(message, {
    extensions: { code, ...details },
  });
}
