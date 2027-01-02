import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Provider } from 'urql';
import { describe, expect, it } from 'vitest';
import { createClient } from '@/shared/api/client';
import { routes } from './routes';

function openAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <Provider value={createClient()}>
      <RouterProvider router={router} />
    </Provider>,
  );
  return userEvent.setup();
}

function navigation() {
  return within(screen.getByRole('navigation', { name: 'Розділи' }));
}

describe('navigation', () => {
  it('shows the four sections and then settings', () => {
    openAt('/');

    const names = navigation()
      .getAllByRole('link')
      .map((link) => link.textContent);

    expect(names).toEqual(['Сьогодні', 'Теми', 'Бібліотека', 'Прогрес', 'Налаштування']);
  });

  it.each(['/topics', '/topics/'])('marks only the section of the address %s', (path) => {
    openAt(path);

    expect(navigation().getByRole('link', { current: 'page' })).toHaveTextContent('Теми');
  });

  it('opens a section with the keyboard', async () => {
    const user = openAt('/');
    const library = navigation().getByRole('link', { name: 'Бібліотека' });

    while (document.activeElement !== library) {
      await user.tab();
    }
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('heading', { name: 'Бібліотека' })).toBeVisible();
  });

  // CSS shows one of the two links: the top bar on a phone, the menu on a wider screen.
  it.each([
    ['the top bar', 'banner'],
    ['the navigation', 'navigation'],
  ])('opens settings from %s', async (_place, role) => {
    const user = openAt('/');

    await user.click(within(screen.getByRole(role)).getByRole('link', { name: 'Налаштування' }));

    expect(await screen.findByRole('heading', { name: 'Налаштування' })).toBeVisible();
  });
});

describe('screens that are not built yet', () => {
  it.each([['/topics/langgraph/plan', 'Редагування плану', 'Тут буде редагування плану.']])(
    'shows a placeholder at %s',
    (path, title, text) => {
      openAt(path);

      expect(screen.getByRole('heading', { level: 1, name: title })).toBeVisible();
      expect(screen.getByText(text)).toBeVisible();
    },
  );
});

describe('exercise screens', () => {
  it.each(['/topics/langgraph/subtopics/checkpointer/quiz', '/repeat'])(
    'hide the navigation at %s',
    async (path) => {
      openAt(path);

      // The heading of the question: the exercises are loaded.
      expect(await screen.findByRole('heading', { level: 2 })).toBeVisible();
      expect(screen.getByRole('link', { name: 'Закрити' })).toBeVisible();
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    },
  );
});

describe('closing a quiz', () => {
  const subtopic = '/topics/langgraph/subtopics/checkpointer';

  function openSubtopicFrom(entries: string[]) {
    const router = createMemoryRouter(routes, { initialEntries: entries });
    render(
      <Provider value={createClient()}>
        <RouterProvider router={router} />
      </Provider>,
    );
    return { user: userEvent.setup(), router };
  }

  it.each(['link', 'key'])('by the %s goes back, so Back leaves the subtopic', async (way) => {
    const { user, router } = openSubtopicFrom(['/topics', subtopic]);
    await user.click(await screen.findByRole('link', { name: 'Пройти квіз' }));
    await screen.findByRole('heading', { level: 2 });

    if (way === 'link') {
      await user.click(screen.getByRole('link', { name: 'Закрити' }));
    } else {
      await user.keyboard('{Escape}');
    }
    await screen.findByRole('link', { name: 'Пройти квіз' });
    await act(() => router.navigate(-1));

    expect(router.state.location.pathname).toBe('/topics');
  });

  it('by «Готово» goes back too', async () => {
    // The mock has no exercises for this subtopic, so the session is at its end at once.
    const { user, router } = openSubtopicFrom(['/topics', '/topics/graphql/subtopics/graphql-1']);
    await user.click(await screen.findByRole('link', { name: 'Пройти квіз' }));

    await user.click(await screen.findByRole('link', { name: 'Готово' }));
    await screen.findByRole('link', { name: 'Пройти квіз' });
    await act(() => router.navigate(-1));

    expect(router.state.location.pathname).toBe('/topics');
  });

  it('opened by its address goes to the subtopic', async () => {
    const { user, router } = openSubtopicFrom(['/topics', `${subtopic}/quiz`]);

    await screen.findByRole('heading', { level: 2 });
    await user.click(screen.getByRole('link', { name: 'Закрити' }));

    expect(router.state.location.pathname).toBe(subtopic);
    // The quiz was replaced, so Back does not open it again.
    await act(() => router.navigate(-1));
    expect(router.state.location.pathname).toBe('/topics');
  });
});

describe('unknown address', () => {
  it('shows a not found page with a link to the start page', () => {
    openAt('/nope');

    expect(screen.getByRole('heading', { name: 'Сторінку не знайдено' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'На Сьогодні' })).toHaveAttribute('href', '/');
  });
});

describe('the chat of a subtopic', () => {
  it('is opened from the top bar', async () => {
    openAt('/topics/langgraph/subtopics/checkpointer');

    const banner = within(screen.getByRole('banner'));

    expect(await banner.findByRole('button', { name: 'Запитати' })).toBeVisible();
  });
});
