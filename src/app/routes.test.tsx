import { render, screen, within } from '@testing-library/react';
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
  it('shows the four sections', () => {
    openAt('/');

    const names = navigation()
      .getAllByRole('link')
      .map((link) => link.textContent);

    expect(names).toEqual(['Сьогодні', 'Теми', 'Бібліотека', 'Прогрес']);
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

  it('opens settings from the top bar', async () => {
    const user = openAt('/');

    await user.click(screen.getByRole('link', { name: 'Налаштування' }));

    expect(await screen.findByRole('heading', { name: 'Налаштування' })).toBeVisible();
  });
});

describe('unknown address', () => {
  it('shows a not found page with a link to the start page', () => {
    openAt('/nope');

    expect(screen.getByRole('heading', { name: 'Сторінку не знайдено' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'На Сьогодні' })).toHaveAttribute('href', '/');
  });
});
