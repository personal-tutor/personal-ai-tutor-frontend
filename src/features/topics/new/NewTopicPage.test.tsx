import { screen } from '@testing-library/react';
import { HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { describe, expect, it } from 'vitest';
import { api } from '@/mocks/api';
import { server } from '@/mocks/server';
import { openTopicsAt } from '../common/testTopics';

const SUBMIT = 'Знайти джерела';

/** The variables of each `createTopic` that the page sends. */
function sentTopics() {
  const sent: unknown[] = [];
  server.use(
    api.mutation('CreateTopic', ({ variables }) => {
      sent.push(variables.input);
    }),
  );
  return sent;
}

const nameField = () => screen.getByRole('textbox', { name: 'Назва' });

describe('NewTopicPage', () => {
  it('does not create a topic with an empty name and says why', async () => {
    const sent = sentTopics();
    const { user } = openTopicsAt('/topics/new');

    await user.type(nameField(), '   ');
    await user.click(screen.getByRole('button', { name: SUBMIT }));

    expect(nameField()).toHaveAccessibleDescription('Напишіть назву теми');
    expect(nameField()).toBeInvalid();
    expect(nameField()).toHaveFocus();
    expect(sent).toEqual([]);
  });

  it('drops the reason when the user changes the field', async () => {
    const { user } = openTopicsAt('/topics/new');
    await user.click(screen.getByRole('button', { name: SUBMIT }));

    await user.type(nameField(), 'Rust');

    expect(nameField()).toBeValid();
    expect(screen.queryByText('Напишіть назву теми')).not.toBeInTheDocument();
  });

  it('keeps the reason of a link until the link is right', async () => {
    const { user } = openTopicsAt('/topics/new');
    await user.type(nameField(), 'Rust');
    const link = screen.getByRole('textbox', { name: 'Посилання 1' });
    await user.type(link, 'example.com');
    await user.click(screen.getByRole('button', { name: SUBMIT }));

    await user.type(link, '/book');
    expect(link).toBeInvalid();

    await user.clear(link);
    await user.type(link, 'https://example.com');
    expect(link).toBeValid();
  });

  it('refuses a link without http and a name that is too long', async () => {
    const sent = sentTopics();
    const { user } = openTopicsAt('/topics/new');
    await user.click(nameField());
    await user.paste('а'.repeat(201));
    const link = screen.getByRole('textbox', { name: 'Посилання 1' });
    await user.type(link, 'ftp://example.com');

    await user.click(screen.getByRole('button', { name: SUBMIT }));

    expect(nameField()).toHaveAccessibleDescription('Назва має бути не довшою за 200 символів');
    expect(link).toHaveAccessibleDescription('Посилання має починатися з http:// або https://');
    expect(sent).toEqual([]);
  });

  it('refuses a pasted text that is too long', async () => {
    const { user } = openTopicsAt('/topics/new');
    await user.type(nameField(), 'Rust');
    const text = screen.getByRole('textbox', { name: 'Вставити текст' });
    await user.click(text);
    await user.paste('a'.repeat(20_001));

    await user.click(screen.getByRole('button', { name: SUBMIT }));

    expect(text).toHaveAccessibleDescription('Текст має бути не довшим за 20000 символів');
  });

  it('takes at most 10 links', async () => {
    const { user } = openTopicsAt('/topics/new');
    for (let count = 1; count < 10; count++) {
      await user.click(screen.getByRole('button', { name: 'Додати ще посилання' }));
    }

    expect(screen.getByRole('textbox', { name: 'Посилання 10' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Додати ще посилання' })).not.toBeInTheDocument();
  });

  it('sends the name, the filled links and the text, then opens the topic', async () => {
    const sent = sentTopics();
    const { user, router } = openTopicsAt('/topics/new');
    await user.type(nameField(), ' Rust ');
    await user.click(screen.getByRole('button', { name: 'Додати ще посилання' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Посилання 2' }),
      'https://doc.rust-lang.org',
    );
    await user.type(screen.getByRole('textbox', { name: 'Вставити текст' }), 'Нотатки');

    await user.click(screen.getByRole('button', { name: SUBMIT }));

    expect(await screen.findByRole('list', { name: 'Кроки пошуку' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/topics/new-1');
    expect(sent).toEqual([{ name: 'Rust', links: ['https://doc.rust-lang.org'], text: 'Нотатки' }]);
  });

  it('shows that the topic is being created and sends it once', async () => {
    let count = 0;
    server.use(
      api.mutation('CreateTopic', async () => {
        count += 1;
        await delay('infinite');
        return HttpResponse.error();
      }),
    );
    const { user } = openTopicsAt('/topics/new');
    await user.type(nameField(), 'Rust');
    const submit = screen.getByRole('button', { name: SUBMIT });

    await user.click(submit);
    await user.click(submit);

    expect(screen.getByRole('status')).toHaveTextContent('Створюю тему…');
    expect(submit).toHaveAttribute('aria-disabled', 'true');
    expect(count).toBe(1);
  });

  it('does not blame the connection when the server refuses the topic', async () => {
    server.use(
      api.mutation('CreateTopic', () => HttpResponse.json({ errors: [{ message: 'Refused' }] })),
    );
    const { user } = openTopicsAt('/topics/new');
    await user.type(nameField(), 'Rust');

    await user.click(screen.getByRole('button', { name: SUBMIT }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Не вдалося створити тему. Спробуйте ще раз.');
    expect(alert).not.toHaveTextContent('з’єднання');
  });

  it('drops the old failure when a field check stops the next submit', async () => {
    server.use(api.mutation('CreateTopic', () => HttpResponse.error()));
    const { user } = openTopicsAt('/topics/new');
    await user.type(nameField(), 'Rust');
    await user.click(screen.getByRole('button', { name: SUBMIT }));
    await screen.findByRole('alert');

    await user.clear(nameField());
    await user.click(screen.getByRole('button', { name: SUBMIT }));

    expect(nameField()).toBeInvalid();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps the input when the topic is not created', async () => {
    server.use(api.mutation('CreateTopic', () => HttpResponse.error()));
    const { user } = openTopicsAt('/topics/new');
    await user.type(nameField(), 'Rust');

    await user.click(screen.getByRole('button', { name: SUBMIT }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося створити тему. Перевірте з’єднання і спробуйте ще раз.',
    );
    expect(nameField()).toHaveValue('Rust');
  });
});
