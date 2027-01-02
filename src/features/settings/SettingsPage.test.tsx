import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { Provider } from 'urql';
import { describe, expect, it } from 'vitest';
import { api } from '@/mocks/api';
import { server } from '@/mocks/server';
import { createClient } from '@/shared/api/client';
import { SettingsPage } from './SettingsPage';

function answer(spentUsd: number, limitUsd: number, isLimitReached: boolean) {
  const usage = { __typename: 'Usage', spentUsd, limitUsd, isLimitReached };
  server.use(api.query('Usage', () => HttpResponse.json({ data: { usage } })));
}

function open(client = createClient()) {
  const { unmount } = render(
    <Provider value={client}>
      <SettingsPage />
    </Provider>,
  );
  return { user: userEvent.setup(), unmount };
}

const PAUSED = 'Ліміт досягнуто: генерацію та чат призупинено до кінця місяця. Повторення працює.';

describe('SettingsPage', () => {
  it.each([
    [1.2, 5, '$1.20 із $5'],
    [0, 5, '$0.00 із $5'],
    [2.345, 7.5, '$2.35 із $7.50'],
  ])('shows the spend %s of the limit %s', async (spent, limit, text) => {
    answer(spent, limit, false);

    open();

    expect(await screen.findByText(text)).toBeVisible();
    const bar = screen.getByRole('progressbar', { name: 'Витрачено з місячного ліміту' });
    expect(bar).toHaveAttribute('value', String(spent));
    expect(bar).toHaveAttribute('max', String(limit));
    expect(screen.queryByText(PAUSED)).not.toBeInTheDocument();
  });

  it('says what will stop at the limit', async () => {
    answer(1.2, 5, false);

    open();

    expect(
      await screen.findByText(
        'Після $5 генерація та чат зупиняться до кінця місяця. Повторення працюватиме.',
      ),
    ).toBeVisible();
  });

  it('says that generation and chat are paused when the limit is reached', async () => {
    answer(5.01, 5, true);

    open();

    expect(await screen.findByText(PAUSED)).toBeVisible();
    expect(screen.getByText('$5.01 із $5')).toBeVisible();
  });

  it('shows a placeholder while the request runs', () => {
    server.use(
      api.query('Usage', async () => {
        await delay('infinite');
        return HttpResponse.error();
      }),
    );

    open();

    expect(screen.getByRole('status')).toHaveTextContent('Завантажую витрати…');
  });

  it('shows an error and loads again after retry', async () => {
    server.use(api.query('Usage', () => HttpResponse.error(), { once: true }));
    const { user } = open();

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити витрати');
    await user.click(screen.getByRole('button', { name: 'Спробувати ще раз' }));

    expect(await screen.findByText('$1.20 із $5')).toBeVisible();
  });

  it('asks again on a return visit', async () => {
    const client = createClient();
    answer(1.2, 5, false);
    const { unmount } = open(client);
    await screen.findByText('$1.20 із $5');
    unmount();

    answer(2, 5, false);
    open(client);

    expect(await screen.findByText('$2.00 із $5')).toBeVisible();
  });

  it('keeps the shown spend next to the error when a return visit has no network', async () => {
    const client = createClient();
    const { unmount } = open(client);
    await screen.findByText('$1.20 із $5');
    unmount();

    server.use(api.query('Usage', () => HttpResponse.error()));
    open(client);

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити витрати');
    expect(screen.getByText('$1.20 із $5')).toBeVisible();
  });
});
