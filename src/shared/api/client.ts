import { Client, cacheExchange, fetchExchange, mapExchange } from 'urql';

const DEFAULT_TIMEOUT_MS = 10_000;

// The document cache drops and asks again what a mutation names, also when the mutation
// failed. Without a network that second request fails too, and the shown data is lost.
// When the server did answer, the cache asks again: the data may have changed there.
const keepCacheWithoutNetwork = mapExchange({
  onResult(result) {
    const { operation, error } = result;
    if (operation.kind !== 'mutation' || !error?.networkError) {
      return result;
    }
    const context = { ...operation.context, additionalTypenames: [] };
    return { ...result, operation: { ...operation, context } };
  },
});

// urql drops the data of a query when a later request fails. Without a network the last answer
// is still the best one, so it stays next to the error. An error of the server drops it.
// The cache stores this pair too: a page that asks again on each visit hides the error of a
// `stale` result, which is an old one while the new request runs.
function keepDataWithoutNetwork() {
  const lastData = new Map<number, unknown>();
  return mapExchange({
    onResult(result) {
      const { operation, error } = result;
      if (operation.kind !== 'query') {
        return result;
      }
      if (error?.networkError && lastData.has(operation.key)) {
        return { ...result, data: lastData.get(operation.key) };
      }
      if (error) {
        lastData.delete(operation.key);
      } else {
        lastData.set(operation.key, result.data);
      }
      return result;
    },
  });
}

// urql sets its own signal to cancel requests, so the time limit is added here.
export function timedFetch(timeoutMs: number) {
  return (input: RequestInfo | URL, init?: RequestInit) => {
    const timeout = AbortSignal.timeout(timeoutMs);
    const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
    return fetch(input, { ...init, signal });
  };
}

export function createClient({ timeoutMs = DEFAULT_TIMEOUT_MS } = {}): Client {
  return new Client({
    url: '/graphql',
    // The cache must see the kept data: it asks again only for queries whose answer had data.
    exchanges: [cacheExchange, keepCacheWithoutNetwork, keepDataWithoutNetwork(), fetchExchange],
    // urql uses GET for short queries by default, and Apollo Server blocks that as possible CSRF.
    preferGetMethod: false,
    fetch: timedFetch(timeoutMs),
  });
}
