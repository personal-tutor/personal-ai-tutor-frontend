import { act, screen, within } from '@testing-library/react';
import { HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TopicGenerationError } from '@/gql/graphql';
import { api } from '@/mocks/api';
import { server } from '@/mocks/server';
import { mockTopic } from '@/mocks/topics/mockTopic';
import { setMockTopics } from '@/mocks/topics/topicHandlers';
import { openTopicsAt } from '../common/testTopics';

const RETRY = 'Спробувати ще раз';
const INTERVAL_MS = 2000;

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
});

const open = (path: string) =>
  openTopicsAt(path, {
    advanceTimers: async (ms) => {
      await vi.advanceTimersByTimeAsync(ms);
    },
  });

/** Counts the requests for the topic and leaves the answer to the mock API. */
function countTopicRequests() {
  const requests = { count: 0 };
  server.use(
    api.query('Topic', () => {
      requests.count += 1;
    }),
  );
  return requests;
}

const later = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

function generating(errorCode: TopicGenerationError | null) {
  setMockTopics([
    mockTopic('rust', 'Rust', [], {
      status: 'GENERATING',
      generation: { step: errorCode ? null : 'DRAFTING_PLAN', errorCode },
    }),
  ]);
}

const stepItems = async () =>
  within(await screen.findByRole('list', { name: 'Кроки пошуку' })).getAllByRole('listitem');

describe('a topic that is generating', () => {
  it('shows the current step and that it is safe to leave', async () => {
    generating(null);

    open('/topics/rust');
    const [search, plan] = await stepItems();

    expect(search).toHaveTextContent('Шукаю офіційну документацію (готово)');
    expect(plan).toHaveTextContent('Складаю план (триває)');
    expect(plan).toHaveAttribute('aria-current', 'step');
    expect(screen.getByText(/Можна вийти й повернутися пізніше/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'До списку тем' })).toHaveAttribute('href', '/topics');
  });

  it('polls until the plan is ready, and then stops', async () => {
    const requests = countTopicRequests();
    const { user } = open('/topics/new');
    await user.type(screen.getByRole('textbox', { name: 'Назва' }), 'Rust');
    await user.click(screen.getByRole('button', { name: 'Знайти джерела' }));
    expect((await stepItems())[0]).toHaveTextContent('(триває)');

    // The next timer starts only after an answer, so the clock moves until the plan is there.
    await vi.waitFor(
      async () => {
        await later(INTERVAL_MS);
        expect(screen.getByRole('button', { name: 'Затвердити план' })).toBeVisible();
      },
      { timeout: 4000 },
    );
    const done = requests.count;
    await later(3 * INTERVAL_MS);
    expect(requests.count).toBe(done);
  });

  it('keeps polling when the network is lost for a moment', async () => {
    generating(null);
    open('/topics/rust');
    await stepItems();
    server.use(api.query('Topic', () => HttpResponse.error(), { once: true }));

    await later(INTERVAL_MS);
    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити тему');
    expect(screen.getByRole('list', { name: 'Кроки пошуку' })).toBeVisible();

    await later(INTERVAL_MS);
    await vi.waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  it('does not hide the error while it asks again without a network', async () => {
    generating(null);
    open('/topics/rust');
    await stepItems();
    server.use(api.query('Topic', () => HttpResponse.error(), { once: true }));
    await later(INTERVAL_MS);
    const alert = await screen.findByRole('alert');
    server.use(
      api.query('Topic', async () => {
        await delay('infinite');
        return HttpResponse.error();
      }),
    );

    await later(INTERVAL_MS);

    expect(alert).toBeInTheDocument();
  });

  it('does not ask while the tab is hidden, and goes on when it is shown', async () => {
    generating(null);
    const requests = countTopicRequests();
    open('/topics/rust');
    await stepItems();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    await later(3 * INTERVAL_MS);
    expect(requests.count).toBe(1);

    hidden.mockReturnValue(false);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await later(INTERVAL_MS);
    expect(requests.count).toBe(2);
  });

  it.each([
    ['SEARCH_FAILED', 'Не вдалося знайти джерела.'],
    ['GENERATION_FAILED', 'Не вдалося скласти план.'],
    ['MONTHLY_LIMIT_REACHED', 'Генерацію призупинено: досягнуто місячний ліміт.'],
  ] as const)('shows the reason of %s and stops polling', async (errorCode, reason) => {
    generating(errorCode);
    const requests = countTopicRequests();

    open('/topics/rust');

    expect(await screen.findByRole('alert')).toHaveTextContent(reason);
    expect(screen.getByRole('button', { name: RETRY })).toBeVisible();
    await later(3 * INTERVAL_MS);
    expect(requests.count).toBe(1);
  });

  it('starts a failed search again', async () => {
    generating('SEARCH_FAILED');
    const { user } = open('/topics/rust');

    await user.click(await screen.findByRole('button', { name: RETRY }));

    expect((await stepItems())[0]).toHaveTextContent('(триває)');
  });

  it('does not send a second retry while the topic is loaded again', async () => {
    generating('SEARCH_FAILED');
    let sent = 0;
    server.use(
      api.mutation('RetryTopicGeneration', () => {
        sent += 1;
      }),
    );
    const { user } = open('/topics/rust');
    const button = await screen.findByRole('button', { name: RETRY });
    server.use(
      api.query('Topic', async () => {
        await delay('infinite');
        return HttpResponse.error();
      }),
    );

    await user.click(button);
    await later(INTERVAL_MS);
    await user.click(button);

    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(sent).toBe(1);
  });

  it('can be started again when the new run has failed too', async () => {
    generating('SEARCH_FAILED');
    const { user } = open('/topics/rust');
    await user.click(await screen.findByRole('button', { name: RETRY }));
    await stepItems();

    generating('GENERATION_FAILED');
    await later(INTERVAL_MS);

    expect(await screen.findByRole('button', { name: RETRY })).toHaveAttribute(
      'aria-disabled',
      'false',
    );
  });

  it('can be started again when the topic is loaded and is still failed', async () => {
    generating('SEARCH_FAILED');
    // The run has failed again before the topic was asked for.
    server.use(
      api.mutation('RetryTopicGeneration', () =>
        HttpResponse.json({
          data: {
            retryTopicGeneration: {
              __typename: 'Topic',
              id: 'rust',
              status: 'GENERATING',
              generation: { __typename: 'TopicGeneration', step: null, errorCode: null },
            },
          },
        }),
      ),
    );
    const requests = countTopicRequests();
    const { user } = open('/topics/rust');
    const button = await screen.findByRole('button', { name: RETRY });

    await user.click(button);

    await vi.waitFor(() => {
      expect(requests.count).toBe(2);
      expect(button).toHaveAttribute('aria-disabled', 'false');
    });
  });

  it('says when it cannot start again', async () => {
    generating('MONTHLY_LIMIT_REACHED');
    const { user } = open('/topics/rust');

    await user.click(await screen.findByRole('button', { name: RETRY }));

    expect(await screen.findByText(/Не вдалося запустити ще раз/)).toBeVisible();
    expect(screen.getByRole('button', { name: RETRY })).toBeVisible();
  });
});
