import { screen, within } from '@testing-library/react';
import { HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { describe, expect, it } from 'vitest';
import { api } from '@/mocks/api';
import { server } from '@/mocks/server';
import { mockTopic } from '@/mocks/topics/mockTopic';
import { setMockTopics } from '@/mocks/topics/topicHandlers';
import { openTopicsAt } from '../common/testTopics';

const MORE = 'Показати ще';
const RETRY = 'Спробувати ще раз';

const manyTopics = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    mockTopic(`t${String(index + 1)}`, `Тема ${String(index + 1)}`),
  );

async function card(name: string) {
  const link = await screen.findByRole('link', { name });
  const item = link.closest('li');
  if (!item) {
    throw new Error(`${name} is not in a list`);
  }
  return within(item);
}

const shownNames = () =>
  screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);

describe('TopicsPage', () => {
  it.each([
    ['LEARNED', 'Засвоєно'],
    ['FADING', 'Забувається'],
    ['GAP', 'Прогалина'],
    [null, 'Ще нічого повторювати'],
  ] as const)('shows progress, the memory state %s and the status', async (memoryState, word) => {
    const subtopics: Parameters<typeof mockTopic>[2] = [
      ['Schema', 'PASSED'],
      ['Resolvers', 'NOT_STARTED'],
    ];
    setMockTopics([mockTopic('a', 'GraphQL', subtopics, { memoryState })]);

    openTopicsAt('/topics');
    const topic = await card('GraphQL');

    expect(topic.getByText('пройдено 1 з 2')).toBeVisible();
    expect(topic.getByRole('progressbar', { name: 'Прогрес' })).toHaveAttribute('value', '1');
    expect(topic.getByText(word)).toBeVisible();
    expect(topic.getByText('вивчається')).toBeVisible();
  });

  it.each([
    ['DRAFT', 'чернетка: план ще не затверджено'],
    ['GENERATING', 'генерується'],
  ] as const)('shows the status %s', async (status, word) => {
    setMockTopics([mockTopic('a', 'Kubernetes', undefined, { status })]);

    openTopicsAt('/topics');

    expect((await card('Kubernetes')).getByText(word)).toBeVisible();
  });

  it('shows loading while the request runs', () => {
    server.use(
      api.query('Topics', async () => {
        await delay('infinite');
        return HttpResponse.error();
      }),
    );

    openTopicsAt('/topics');

    expect(screen.getByRole('status')).toHaveTextContent('Завантажую теми…');
  });

  it('asks to add the first topic when there is none', async () => {
    setMockTopics([]);

    openTopicsAt('/topics');

    expect(await screen.findByText('Додайте першу тему')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Нова тема' })).toHaveAttribute('href', '/topics/new');
  });

  it('shows an error and loads again after retry', async () => {
    setMockTopics(manyTopics(1));
    server.use(api.query('Topics', () => HttpResponse.error(), { once: true }));
    const { user } = openTopicsAt('/topics');

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити теми');
    await user.click(screen.getByRole('button', { name: RETRY }));

    expect(await screen.findByRole('link', { name: 'Тема 1' })).toBeVisible();
  });

  it('adds the next topics and keeps the shown ones', async () => {
    setMockTopics(manyTopics(41));
    const { user } = openTopicsAt('/topics');
    await screen.findByRole('link', { name: 'Тема 20' });
    expect(shownNames()).toHaveLength(20);

    await user.click(screen.getByRole('button', { name: MORE }));
    await screen.findByRole('link', { name: 'Тема 40' });
    await user.click(screen.getByRole('button', { name: MORE }));
    await screen.findByRole('link', { name: 'Тема 41' });

    expect(shownNames()).toEqual(manyTopics(41).map((topic) => topic.name));
    expect(screen.queryByRole('button', { name: MORE })).not.toBeInTheDocument();
  });

  it('keeps the shown topics and can try again when the next page fails', async () => {
    setMockTopics(manyTopics(21));
    server.use(
      api.query('Topics', ({ variables }) => (variables.after ? HttpResponse.error() : undefined)),
    );
    const { user } = openTopicsAt('/topics');

    await user.click(await screen.findByRole('button', { name: MORE }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити теми');
    expect(shownNames()).toHaveLength(20);

    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: RETRY }));

    expect(await screen.findByRole('link', { name: 'Тема 21' })).toBeVisible();
    expect(shownNames()).toHaveLength(21);
  });

  it('shows the number of all archived topics', async () => {
    setMockTopics(manyTopics(23).map((topic) => ({ ...topic, status: 'ARCHIVED' })));

    openTopicsAt('/topics');

    expect(await screen.findByRole('link', { name: 'Архів тем (23)' })).toHaveAttribute(
      'href',
      '/topics/archive',
    );
  });
});
