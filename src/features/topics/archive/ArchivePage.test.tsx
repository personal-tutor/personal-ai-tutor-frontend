import { screen, waitFor, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { describe, expect, it } from 'vitest';
import { api } from '@/mocks/api';
import { server } from '@/mocks/server';
import { mockTopic } from '@/mocks/topics/mockTopic';
import { setMockTopics } from '@/mocks/topics/topicHandlers';
import { openTopicsAt } from '../common/testTopics';

const RESTORE = 'Повернути з архіву';

const archived = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    mockTopic(`a${String(index + 1)}`, `Стара ${String(index + 1)}`, undefined, {
      status: 'ARCHIVED',
    }),
  );

describe('ArchivePage', () => {
  it('restores an archived topic, which goes back to the list', async () => {
    setMockTopics(archived(1));
    const { user, router } = openTopicsAt('/topics/archive');

    await user.click(await screen.findByRole('button', { name: RESTORE }));

    expect(await screen.findByText('В архіві немає тем')).toBeVisible();
    await router.navigate('/topics');
    expect(await screen.findByRole('link', { name: 'Стара 1' })).toBeVisible();
  });

  it('keeps the topic and shows the error when restoring fails', async () => {
    setMockTopics(archived(1));
    server.use(api.mutation('RestoreTopic', () => HttpResponse.error()));
    const { user } = openTopicsAt('/topics/archive');

    await user.click(await screen.findByRole('button', { name: RESTORE }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося повернути тему');
    expect(screen.getByRole('link', { name: 'Стара 1' })).toBeVisible();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: RESTORE })).toBeEnabled();
    });
  });

  it('keeps the topic on the screen when the network is gone', async () => {
    setMockTopics(archived(1));
    const { user } = openTopicsAt('/topics/archive');
    const restore = await screen.findByRole('button', { name: RESTORE });
    server.use(http.all('/graphql', () => HttpResponse.error()));

    await user.click(restore);
    await delay(100);

    expect(screen.getByText('Не вдалося повернути тему. Спробуйте ще раз.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Стара 1' })).toBeVisible();
  });

  it('adds the next topics with "Показати ще"', async () => {
    setMockTopics(archived(21));
    const { user } = openTopicsAt('/topics/archive');

    await user.click(await screen.findByRole('button', { name: 'Показати ще' }));

    expect(await screen.findByRole('link', { name: 'Стара 21' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Стара 1' })).toBeVisible();
  });

  it('shows the error of an earlier page after the next one is shown', async () => {
    setMockTopics(archived(21));
    const { user } = openTopicsAt('/topics/archive');
    await user.click(await screen.findByRole('button', { name: 'Показати ще' }));
    await screen.findByRole('link', { name: 'Стара 21' });
    server.use(
      api.query('ArchivedTopics', ({ variables }) =>
        variables.after ? undefined : HttpResponse.error(),
      ),
    );

    const firstCard = screen.getByRole('link', { name: 'Стара 1' }).closest('li');
    await user.click(within(firstCard as HTMLElement).getByRole('button', { name: RESTORE }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити теми');
    expect(screen.getByRole('link', { name: 'Стара 2' })).toBeVisible();
  });

  it('updates the list after a later change, when one refetch was lost', async () => {
    setMockTopics(archived(2));
    const { user } = openTopicsAt('/topics/archive');
    await screen.findByRole('link', { name: 'Стара 2' });
    server.use(api.query('ArchivedTopics', () => HttpResponse.error(), { once: true }));
    const restore = async (name: string) => {
      const card = screen.getByRole('link', { name }).closest('li') as HTMLElement;
      await user.click(within(card).getByRole('button', { name: RESTORE }));
    };
    await restore('Стара 1');
    await screen.findByText('Не вдалося завантажити теми');

    await restore('Стара 2');

    expect(await screen.findByText('В архіві немає тем')).toBeVisible();
  });

  it('shows no old error on the next visit when the network is back', async () => {
    const { router } = openTopicsAt('/topics/archive');
    await screen.findByRole('link', { name: 'Docker' });
    // The list of topics asks for the archive too, so leave to a topic.
    const leave = async () => {
      await router.navigate('/topics/langgraph');
      await screen.findByRole('heading', { name: 'LangGraph' });
    };
    await leave();
    server.use(http.all('/graphql', () => HttpResponse.error()));
    await router.navigate('/topics/archive');
    await screen.findByText('Не вдалося завантажити теми');
    await leave();
    server.resetHandlers();
    server.use(
      api.query('ArchivedTopics', async () => {
        await delay('infinite');
        return HttpResponse.error();
      }),
    );

    await router.navigate('/topics/archive');

    expect(await screen.findByRole('link', { name: 'Docker' })).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  // A disabled button loses the focus, so it is only marked as busy.
  it('keeps the button focusable and sends one request while it restores', async () => {
    let requests = 0;
    server.use(
      api.mutation('RestoreTopic', async () => {
        requests += 1;
        await delay('infinite');
        return HttpResponse.error();
      }),
    );
    const { user } = openTopicsAt('/topics/archive');
    const card = (await screen.findByRole('link', { name: 'Docker' })).closest('li') as HTMLElement;
    const restore = within(card).getByRole('button', { name: RESTORE });

    await user.click(restore);
    await user.click(restore);

    expect(restore).toHaveAttribute('aria-disabled', 'true');
    expect(restore).toBeEnabled();
    expect(restore).toHaveFocus();
    expect(requests).toBe(1);
  });

  it('shows an error when the list cannot be loaded', async () => {
    server.use(api.query('ArchivedTopics', () => HttpResponse.error()));

    openTopicsAt('/topics/archive');

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити теми');
  });
});
