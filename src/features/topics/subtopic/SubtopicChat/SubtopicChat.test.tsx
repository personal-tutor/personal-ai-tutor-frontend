import { act, screen, within } from '@testing-library/react';
import { HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/mocks/api';
import { server } from '@/mocks/server';
import { setMockChat, type MockMessage } from '@/mocks/topics/chatHandlers';
import { mockTopic } from '@/mocks/topics/mockTopic';
import { setMockTopics } from '@/mocks/topics/topicHandlers';
import { openTopicsAt } from '@/features/topics/common/testTopics';

const OPEN = 'Запитати';
const FIELD = 'Ваше запитання';
const SEND = 'Надіслати';
const TO_SUMMARY = 'Додати в конспект';
const TO_EXERCISE = 'Зробити вправу';
const RETRY = 'Спробувати ще раз';

const QUESTION: MockMessage = { id: 'q', role: 'USER', content: 'Що таке lifetime?' };
const ANSWER: MockMessage = {
  id: 'a',
  role: 'ASSISTANT',
  content: 'Це **час життя** посилання.',
  sourceId: 'docs',
};

function open(
  messages: MockMessage[] = [QUESTION, ANSWER],
  options = {},
  summary = 'Конспект про lifetimes.',
) {
  const topic = mockTopic('rust', 'Rust', [['Lifetimes', 'READY']], {
    sources: [
      { id: 'docs', kind: 'OFFICIAL_DOC', url: 'https://doc.rust-lang.org/book/', approved: true },
    ],
  });
  Object.assign(topic.sections[0]?.subtopics[0] ?? {}, { summary });
  setMockTopics([topic]);
  setMockChat({ 'rust-1': messages }, options);
  return openTopicsAt('/topics/rust/subtopics/rust-1');
}

async function openChat(...args: Parameters<typeof open>) {
  const opened = open(...args);
  await opened.user.click(await screen.findByRole('button', { name: OPEN }));
  const chat = within(await screen.findByRole('dialog', { name: 'Запитати' }));
  return { ...opened, chat };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the saved messages', () => {
  it('are shown with the oldest first when the chat is opened', async () => {
    const { chat } = await openChat();

    expect(await chat.findByText('час життя')).toBeVisible();
    const items = chat.getAllByRole('listitem').map((item) => item.textContent);
    expect(items[0]).toContain('Що таке lifetime?');
    expect(items[1]).toContain('час життя');
  });

  it('are not asked for before the chat is opened', async () => {
    let count = 0;
    server.use(
      api.query('SubtopicMessages', () => {
        count += 1;
      }),
    );

    open();
    await screen.findByRole('button', { name: OPEN });
    await act(() => delay(50));

    expect(count).toBe(0);
  });

  it('come in pages, and the older ones on request', async () => {
    const messages = Array.from({ length: 25 }, (_, index): MockMessage => ({
      id: `m${String(index)}`,
      role: 'USER',
      content: `Запитання номер ${String(index)}.`,
    }));
    const { user, chat } = await openChat(messages);

    expect(await chat.findByText('Запитання номер 24.')).toBeVisible();
    expect(chat.queryByText('Запитання номер 4.')).not.toBeInTheDocument();
    await user.click(chat.getByRole('button', { name: 'Показати раніші' }));
    // The pressed button is gone, and the focus must not go with it.
    expect(chat.getByRole('region', { name: 'Повідомлення' })).toHaveFocus();

    expect(await chat.findByText('Запитання номер 0.')).toBeVisible();
    const items = chat.getAllByRole('listitem').map((item) => item.textContent);
    expect(items).toHaveLength(25);
    expect(items[0]).toBe('Ви: Запитання номер 0.');
  });

  it('show a placeholder while they load', async () => {
    server.use(
      api.query('SubtopicMessages', async () => {
        await delay('infinite');
        return HttpResponse.error();
      }),
    );

    const { chat } = await openChat();

    expect(chat.getByText('Завантажую чат…')).toBeInTheDocument();
  });

  it('say when there are none', async () => {
    const { chat } = await openChat([]);

    expect(await chat.findByText('Запитань ще немає. Запитайте про цю підтему.')).toBeVisible();
  });

  it('say when they fail to load, and load again on request', async () => {
    server.use(api.query('SubtopicMessages', () => HttpResponse.error(), { once: true }));
    const { user, chat } = await openChat();

    expect(await chat.findByRole('alert')).toHaveTextContent('Не вдалося завантажити чат');
    await user.click(chat.getByRole('button', { name: RETRY }));

    expect(await chat.findByText('Що таке lifetime?')).toBeVisible();
  });
});

