import { HttpResponse, http } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { describe, expect, it } from 'vitest';
import { server } from '@/mocks/server';
import { createClient, timedFetch } from './client';

const query = 'query Health { health { status } }';

describe('createClient', () => {
  it('sends queries with POST, so that the server does not block them as CSRF', async () => {
    let method = '';
    server.use(
      http.all('/graphql', ({ request }) => {
        method = request.method;
        return HttpResponse.json({ data: { health: { status: 'ok' } } });
      }),
    );

    await createClient().query(query, {}).toPromise();

    expect(method).toBe('POST');
  });

  it('returns a network error when the server does not answer in time', async () => {
    server.use(
      http.all('/graphql', async () => {
        await delay('infinite');
        return HttpResponse.json({});
      }),
    );

    const result = await createClient({ timeoutMs: 50 }).query(query, {}).toPromise();

    expect(result.error?.networkError).toBeDefined();
  });

  it('lets one operation wait longer than the others', async () => {
    server.use(
      http.all('/graphql', async () => {
        await delay(100);
        return HttpResponse.json({ data: { health: { status: 'ok' } } });
      }),
    );

    const result = await createClient({ timeoutMs: 20 })
      .query(query, {}, { fetch: timedFetch(5_000) })
      .toPromise();

    expect(result.error).toBeUndefined();
  });
});
