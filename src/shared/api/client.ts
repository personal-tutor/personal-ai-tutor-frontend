import { Client, cacheExchange, fetchExchange, mapExchange } from 'urql';

const DEFAULT_TIMEOUT_MS = 10_000;

// The document cache drops and asks again what a mutation names, also when the mutation
// failed. Without a network that second request fails too, and the shown data is lost.
const keepCacheOnFailure = mapExchange({
  onResult(result) {
    const { operation, error } = result;
    if (operation.kind !== 'mutation' || !error || result.data) {
      return result;
    }
    const context = { ...operation.context, additionalTypenames: [] };
    return { ...result, operation: { ...operation, context } };
  },
});

export function createClient({ timeoutMs = DEFAULT_TIMEOUT_MS } = {}): Client {
  return new Client({
    url: '/graphql',
    exchanges: [cacheExchange, keepCacheOnFailure, fetchExchange],
    // urql uses GET for short queries by default, and Apollo Server blocks that as possible CSRF.
    preferGetMethod: false,
    // urql sets its own signal to cancel requests, so the time limit is added here.
    fetch: (input, init) => {
      const timeout = AbortSignal.timeout(timeoutMs);
      const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
      return fetch(input, { ...init, signal });
    },
  });
}
