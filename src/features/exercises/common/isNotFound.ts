import type { CombinedError } from 'urql';

export function isNotFound(error: CombinedError | undefined) {
  return error?.graphQLErrors.some((item) => item.extensions.code === 'NOT_FOUND') ?? false;
}
