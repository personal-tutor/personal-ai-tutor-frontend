import { screen, waitFor, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { describe, expect, it } from 'vitest';
import { api } from '@/mocks/api';
import { server } from '@/mocks/server';
import { mockTopic } from '@/mocks/topics/mockTopic';
import { setMockTopics } from '@/mocks/topics/topicHandlers';
import { openTopicsAt } from '../common/testTopics';

const MENU = 'Меню теми';

function subtopic(title: string) {
  return within(screen.getByRole('link', { name: new RegExp(`^${title}`) }));
}

async function openTopic() {
  const opened = openTopicsAt('/topics/langgraph');
  await screen.findByRole('heading', { name: 'LangGraph' });
  return opened;
}

describe('TopicPage', () => {
  it('shows the plan by sections with the state of each subtopic', async () => {
    await openTopic();

    const sections = screen.getAllByRole('heading', { level: 3 });
    expect(sections.map((heading) => heading.textContent)).toEqual([
      'Основи',
      'Керування виконанням',
      'Агенти',
    ]);
    expect(subtopic('State і nodes').getByText('Засвоєно')).toBeVisible();
    expect(subtopic('Edges').getByText('Забувається')).toBeVisible();
    expect(subtopic('Checkpointer').getByText('Готово')).toBeVisible();
    expect(subtopic('Interrupts').getByText('Генерується')).toBeVisible();
    expect(subtopic('Tools').getByText('Не почато')).toBeVisible();
  });

  it('marks only the next subtopic and offers to study it', async () => {
    await openTopic();

    expect(screen.getAllByText('Далі')).toHaveLength(1);
    expect(subtopic('Checkpointer').getByText('Далі')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Вчити: Checkpointer' })).toHaveAttribute(
      'href',
      '/topics/langgraph/subtopics/checkpointer',
    );
  });

  it('shows loading while the request runs', () => {
    server.use(
      api.query('Topic', async () => {
        await delay('infinite');
        return HttpResponse.error();
      }),
    );

    openTopicsAt('/topics/langgraph');

    expect(screen.getByRole('status')).toHaveTextContent('Завантажую тему…');
  });

  it('shows an error with retry and a way back when the topic cannot be loaded', async () => {
    server.use(api.query('Topic', () => HttpResponse.error(), { once: true }));
    const { user } = openTopicsAt('/topics/langgraph');

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити тему');
    expect(screen.getByRole('link', { name: 'Усі теми' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Спробувати ще раз' }));

    expect(await screen.findByRole('heading', { name: 'LangGraph' })).toBeVisible();
  });

  it('archives the topic and goes to the list', async () => {
    const { user, router } = await openTopic();

    await user.click(screen.getByRole('button', { name: MENU }));
    await user.click(screen.getByRole('button', { name: 'Архівувати тему' }));

    expect(await screen.findByRole('link', { name: 'Архів тем (3)' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/topics');
    expect(screen.queryByRole('link', { name: 'LangGraph' })).not.toBeInTheDocument();
  });

  it('removes nothing before delete is confirmed', async () => {
    let deletes = 0;
    server.use(
      api.mutation('DeleteTopic', () => {
        deletes += 1;
        return undefined;
      }),
    );
    const { user } = await openTopic();

    await user.click(screen.getByRole('button', { name: MENU }));
    await user.click(screen.getByRole('button', { name: 'Видалити тему' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Видалити тему LangGraph?' }));
    expect(dialog.getByText(/не можна скасувати/)).toBeVisible();
    await user.click(dialog.getByRole('button', { name: 'Скасувати' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'LangGraph' })).toBeVisible();
    expect(deletes).toBe(0);
  });

  it('deletes the topic after confirmation and goes to the list', async () => {
    const { user, router } = await openTopic();

    await user.click(screen.getByRole('button', { name: MENU }));
    await user.click(screen.getByRole('button', { name: 'Видалити тему' }));
    await user.click(screen.getByRole('button', { name: 'Видалити' }));

    expect(await screen.findByRole('link', { name: 'GraphQL' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/topics');
    expect(screen.queryByRole('link', { name: 'LangGraph' })).not.toBeInTheDocument();
  });

  it.each([
    ['ArchiveTopic', ['Архівувати тему'], 'Не вдалося архівувати тему'],
    ['DeleteTopic', ['Видалити тему', 'Видалити'], 'Не вдалося видалити тему'],
  ])('keeps the topic and shows the error when %s fails', async (operation, buttons, message) => {
    server.use(api.mutation(operation, () => HttpResponse.error()));
    const { user, router } = await openTopic();

    await user.click(screen.getByRole('button', { name: MENU }));
    for (const name of buttons) {
      await user.click(screen.getByRole('button', { name }));
    }

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByRole('heading', { name: 'LangGraph' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/topics/langgraph');
  });

  it('keeps the topic on the screen when the network is gone', async () => {
    const { user } = await openTopic();
    server.use(http.all('/graphql', () => HttpResponse.error()));

    await user.click(screen.getByRole('button', { name: MENU }));
    await user.click(screen.getByRole('button', { name: 'Архівувати тему' }));
    await delay(100);

    expect(screen.getByRole('alert')).toHaveTextContent('Не вдалося архівувати тему');
    expect(screen.getByRole('heading', { name: 'LangGraph' })).toBeVisible();
  });

  it('asks the server again when it refused the change', async () => {
    const { user } = await openTopic();
    // Deleted on another device.
    setMockTopics([]);

    await user.click(screen.getByRole('button', { name: MENU }));
    await user.click(screen.getByRole('button', { name: 'Архівувати тему' }));

    expect(await screen.findByText('Не вдалося завантажити тему')).toBeVisible();
  });

  it('shows the real list on the next visit when the answer to a change was lost', async () => {
    const { user, router } = openTopicsAt('/topics');
    await user.click(await screen.findByRole('link', { name: 'LangGraph' }));
    await screen.findByRole('heading', { name: 'LangGraph' });
    server.use(
      api.mutation('ArchiveTopic', () => {
        // The server did the change, and then the connection broke.
        setMockTopics([mockTopic('other', 'Інша тема')]);
        return HttpResponse.error();
      }),
    );

    await user.click(screen.getByRole('button', { name: MENU }));
    await user.click(screen.getByRole('button', { name: 'Архівувати тему' }));
    await screen.findByRole('alert');
    await router.navigate('/topics');

    expect(await screen.findByRole('link', { name: 'Інша тема' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'LangGraph' })).not.toBeInTheDocument();
  });

  it.each([
    ['topic', '/topics/langgraph', 'heading', 'Не вдалося завантажити тему'],
    ['list', '/topics', 'link', 'Не вдалося завантажити теми'],
  ])('keeps the shown %s when a later visit cannot load it', async (_what, path, role, error) => {
    const { router } = openTopicsAt(path);
    await screen.findByRole(role, { name: 'LangGraph' });
    await router.navigate('/topics/archive');
    await screen.findByText('Архівовані теми не беруть участі в повторенні.');
    server.use(http.all('/graphql', () => HttpResponse.error()));

    await router.navigate(path);
    // The archive page shows the same error text, so wait until it is gone.
    await waitFor(() => {
      expect(screen.queryByText('Архівовані теми не беруть участі в повторенні.')).toBeNull();
    });

    expect(await screen.findByText(error)).toBeVisible();
    expect(screen.getByRole(role, { name: 'LangGraph' })).toBeVisible();
  });

  it.each([
    ['topic', '/topics/langgraph', 'Topic', 'heading', 'Не вдалося завантажити тему'],
    ['list', '/topics', 'Topics', 'link', 'Не вдалося завантажити теми'],
  ])(
    'shows no old %s error on the next visit when the network is back',
    async (_what, path, operation, role, error) => {
      const { router } = openTopicsAt(path);
      await screen.findByRole(role, { name: 'LangGraph' });
      const leave = async () => {
        await router.navigate('/topics/archive');
        await screen.findByText('Архівовані теми не беруть участі в повторенні.');
      };
      await leave();
      server.use(http.all('/graphql', () => HttpResponse.error()));
      await router.navigate(path);
      await waitFor(() => {
        expect(screen.queryByText('Архівовані теми не беруть участі в повторенні.')).toBeNull();
      });
      await screen.findByText(error);
      await leave();
      server.resetHandlers();
      server.use(
        api.query(operation, async () => {
          await delay('infinite');
          return HttpResponse.error();
        }),
      );

      await router.navigate(path);

      expect(await screen.findByRole(role, { name: 'LangGraph' })).toBeVisible();
      expect(screen.queryByText(error)).not.toBeInTheDocument();
    },
  );

  it('drops the shown topic when the server says that it is gone', async () => {
    const { router } = await openTopic();
    await router.navigate('/topics/archive');
    await screen.findByText('Архівовані теми не беруть участі в повторенні.');
    setMockTopics([]);

    await router.navigate('/topics/langgraph');

    expect(await screen.findByText('Не вдалося завантажити тему')).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'LangGraph' })).not.toBeInTheDocument();
  });

  it('does not pull back to the list after the user has left', async () => {
    server.use(
      api.mutation('ArchiveTopic', async () => {
        await delay(100);
        return HttpResponse.json({
          data: { archiveTopic: { __typename: 'Topic', id: 'langgraph', status: 'ARCHIVED' } },
        });
      }),
    );
    const { user, router } = await openTopic();

    await user.click(screen.getByRole('button', { name: MENU }));
    await user.click(screen.getByRole('button', { name: 'Архівувати тему' }));
    await router.navigate('/topics/archive');
    await delay(200);

    expect(router.state.location.pathname).toBe('/topics/archive');
  });

  it('keeps the menu button focusable and closed while a change runs', async () => {
    server.use(
      api.mutation('ArchiveTopic', async () => {
        await delay('infinite');
        return HttpResponse.error();
      }),
    );
    const { user } = await openTopic();
    const menu = screen.getByRole('button', { name: MENU });

    await user.click(menu);
    await user.click(screen.getByRole('button', { name: 'Архівувати тему' }));
    await user.click(menu);

    expect(menu).toHaveAttribute('aria-disabled', 'true');
    expect(menu).toBeEnabled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('offers to restore an archived topic instead of archiving it', async () => {
    const { user } = openTopicsAt('/topics/docker');
    await screen.findByRole('heading', { name: 'Docker' });

    await user.click(screen.getByRole('button', { name: MENU }));
    expect(screen.queryByRole('button', { name: 'Архівувати тему' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Повернути з архіву' }));

    expect(await screen.findByRole('link', { name: 'Архів тем (1)' })).toBeVisible();
  });

  it.each([
    ['GENERATING', false],
    ['DRAFT', false],
    ['APPROVED', true],
  ] as const)('offers to edit the plan of a %s topic: %s', async (status, isOffered) => {
    setMockTopics([mockTopic('a', 'Rust', undefined, { status })]);
    const { user } = openTopicsAt('/topics/a');

    await user.click(await screen.findByRole('button', { name: MENU }));

    expect(screen.queryAllByRole('link', { name: 'Редагувати план' })).toHaveLength(
      isOffered ? 1 : 0,
    );
  });
});
