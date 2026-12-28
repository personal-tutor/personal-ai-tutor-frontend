import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { Provider } from 'urql';
import { describe, expect, it } from 'vitest';
import { api } from '@/mocks/handlers';
import { server } from '@/mocks/server';
import { createClient } from '@/shared/api/client';
import { HealthStatus } from './HealthStatus';

const ERROR_TEXT = 'Немає зв’язку із сервером';
const RETRY_BUTTON = 'Спробувати ще раз';

const networkError = () => HttpResponse.error();

function renderStatus({ timeoutMs = 1000 } = {}) {
  render(
    <Provider value={createClient({ timeoutMs })}>
      <HealthStatus />
    </Provider>,
  );
  return userEvent.setup();
}

async function expectError() {
  expect(await screen.findByRole('alert')).toHaveTextContent(ERROR_TEXT);
  expect(screen.getByRole('button', { name: RETRY_BUTTON })).toBeVisible();
}

describe('HealthStatus', () => {
  it('shows loading while the request runs', () => {
    renderStatus();

    expect(screen.getByRole('status')).toHaveTextContent('Перевіряю зв’язок…');
  });

  it('shows that the server works', async () => {
    renderStatus();

    expect(await screen.findByText('Сервер працює')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([
    ['the network fails', networkError],
    ['GraphQL returns an error', () => HttpResponse.json({ errors: [{ message: 'boom' }] })],
    ['the answer is an HTML page', () => HttpResponse.html('<h1>Sign in</h1>')],
    [
      'the status is not ok',
      () => HttpResponse.json({ data: { health: { __typename: 'HealthStatus', status: 'down' } } }),
    ],
  ])('shows an error with a retry button when %s', async (_case, answer) => {
    server.use(api.query('Health', answer));

    renderStatus();

    await expectError();
  });

  it('shows an error when the request never ends', async () => {
    server.use(
      api.query('Health', async () => {
        await delay('infinite');
        return networkError();
      }),
    );

    renderStatus({ timeoutMs: 50 });

    await expectError();
  });

  it('asks again after retry', async () => {
    server.use(api.query('Health', networkError, { once: true }));
    const user = renderStatus();

    await user.click(await screen.findByRole('button', { name: RETRY_BUTTON }));

    expect(await screen.findByText('Сервер працює')).toBeVisible();
  });

  it('asks the server again after retry when the status was not ok', async () => {
    server.use(
      api.query(
        'Health',
        () =>
          HttpResponse.json({ data: { health: { __typename: 'HealthStatus', status: 'down' } } }),
        { once: true },
      ),
    );
    const user = renderStatus();

    await user.click(await screen.findByRole('button', { name: RETRY_BUTTON }));

    expect(await screen.findByText('Сервер працює')).toBeVisible();
  });

  it('shows loading and then the error again when retry fails', async () => {
    server.use(
      api.query('Health', async () => {
        await delay(100);
        return networkError();
      }),
    );
    const user = renderStatus();

    await user.click(await screen.findByRole('button', { name: RETRY_BUTTON }));

    expect(screen.getByRole('status')).toBeVisible();
    await expectError();
  });
});
