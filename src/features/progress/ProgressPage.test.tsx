import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Provider } from 'urql';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/mocks/api';
import { server } from '@/mocks/server';
import { createClient } from '@/shared/api/client';
import { ProgressPage } from './ProgressPage';

const RETRY = 'Спробувати ще раз';

// Monday to Sunday.
const week = (counts: number[]) =>
  counts.map((exerciseCount, index) => ({
    __typename: 'ProgressDay',
    date: `2026-12-${String(21 + index)}`,
    exerciseCount,
  }));

const topic = (id: string, name: string) => ({ __typename: 'Topic', id, name });

function answer({
  days = week([3, 0, 1, 2, 5, 21, 4]),
  learnedTopics = [] as ReturnType<typeof topic>[],
  fadingTopics = [] as ReturnType<typeof topic>[],
  gapTopics = [] as ReturnType<typeof topic>[],
} = {}) {
  const progress = { __typename: 'Progress', days, learnedTopics, fadingTopics, gapTopics };
  server.use(api.query('Progress', () => HttpResponse.json({ data: { progress } })));
}

function open(client = createClient()) {
  const router = createMemoryRouter([{ path: '/', element: <ProgressPage /> }]);
  const { unmount } = render(
    <Provider value={client}>
      <RouterProvider router={router} />
    </Provider>,
  );
  return { user: userEvent.setup(), unmount };
}

describe('ProgressPage', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('gets the local date as today from the mock, also just after midnight', async () => {
    vi.stubEnv('TZ', 'Europe/Kyiv');
    // 3 January in Kyiv, still 2 January in UTC.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-02T22:30:00Z') });

    open();

    expect(await screen.findByText(/3 січня, сьогодні/)).toBeInTheDocument();
  });

  it('says the day and the count of each of the 7 days, and marks today', async () => {
    answer();

    open();

    const list = await screen.findByRole('list', { name: 'Вправи за кожен день' });
    const items = within(list).getAllByRole('listitem');
    const texts = [
      'понеділок, 21 грудня: 3 вправи',
      'вівторок, 22 грудня: 0 вправ',
      'середа, 23 грудня: 1 вправа',
      'четвер, 24 грудня: 2 вправи',
      'пʼятниця, 25 грудня: 5 вправ',
      'субота, 26 грудня: 21 вправа',
      'неділя, 27 грудня, сьогодні: 4 вправи',
    ];
    expect(items).toHaveLength(texts.length);
    items.forEach((item, index) => {
      expect(within(item).getByText(texts[index] ?? '')).toBeInTheDocument();
    });
  });

  it.each([
    [[0, 0, 0, 0, 0, 0, 1], 'За 7 днів: 1 повторення'],
    [[1, 1, 0, 0, 0, 0, 1], 'За 7 днів: 3 повторення'],
    [[20, 20, 0, 0, 0, 0, 2], 'За 7 днів: 42 повторення'],
    [[5, 0, 0, 0, 0, 0, 0], 'За 7 днів: 5 повторень'],
  ])('shows the total of %j', async (counts, heading) => {
    answer({ days: week(counts) });

    open();

    expect(await screen.findByRole('heading', { name: heading })).toBeVisible();
  });

  it('groups the topics by memory state, each a link to the topic', async () => {
    answer({
      learnedTopics: [topic('graphql', 'GraphQL'), topic('rest', 'REST')],
      gapTopics: [topic('terraform', 'Terraform')],
    });

    open();

    const learned = await screen.findByRole('region', { name: 'Засвоєно' });
    expect(within(learned).getByRole('link', { name: 'GraphQL' })).toHaveAttribute(
      'href',
      '/topics/graphql',
    );
    expect(within(learned).getAllByRole('link')).toHaveLength(2);
    const gap = screen.getByRole('region', { name: 'Прогалина' });
    expect(within(gap).getByRole('link', { name: 'Terraform' })).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Забувається' })).not.toBeInTheDocument();
  });

  it.each([
    ['there are no days', []],
    ['every day is zero', week([0, 0, 0, 0, 0, 0, 0])],
  ])('says what to do when %s', async (_case, days) => {
    answer({ days });

    open();

    expect(await screen.findByText('За останні 7 днів повторень немає')).toBeVisible();
    expect(screen.getByText('Відкрийте тему й пройдіть квіз у підтемі.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'До тем' })).toHaveAttribute('href', '/topics');
    expect(screen.queryByRole('list', { name: 'Вправи за кожен день' })).not.toBeInTheDocument();
  });

  it('keeps the topic groups when there are no attempts', async () => {
    answer({ days: week([0, 0, 0, 0, 0, 0, 0]), fadingTopics: [topic('a', 'LangGraph')] });

    open();

    expect(await screen.findByRole('link', { name: 'LangGraph' })).toBeVisible();
    expect(screen.getByText('За останні 7 днів повторень немає')).toBeVisible();
  });

  it('shows a placeholder while the request runs', () => {
    server.use(
      api.query('Progress', async () => {
        await delay('infinite');
        return HttpResponse.error();
      }),
    );

    open();

    expect(screen.getByRole('status')).toHaveTextContent('Завантажую прогрес…');
  });

  it('shows an error and loads again after retry', async () => {
    server.use(api.query('Progress', () => HttpResponse.error(), { once: true }));
    const { user } = open();

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити прогрес');
    await user.click(screen.getByRole('button', { name: RETRY }));

    expect(await screen.findByRole('link', { name: 'LangGraph' })).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('asks again on a return visit', async () => {
    const client = createClient();
    answer({ learnedTopics: [topic('a', 'GraphQL')] });
    const { unmount } = open(client);
    await screen.findByRole('link', { name: 'GraphQL' });
    unmount();

    answer({ learnedTopics: [topic('b', 'Terraform')] });
    open(client);

    expect(await screen.findByRole('link', { name: 'Terraform' })).toBeVisible();
  });

  it('keeps the shown progress next to the error when a return visit has no network', async () => {
    const client = createClient();
    const { unmount } = open(client);
    await screen.findByRole('link', { name: 'LangGraph' });
    unmount();

    server.use(api.query('Progress', () => HttpResponse.error()));
    open(client);

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити прогрес');
    expect(screen.getByRole('link', { name: 'LangGraph' })).toBeVisible();
  });
});
