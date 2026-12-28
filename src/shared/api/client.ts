import { Client, cacheExchange, fetchExchange } from 'urql';

const DEFAULT_TIMEOUT_MS = 10_000;

export function createClient({ timeoutMs = DEFAULT_TIMEOUT_MS } = {}): Client {
  return new Client({
    url: '/graphql',
    exchanges: [cacheExchange, fetchExchange],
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