describe('an answer', () => {
  it('shows its source as a link', async () => {
    const { chat } = await openChat();

    expect(
      await chat.findByRole('link', { name: 'doc.rust-lang.org/book, офіційна документація' }),
    ).toHaveAttribute('href', 'https://doc.rust-lang.org/book/');
    expect(chat.getByText(/Джерело теми/)).toBeVisible();
    expect(chat.queryByText(/Зі знань моделі/)).not.toBeInTheDocument();
  });

  it('from the knowledge of the model is marked', async () => {
    const { chat } = await openChat([
      { id: 'a', role: 'ASSISTANT', content: 'Відповідь.', isFromModelKnowledge: true },
    ]);

    expect(await chat.findByText('Зі знань моделі, не з джерел теми')).toBeVisible();
    expect(chat.queryByText(/Джерело теми/)).not.toBeInTheDocument();
  });

  it('is shown as safely as the summary', async () => {
    const { chat } = await openChat([
      {
        id: 'a',
        role: 'ASSISTANT',
        content:
          '<img src="x" onerror="alert(1)"> [натисни](javascript:alert(1)) ![лічильник](https://tracker.example.com/p.png)',
      },
    ]);

    expect(await chat.findByRole('link', { name: 'лічильник' })).toBeVisible();
    expect(chat.queryByRole('img')).not.toBeInTheDocument();
    expect(chat.queryByRole('link', { name: 'натисни' })).not.toBeInTheDocument();
    expect(chat.getByText(/onerror/)).toBeVisible();
  });

  it('has footnotes of its own, apart from those of the summary', async () => {
    const note = (text: string) => `Текст[^1].\n\n[^1]: ${text}`;
    const { user } = open(
      [{ id: 'a', role: 'ASSISTANT', content: note('Примітка відповіді.') }],
      {},
      note('Примітка конспекту.'),
    );

    await user.click(await screen.findByRole('button', { name: OPEN }));
    await within(screen.getByRole('dialog')).findByText('Примітка відповіді.');
    await screen.findByText('Примітка конспекту.');

    const ids = [...document.querySelectorAll('[data-footnote-ref]')].map((link) =>
      link.getAttribute('href'),
    );
    expect(new Set(ids).size).toBe(2);
    for (const link of document.querySelectorAll('[data-footnote-ref]')) {
      const target = document.getElementById(link.getAttribute('href')?.slice(1) ?? '');
      expect(target?.closest('dialog')).toBe(link.closest('dialog'));
    }
  });

  it('is added to the summary, which then shows it', async () => {
    const { user, chat } = await openChat();

    await user.click(await chat.findByRole('button', { name: TO_SUMMARY }));

    const done = await chat.findByRole('button', { name: 'Додано в конспект' });
    expect(done).toHaveAttribute('aria-disabled', 'true');
    // The page under the sheet has the new summary.
    expect(await screen.findAllByText('час життя')).toHaveLength(2);
  });

  it('is made into an exercise once', async () => {
    let sent = 0;
    server.use(
      api.mutation('CreateExerciseFromAnswer', () => {
        sent += 1;
      }),
    );
    const { user, chat } = await openChat();

    await user.click(await chat.findByRole('button', { name: TO_EXERCISE }));
    const done = await chat.findByRole('button', { name: 'Вправу створено' });
    await user.click(done);

    expect(sent).toBe(1);
  });

  it('says when an action fails, and allows it again', async () => {
    server.use(
      api.mutation(
        'SaveAnswerToSummary',
        () => HttpResponse.json({ errors: [{ message: 'Refused' }] }),
        { once: true },
      ),
    );
    const { user, chat } = await openChat();

    await user.click(await chat.findByRole('button', { name: TO_SUMMARY }));
    expect(await chat.findByRole('alert')).toHaveTextContent('Не вдалося додати в конспект');
    await user.click(chat.getByRole('button', { name: TO_SUMMARY }));

    expect(await chat.findByRole('button', { name: 'Додано в конспект' })).toBeVisible();
    expect(chat.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('asking a question', () => {
  it('shows the question and the answer, and empties the field', async () => {
    const { user, chat } = await openChat([]);

    await user.type(chat.getByRole('textbox', { name: FIELD }), '  Що таке borrow?  ');
    await user.click(chat.getByRole('button', { name: SEND }));

    expect(await chat.findByText('Відповідь на запитання «Що таке borrow?».')).toBeVisible();
    expect(chat.getByText('Що таке borrow?')).toBeVisible();
    expect(chat.getByRole('textbox', { name: FIELD })).toHaveValue('');
  });

  it('keeps the question on the screen until the saved messages come', async () => {
    const { user, chat } = await openChat([]);
    await chat.findByText('Запитань ще немає. Запитайте про цю підтему.');
    server.use(
      api.query('SubtopicMessages', async () => {
        await delay(200);
        return undefined;
      }),
    );

    await user.type(chat.getByRole('textbox', { name: FIELD }), 'Що таке borrow?');
    await user.click(chat.getByRole('button', { name: SEND }));
    await act(() => delay(80));

    expect(chat.getByText('Що таке borrow?', { selector: 'p' })).toBeVisible();
    expect(chat.queryByText(/Запитань ще немає/)).not.toBeInTheDocument();
    expect(await chat.findByText('Відповідь на запитання «Що таке borrow?».')).toBeVisible();
  });

  it('sends nothing for an empty text', async () => {
    let sent = 0;
    server.use(
      api.mutation('AskQuestion', () => {
        sent += 1;
      }),
    );
    const { user, chat } = await openChat([]);

    await user.type(chat.getByRole('textbox', { name: FIELD }), '   ');
    await user.click(chat.getByRole('button', { name: SEND }));
    await act(() => delay(50));

    expect(sent).toBe(0);
  });

  it('keeps a failed question, which can be sent again', async () => {
    const { user, chat } = await openChat([]);
    const field = chat.getByRole('textbox', { name: FIELD });

    await user.type(field, 'Тут буде помилка');
    await user.click(chat.getByRole('button', { name: SEND }));

    expect(await chat.findByRole('alert')).toHaveTextContent('Не вдалося отримати відповідь');
    expect(field).toHaveValue('Тут буде помилка');
    await user.click(chat.getByRole('button', { name: SEND }));

    expect(await chat.findByText('Відповідь на запитання «Тут буде помилка».')).toBeVisible();
    expect(chat.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('is not kept when only the response was lost, so it is not paid for twice', async () => {
    server.use(
      api.mutation('AskQuestion', () => {
        setMockChat({ 'rust-1': [QUESTION, ANSWER] });
        return HttpResponse.error();
      }),
    );
    const { user, chat } = await openChat([]);
    await chat.findByText('Запитань ще немає. Запитайте про цю підтему.');

    await user.type(chat.getByRole('textbox', { name: FIELD }), QUESTION.content);
    await user.click(chat.getByRole('button', { name: SEND }));

    expect(await chat.findByText('час життя')).toBeVisible();
    await vi.waitFor(() => {
      expect(chat.getByRole('textbox', { name: FIELD })).toHaveValue('');
    });
    expect(chat.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('is not kept after a lost response also when the chat had not loaded', async () => {
    server.use(
      api.query('SubtopicMessages', () => HttpResponse.error(), { once: true }),
      api.mutation('AskQuestion', () => {
        setMockChat({ 'rust-1': [QUESTION, ANSWER] });
        return HttpResponse.error();
      }),
    );
    const { user, chat } = await openChat([]);
    await chat.findByText('Не вдалося завантажити чат');

    await user.type(chat.getByRole('textbox', { name: FIELD }), QUESTION.content);
    await user.click(chat.getByRole('button', { name: SEND }));

    expect(await chat.findByText('час життя')).toBeVisible();
    await vi.waitFor(() => {
      expect(chat.getByRole('textbox', { name: FIELD })).toHaveValue('');
    });
  });

  it('is not asked again when the network dropped after the server saved it', async () => {
    let sent = 0;
    const { user, chat } = await openChat([]);
    await chat.findByText('Запитань ще немає. Запитайте про цю підтему.');
    server.use(
      api.mutation('AskQuestion', () => {
        sent += 1;
        setMockChat({ 'rust-1': [QUESTION, ANSWER] });
        return HttpResponse.error();
      }),
      // The network is still down when the chat is read after the failure.
      api.query('SubtopicMessages', () => HttpResponse.error(), { once: true }),
    );
    const field = chat.getByRole('textbox', { name: FIELD });

    await user.type(field, QUESTION.content);
    await user.click(chat.getByRole('button', { name: SEND }));
    await chat.findByText(/Не вдалося отримати відповідь/);
    await user.click(chat.getByRole('button', { name: SEND }));

    expect(await chat.findByText('час життя')).toBeVisible();
    await vi.waitFor(() => {
      expect(field).toHaveValue('');
    });
    expect(sent).toBe(1);
  });

  it('is not asked again when the chat could be read neither before nor after it', async () => {
    let sent = 0;
    let isDown = true;
    server.use(
      api.query('SubtopicMessages', () => (isDown ? HttpResponse.error() : undefined)),
      api.mutation('AskQuestion', () => {
        sent += 1;
        setMockChat({ 'rust-1': [QUESTION, ANSWER] });
        return HttpResponse.error();
      }),
    );
    const { user, chat } = await openChat([]);
    await chat.findByText('Не вдалося завантажити чат');
    const field = chat.getByRole('textbox', { name: FIELD });

    await user.type(field, QUESTION.content);
    await user.click(chat.getByRole('button', { name: SEND }));
    await chat.findByText(/Не вдалося отримати відповідь/);
    isDown = false;
    await user.click(chat.getByRole('button', { name: SEND }));

    await vi.waitFor(() => {
      expect(field).toHaveValue('');
    });
    expect(sent).toBe(1);
  });

  it('stays when the same question was answered before and now failed', async () => {
    server.use(api.mutation('AskQuestion', () => HttpResponse.error()));
    const { user, chat } = await openChat();
    await chat.findByText('час життя');

    await user.type(chat.getByRole('textbox', { name: FIELD }), QUESTION.content);
    await user.click(chat.getByRole('button', { name: SEND }));

    expect(await chat.findByRole('alert')).toBeVisible();
    expect(chat.getByRole('textbox', { name: FIELD })).toHaveValue(QUESTION.content);
  });

  it('keeps the text while the chat is closed, and sends it once', async () => {
    let sent = 0;
    server.use(
      api.mutation('AskQuestion', async () => {
        sent += 1;
        await delay('infinite');
        return HttpResponse.error();
      }),
    );
    const { user, chat } = await openChat([]);

    await user.type(chat.getByRole('textbox', { name: FIELD }), 'Довге запитання');
    await user.click(chat.getByRole('button', { name: SEND }));
    await user.click(chat.getByRole('button', { name: SEND }));
    expect(chat.getByText('Чекаю на відповідь…')).toBeVisible();
    expect(chat.queryByText(/Запитань ще немає/)).not.toBeInTheDocument();
    await user.click(chat.getByRole('button', { name: 'Закрити чат' }));
    await user.click(screen.getByRole('button', { name: OPEN }));

    const again = within(await screen.findByRole('dialog', { name: 'Запитати' }));
    expect(again.getByRole('textbox', { name: FIELD })).toHaveValue('Довге запитання');
    expect(again.getByRole('button', { name: SEND })).toHaveAttribute('aria-disabled', 'true');
    expect(sent).toBe(1);
  });
});

describe('the monthly limit', () => {
  const PAUSED = 'Чат призупинено: досягнуто місячний ліміт. Повторення вправ працює.';

  it('is said when the chat is opened, and stops sending and new exercises', async () => {
    let sent = 0;
    server.use(
      api.mutation('AskQuestion', () => {
        sent += 1;
      }),
    );
    const { user, chat } = await openChat([QUESTION, ANSWER], { limitReached: true });

    expect(await chat.findByText(PAUSED)).toBeVisible();
    await user.type(chat.getByRole('textbox', { name: FIELD }), 'Ще одне');
    const send = chat.getByRole('button', { name: SEND });
    await user.click(send);

    expect(send).toHaveAttribute('aria-disabled', 'true');
    expect(send).toHaveAccessibleDescription(PAUSED);
    expect(chat.getByRole('button', { name: TO_EXERCISE })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(sent).toBe(0);
  });

  it('is said after an action that it refused', async () => {
    const { user, chat } = await openChat();
    const button = await chat.findByRole('button', { name: TO_EXERCISE });
    setMockChat({ 'rust-1': [QUESTION, ANSWER] }, { limitReached: true });

    await user.click(button);

    expect(await chat.findByText(PAUSED)).toBeVisible();
    expect(chat.getByRole('button', { name: TO_EXERCISE })).toHaveAccessibleDescription(
      new RegExp('Чат призупинено'),
    );
  });

  it('is said after the question that reached it, which is not lost', async () => {
    const { user, chat } = await openChat([]);
    const field = chat.getByRole('textbox', { name: FIELD });

    await user.type(field, 'Запитання про ліміт');
    await user.click(chat.getByRole('button', { name: SEND }));

    expect(await chat.findByText(PAUSED)).toBeVisible();
    expect(field).toHaveValue('Запитання про ліміт');
    // The pause says why. A second message about the failure would only confuse.
    expect(chat.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('does not stop the chat when the spend cannot be read', async () => {
    server.use(api.query('Usage', () => HttpResponse.error()));
    const { user, chat } = await openChat([]);

    await user.type(chat.getByRole('textbox', { name: FIELD }), 'Питання');
    await user.click(chat.getByRole('button', { name: SEND }));

    expect(await chat.findByText('Відповідь на запитання «Питання».')).toBeVisible();
  });
});

describe('a wide screen', () => {
  function wide() {
    vi.stubGlobal('matchMedia', (media: string) =>
      Object.assign(new EventTarget(), { media, matches: media === '(width >= 1024px)' }),
    );
  }

  it('shows the chat as a column next to the page, which can be closed', async () => {
    wide();
    const { user } = open();
    const button = await screen.findByRole('button', { name: OPEN });

    await user.click(button);

    const column = within(screen.getByRole('complementary', { name: 'Запитати' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(column.getByRole('textbox', { name: FIELD })).toHaveFocus();
    expect(button).toHaveAttribute('aria-expanded', 'true');
    await user.click(column.getByRole('button', { name: 'Закрити чат' }));

    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it('sends a question with Enter, and Shift+Enter makes a new line', async () => {
    wide();
    const { user } = open([]);
    await user.click(await screen.findByRole('button', { name: OPEN }));
    const field = screen.getByRole('textbox', { name: FIELD });

    await user.type(field, 'Перший{Shift>}{Enter}{/Shift}другий');
    expect(field).toHaveValue('Перший\nдругий');
    await user.keyboard('{Enter}');

    expect(await screen.findByText(/Відповідь на запитання/)).toBeVisible();
  });
});

describe('a subtopic without a summary', () => {
  it('has no chat', async () => {
    setMockTopics([mockTopic('rust', 'Rust')]);
    openTopicsAt('/topics/rust/subtopics/rust-1');

    await screen.findByRole('button', { name: 'Згенерувати зараз' });

    expect(screen.queryByRole('button', { name: OPEN })).not.toBeInTheDocument();
  });
});
