import { act, fireEvent, screen, within } from '@testing-library/react';
import { HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { api } from '@/mocks/api';
import { server } from '@/mocks/server';
import { mockTopic, type MockTopic } from '@/mocks/topics/mockTopic';
import { setMockTopics } from '@/mocks/topics/topicHandlers';
import { openTopicsAt } from '@/features/topics/common/testTopics';

const APPROVE = 'Затвердити план';

const draft: MockTopic = {
  ...mockTopic('rust', 'Rust', [], { status: 'DRAFT' }),
  sources: [
    { id: 'docs', kind: 'OFFICIAL_DOC', url: 'https://doc.rust-lang.org/book/', approved: true },
    { id: 'blog', kind: 'LINK', url: 'https://example.com/post', approved: true },
    { id: 'notes', kind: 'TEXT', url: null, approved: true },
  ],
  sections: [
    {
      id: 's1',
      title: 'Основи',
      subtopics: [
        { id: 'a', title: 'Ownership', state: 'NOT_STARTED' },
        { id: 'b', title: 'Borrowing', state: 'NOT_STARTED' },
      ],
    },
    {
      id: 's2',
      title: 'Далі',
      subtopics: [{ id: 'c', title: 'Traits', state: 'NOT_STARTED' }],
    },
  ],
};

async function openDraft() {
  setMockTopics([draft]);
  const opened = openTopicsAt('/topics/rust');
  await screen.findByRole('button', { name: APPROVE });
  return opened;
}

/** The titles of the subtopics of a section, in order. */
const titles = (section: string) =>
  within(screen.getByRole('list', { name: section }))
    .queryAllByRole('listitem')
    .map((item) => item.textContent);

/** The variables of each `updatePlan` that the page sends. */
function sentPlans() {
  const sent: unknown[] = [];
  server.use(
    api.mutation('UpdatePlan', ({ variables }) => {
      sent.push(variables.input);
    }),
  );
  return sent;
}

const button = (name: string) => screen.getByRole('button', { name });

function row(title: string) {
  const item = screen.getByText(title).closest('li');
  if (!item) {
    throw new Error(`${title} is not in a list`);
  }
  return item;
}

describe('the approval of a plan', () => {
  it('shows the sources, all ticked, and the plan by sections', async () => {
    await openDraft();

    expect(
      screen.getByRole('checkbox', { name: 'doc.rust-lang.org/book, офіційна документація' }),
    ).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'https://example.com/post' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Вставлений текст' })).toBeChecked();
    expect(titles('Основи')).toEqual(['Ownership', 'Borrowing']);
    expect(titles('Далі')).toEqual(['Traits']);
  });

  it('lets the user open a source that has an address, in a new tab', async () => {
    await openDraft();

    const link = screen.getByRole('link', {
      name: 'Відкрити: doc.rust-lang.org/book, офіційна документація',
    });
    expect(link).toHaveAttribute('href', 'https://doc.rust-lang.org/book/');
    expect(link).toHaveAttribute('target', '_blank');
    expect(screen.getAllByRole('link', { name: /^Відкрити:/ })).toHaveLength(2);
  });

  it.each(['not an address', 'javascript:alert(1)'])(
    'shows the address %s of the server as text, without a link',
    async (url) => {
      setMockTopics([
        { ...draft, sources: [{ id: 'bad', kind: 'OFFICIAL_DOC', url, approved: true }] },
      ]);

      openTopicsAt('/topics/rust');

      expect(await screen.findByRole('checkbox', { name: url })).toBeChecked();
      expect(screen.queryByRole('link', { name: /^Відкрити:/ })).not.toBeInTheDocument();
    },
  );

  it('works in a browser without URL.parse', async () => {
    const parse = Object.getOwnPropertyDescriptor(URL, 'parse');
    Reflect.deleteProperty(URL, 'parse');
    onTestFinished(() => {
      if (parse) {
        Object.defineProperty(URL, 'parse', parse);
      }
    });

    await openDraft();

    expect(screen.getAllByRole('link', { name: /^Відкрити:/ })).toHaveLength(2);
  });

  it('says what to do with a plan without sections', async () => {
    setMockTopics([{ ...draft, sections: [] }]);

    openTopicsAt('/topics/rust');

    expect(await screen.findByText(/У плані немає розділів/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Додати підтему' })).not.toBeInTheDocument();
    expect(screen.queryByText('Додайте хоча б одну підтему')).not.toBeInTheDocument();
    expect(button(APPROVE)).toHaveAttribute('aria-disabled', 'true');
  });

  it('approves the plan with all changes', async () => {
    const sent = sentPlans();
    const { user } = await openDraft();

    await user.click(screen.getByRole('checkbox', { name: 'https://example.com/post' }));
    await user.click(button('Прибрати: Ownership'));
    await user.click(button('Додати підтему'));
    const dialog = within(screen.getByRole('dialog', { name: 'Нова підтема' }));
    await user.type(dialog.getByRole('textbox', { name: 'Назва підтеми' }), 'Lifetimes');
    await user.selectOptions(dialog.getByRole('combobox', { name: 'Розділ' }), 'Далі');
    await user.click(dialog.getByRole('button', { name: 'Додати' }));
    await user.click(button('Вище: Lifetimes'));
    await user.click(button(APPROVE));

    // The screen of an approved topic.
    expect(await screen.findByRole('link', { name: 'Вчити: Borrowing' })).toBeVisible();
    expect(screen.getByRole('link', { name: /^Lifetimes/ })).toBeVisible();
    expect(screen.queryByRole('link', { name: /^Ownership/ })).not.toBeInTheDocument();
    expect(sent).toEqual([
      {
        planVersion: 1,
        approvedSourceIds: ['docs', 'notes'],
        sections: [
          { id: 's1', title: 'Основи', subtopics: [{ id: 'b', title: 'Borrowing' }] },
          {
            id: 's2',
            title: 'Далі',
            subtopics: [{ title: 'Lifetimes' }, { id: 'c', title: 'Traits' }],
          },
        ],
      },
    ]);
  });

  it('moves a subtopic with the keyboard, over the border of a section too', async () => {
    const { user } = await openDraft();

    button('Нижче: Borrowing').focus();
    await user.keyboard('{Enter}');

    expect(titles('Основи')).toEqual(['Ownership']);
    expect(titles('Далі')).toEqual(['Borrowing', 'Traits']);
    expect(button('Нижче: Borrowing')).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('Borrowing: розділ Далі, місце 1 з 2');

    await user.keyboard('{Enter}');
    expect(titles('Далі')).toEqual(['Traits', 'Borrowing']);
    // The last one stays in its place, and keeps the focus.
    expect(button('Нижче: Borrowing')).toHaveAttribute('aria-disabled', 'true');
    await user.keyboard('{Enter}');
    expect(titles('Далі')).toEqual(['Traits', 'Borrowing']);
    expect(button('Нижче: Borrowing')).toHaveFocus();
  });

  it('keeps the focus in the list after a removal', async () => {
    const { user } = await openDraft();

    await user.click(button('Прибрати: Borrowing'));
    expect(button('Прибрати: Traits')).toHaveFocus();
    await user.click(button('Прибрати: Traits'));
    expect(button('Прибрати: Ownership')).toHaveFocus();
    await user.click(button('Прибрати: Ownership'));
    expect(button('Додати підтему')).toHaveFocus();
  });

  it('drags a subtopic to the place of another one', async () => {
    await openDraft();
    const dataTransfer = { setData: () => undefined, setDragImage: () => undefined };
    const handle = row('Traits').querySelector('[draggable="true"]');
    if (!handle) {
      throw new Error('No drag handle');
    }

    fireEvent.dragStart(handle, { dataTransfer });
    fireEvent.dragOver(row('Ownership'), { dataTransfer });
    fireEvent.drop(row('Ownership'), { dataTransfer });

    expect(titles('Основи')).toEqual(['Traits', 'Ownership', 'Borrowing']);
    expect(titles('Далі')).toEqual([]);
  });

  it('drags a subtopic into a section without subtopics', async () => {
    await openDraft();
    const dataTransfer = { setData: () => undefined, setDragImage: () => undefined };
    fireEvent.click(button('Прибрати: Traits'));
    const handle = row('Ownership').querySelector('[draggable="true"]');
    const empty = screen.getByRole('list', { name: 'Далі' });
    if (!handle) {
      throw new Error('No drag handle');
    }

    fireEvent.dragStart(handle, { dataTransfer });
    fireEvent.dragOver(empty, { dataTransfer });
    fireEvent.drop(empty, { dataTransfer });

    expect(titles('Далі')).toEqual(['Ownership']);
    expect(titles('Основи')).toEqual(['Borrowing']);
  });

  it('does not add a subtopic with a title that is too long', async () => {
    const { user } = await openDraft();
    await user.click(button('Додати підтему'));
    const dialog = within(screen.getByRole('dialog', { name: 'Нова підтема' }));
    const title = dialog.getByRole('textbox', { name: 'Назва підтеми' });
    await user.click(title);
    await user.paste('a'.repeat(201));

    await user.click(dialog.getByRole('button', { name: 'Додати' }));

    expect(title).toHaveAccessibleDescription('Назва має бути не довшою за 200 символів');
    expect(title).toHaveFocus();
    await user.type(title, '{Backspace}');
    expect(title).toBeValid();
  });

  it('asks for another section when the chosen one is full', async () => {
    const full = Array.from({ length: 30 }, (_, index) => ({
      id: `full-${String(index)}`,
      title: `Підтема ${String(index + 1)}`,
      state: 'NOT_STARTED' as const,
    }));
    setMockTopics([
      {
        ...draft,
        sections: [
          { id: 's1', title: 'Основи', subtopics: [] },
          { id: 's2', title: 'Далі', subtopics: full },
        ],
      },
    ]);
    const { user } = openTopicsAt('/topics/rust');
    await user.click(await screen.findByRole('button', { name: 'Додати підтему' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Нова підтема' }));
    await user.type(dialog.getByRole('textbox', { name: 'Назва підтеми' }), 'Lifetimes');
    const section = dialog.getByRole('combobox', { name: 'Розділ' });

    await user.click(dialog.getByRole('button', { name: 'Додати' }));

    expect(section).toHaveAccessibleDescription('У розділі вже 30 підтем. Виберіть інший.');
    expect(section).toBeInvalid();
    expect(section).toHaveFocus();
    await user.selectOptions(section, 'Основи');
    expect(section).toBeValid();
    await user.click(dialog.getByRole('button', { name: 'Додати' }));
    expect(titles('Основи')).toEqual(['Lifetimes']);
  });

  it('says why for the title and for the section at once', async () => {
    const full = Array.from({ length: 30 }, (_, index) => ({
      id: `full-${String(index)}`,
      title: `Підтема ${String(index + 1)}`,
      state: 'NOT_STARTED' as const,
    }));
    setMockTopics([{ ...draft, sections: [{ id: 's1', title: 'Далі', subtopics: full }] }]);
    const { user } = openTopicsAt('/topics/rust');
    await user.click(await screen.findByRole('button', { name: 'Додати підтему' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Нова підтема' }));

    await user.click(dialog.getByRole('button', { name: 'Додати' }));

    const title = dialog.getByRole('textbox', { name: 'Назва підтеми' });
    expect(title).toHaveAccessibleDescription('Напишіть назву підтеми');
    expect(title).toHaveFocus();
    expect(dialog.getByRole('combobox', { name: 'Розділ' })).toBeInvalid();
  });

  it('leaves out a section without subtopics, and needs one subtopic', async () => {
    const sent = sentPlans();
    const { user } = await openDraft();

    await user.click(button('Прибрати: Traits'));
    expect(screen.getByText('Порожній розділ не збережеться')).toBeVisible();
    await user.click(button('Прибрати: Ownership'));
    await user.click(button('Прибрати: Borrowing'));
    expect(button(APPROVE)).toHaveAttribute('aria-disabled', 'true');
    expect(button(APPROVE)).toHaveAccessibleDescription('Додайте хоча б одну підтему');
    await user.click(button(APPROVE));

    expect(sent).toEqual([]);
  });

  it('does not add a subtopic without a title', async () => {
    const { user } = await openDraft();
    await user.click(button('Додати підтему'));
    const dialog = within(screen.getByRole('dialog', { name: 'Нова підтема' }));

    await user.click(dialog.getByRole('button', { name: 'Додати' }));

    const title = dialog.getByRole('textbox', { name: 'Назва підтеми' });
    expect(title).toHaveAccessibleDescription('Напишіть назву підтеми');
  });

  it('keeps a section at 30 subtopics at most, and says why', async () => {
    const full = Array.from({ length: 30 }, (_, index) => ({
      id: `full-${String(index)}`,
      title: `Підтема ${String(index + 1)}`,
      state: 'NOT_STARTED' as const,
    }));
    setMockTopics([
      {
        ...draft,
        sections: [
          {
            id: 's1',
            title: 'Основи',
            subtopics: [{ id: 'a', title: 'Ownership', state: 'NOT_STARTED' }],
          },
          { id: 's2', title: 'Далі', subtopics: full },
        ],
      },
    ]);
    const { user } = openTopicsAt('/topics/rust');

    await user.click(await screen.findByRole('button', { name: 'Нижче: Ownership' }));

    expect(titles('Основи')).toEqual(['Ownership']);
    expect(titles('Далі')).toHaveLength(30);
    expect(screen.getByRole('status')).toHaveTextContent('У розділі «Далі» вже 30 підтем');
  });

  it('says that the plan has changed elsewhere and the edits are gone', async () => {
    const { user } = await openDraft();
    await user.click(button('Прибрати: Ownership'));
    // A second tab has saved the plan in the meantime.
    setMockTopics([{ ...draft, planVersion: 2 }]);

    await user.click(button(APPROVE));

    expect(await screen.findByText(/План змінився/)).toBeVisible();
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(titles('Основи')).toEqual(['Ownership', 'Borrowing']);
  });

  it('shows a failure of the next try after the plan has changed elsewhere', async () => {
    const { user } = await openDraft();
    setMockTopics([{ ...draft, planVersion: 2 }]);
    await user.click(button(APPROVE));
    await screen.findByText(/План змінився/);
    server.use(api.mutation('UpdatePlan', () => HttpResponse.error(), { once: true }));

    await user.click(button(APPROVE));

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося затвердити план');
    expect(screen.queryByText(/План змінився/)).not.toBeInTheDocument();
  });

  it('sends the saved version again when the network is lost right after the save', async () => {
    const sent = sentPlans();
    const { user } = await openDraft();
    server.use(
      api.query('Topic', () => HttpResponse.error()),
      api.mutation('ApprovePlan', () => HttpResponse.error()),
    );

    await user.click(button(APPROVE));
    await screen.findByText(/Не вдалося затвердити план/);
    await user.click(button(APPROVE));
    await screen.findByText(/Не вдалося затвердити план/);

    expect(sent).toMatchObject([{ planVersion: 1 }, { planVersion: 2 }]);
  });

  it('locks the changes while the plan is being approved', async () => {
    server.use(
      api.mutation('UpdatePlan', async () => {
        await delay('infinite');
        return HttpResponse.error();
      }),
    );
    const { user } = await openDraft();

    await user.click(button(APPROVE));

    expect(screen.getByRole('checkbox', { name: 'Вставлений текст' })).toBeDisabled();
    expect(button('Прибрати: Ownership')).toBeDisabled();
    expect(button('Додати підтему')).toBeDisabled();
  });

  it('stays locked after the approval until the topic is loaded again', async () => {
    const { user } = await openDraft();
    let isApproved = false;
    server.use(
      api.query('Topic', async () => {
        await delay('infinite');
        return HttpResponse.error();
      }),
      api.mutation('ApprovePlan', () => {
        isApproved = true;
        const approvePlan = { __typename: 'Topic', id: 'rust', status: 'APPROVED' };
        return HttpResponse.json({ data: { approvePlan } });
      }),
    );

    await user.click(button(APPROVE));
    await vi.waitFor(() => {
      expect(isApproved).toBe(true);
    });
    // Time for the page to get the answer.
    await act(() => delay(100));

    expect(button(APPROVE)).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('checkbox', { name: 'Вставлений текст' })).toBeDisabled();
  });

  it('says when there are no sources', async () => {
    setMockTopics([{ ...draft, sources: [] }]);

    openTopicsAt('/topics/rust');

    expect(await screen.findByText('Джерел немає')).toBeVisible();
  });

  it.each(['UpdatePlan', 'ApprovePlan'])(
    'keeps the changes when %s fails, and approves on the next try',
    async (operation) => {
      server.use(api.mutation(operation, () => HttpResponse.error(), { once: true }));
      const { user } = await openDraft();
      await user.click(button('Прибрати: Ownership'));

      await user.click(button(APPROVE));

      expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося затвердити план');
      expect(titles('Основи')).toEqual(['Borrowing']);
      await user.click(button(APPROVE));
      expect(await screen.findByRole('link', { name: 'Вчити: Borrowing' })).toBeVisible();
    },
  );
});
