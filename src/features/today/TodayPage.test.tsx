import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Provider } from 'urql';
import { describe, expect, it } from 'vitest';
import { api } from '@/mocks/api';
import { setMockExercises } from '@/mocks/exercises/exerciseHandlers';
import { mockCard } from '@/mocks/exercises/mockExercise';
import { server } from '@/mocks/server';
import { mockTopic } from '@/mocks/topics/mockTopic';
import { setMockTopics } from '@/mocks/topics/topicHandlers';
import { createClient } from '@/shared/api/client';
import { paths } from '@/shared/routing/paths';
import { TodayPage } from './TodayPage';

function openToday() {
  const router = createMemoryRouter(
    [
      { path: paths.today, element: <TodayPage /> },
      { path: paths.repeat, element: <p>Екран повторення</p> },
      { path: paths.newTopic, element: <p>Екран нової теми</p> },
      { path: paths.subtopicPattern, element: <p>Екран підтеми</p> },
    ],
    { initialEntries: [paths.today] },
  );
  render(
    <Provider value={createClient()}>
      <RouterProvider router={router} />
    </Provider>,
  );
  return { user: userEvent.setup(), router };
}

function setDue(count: number) {
  const exercises = Array.from({ length: count }, (_, index) =>
    mockCard(`card-${String(index + 1)}`, 'Питання?', 'Відповідь.'),
  );
  setMockExercises([
    { subtopic: { id: 'state', title: 'State і nodes', topicName: 'LangGraph' }, exercises },
  ]);
}

const repeatLink = () => screen.queryByRole('link', { name: /^Повторити/ });

describe('TodayPage', () => {
  it('shows a placeholder while it loads', () => {
    openToday();

    expect(screen.getByRole('status')).toHaveTextContent('Завантажую…');
  });

  it.each([
    [1, 'близько 1 хвилини'],
    [2, 'близько 1 хвилини'],
    [3, 'близько 2 хвилин'],
    [10, 'близько 5 хвилин'],
  ])('shows %i due exercises and the time for them', async (count, time) => {
    setDue(count);

    openToday();

    expect(
      await screen.findByRole('link', { name: `Повторити (${String(count)})` }),
    ).toHaveAccessibleDescription(time);
    expect(screen.getByText(time)).toBeVisible();
  });

  it('opens the repetition with the button', async () => {
    const { user } = openToday();

    await user.click(await screen.findByRole('link', { name: 'Повторити (4)' }));

    expect(screen.getByText('Екран повторення')).toBeVisible();
  });

  it('links to the next subtopic', async () => {
    const { user, router } = openToday();

    await user.click(await screen.findByRole('link', { name: /Checkpointer/ }));

    expect(router.state.location.pathname).toBe('/topics/langgraph/subtopics/checkpointer');
  });

  it('says that all is done and shows the next subtopic when nothing is due', async () => {
    setDue(0);

    openToday();

    expect(await screen.findByRole('heading', { name: 'На сьогодні все' })).toBeVisible();
    expect(screen.getByRole('link', { name: /Checkpointer/ })).toHaveTextContent('LangGraph');
    expect(repeatLink()).not.toBeInTheDocument();
  });

  it('leaves the next subtopic out when there is none', async () => {
    setDue(0);
    setMockTopics([mockTopic('graphql', 'GraphQL', [['Schema', 'PASSED']])]);

    openToday();

    expect(await screen.findByRole('heading', { name: 'На сьогодні все' })).toBeVisible();
    expect(screen.queryByText('Далі вивчати')).not.toBeInTheDocument();
  });

  it('asks for the first topic and opens its form', async () => {
    setDue(0);
    setMockTopics([]);
    const { user } = openToday();

    expect(await screen.findByRole('heading', { name: 'Додайте першу тему' })).toBeVisible();
    expect(screen.queryByText('На сьогодні все')).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Нова тема' }));

    expect(screen.getByText('Екран нової теми')).toBeVisible();
  });

  it.each([
    ['the network fails', () => HttpResponse.error()],
    ['the server returns an error', () => HttpResponse.json({ errors: [{ message: 'boom' }] })],
  ])('shows an error and loads again on retry when %s', async (_case, fail) => {
    server.use(api.query('Today', fail, { once: true }));
    const { user } = openToday();

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити');
    await user.click(screen.getByRole('button', { name: 'Спробувати ще раз' }));

    expect(await screen.findByRole('link', { name: 'Повторити (4)' })).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('asks the server again on each visit', async () => {
    const { user, router } = openToday();
    await user.click(await screen.findByRole('link', { name: 'Повторити (4)' }));
    setDue(1);
    server.use(
      api.query('Today', async () => {
        await delay(20);
      }),
    );

    await router.navigate(paths.today);

    expect(await screen.findByRole('link', { name: 'Повторити (1)' })).toBeVisible();
  });

  it('keeps the plan under the error when a later visit has no network', async () => {
    const { user, router } = openToday();
    await user.click(await screen.findByRole('link', { name: 'Повторити (4)' }));
    server.use(api.query('Today', () => HttpResponse.error(), { once: true }));

    await router.navigate(paths.today);

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити');
    expect(screen.getByRole('link', { name: 'Повторити (4)' })).toBeVisible();
    setDue(1);
    await user.click(screen.getByRole('button', { name: 'Спробувати ще раз' }));

    expect(await screen.findByRole('link', { name: 'Повторити (1)' })).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
