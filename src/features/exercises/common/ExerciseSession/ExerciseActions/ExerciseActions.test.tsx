import { screen, waitFor, within } from '@testing-library/react';
import { HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { api } from '@/mocks/api';
import { mockAttempts, mockExercise } from '@/mocks/exercises/exerciseHandlers';
import { server } from '@/mocks/server';
import {
  card,
  firstQuiz,
  openQuiz,
  option,
  secondQuiz,
  setExercises,
} from '@/features/exercises/common/testExercises';

type User = Awaited<ReturnType<typeof openQuiz>>['user'];

const NEXT = { name: 'Далі' };
const button = (name: string) => screen.getByRole('button', { name });
const saveButton = () => button('Зберегти вправу');
const menuButton = () => button('Меню вправи');
const field = (label: string) => screen.getByRole('textbox', { name: label });
const heading = (name: string) => screen.queryByRole('heading', { name });

async function waitForSaved() {
  await waitFor(() => {
    expect(screen.getByRole('button', NEXT)).toHaveAttribute('aria-disabled', 'false');
  });
}

async function choose(user: User, action: string) {
  await user.click(menuButton());
  await user.click(button(action));
}

async function replaceText(user: User, label: string, text: string) {
  await user.clear(field(label));
  await user.type(field(label), text);
}

const submitForm = (user: User) => user.click(button('Зберегти'));

/** A request that waits until `release` is called, then goes to the mock handler. */
function hold(mutation: string) {
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    api.mutation(mutation, async () => {
      await held;
      return undefined;
    }),
  );
  return () => {
    release();
  };
}

describe('saving an exercise', () => {
  it('shows the new state of the button, both ways', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    expect(saveButton()).toHaveAttribute('aria-pressed', 'false');

    await user.click(saveButton());
    await waitFor(() => {
      expect(saveButton()).toHaveAttribute('aria-pressed', 'true');
    });
    await user.click(saveButton());

    await waitFor(() => {
      expect(saveButton()).toHaveAttribute('aria-pressed', 'false');
    });
    expect(mockExercise('first')?.isSaved).toBe(false);
  });

  it('stays off while it reads the exercise again after a failure', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    let isRead = false;
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      api.mutation('ToggleExerciseSaved', () => HttpResponse.error(), { once: true }),
      api.query('QuizExercises', async () => {
        isRead = true;
        await held;
        return undefined;
      }),
    );

    await user.click(saveButton());
    await waitFor(() => {
      expect(isRead).toBe(true);
    });

    expect(saveButton()).toHaveAttribute('aria-disabled', 'true');
    release();
    await screen.findByRole('alert');
    expect(saveButton()).toHaveAttribute('aria-disabled', 'false');
  });

  it('keeps the menu off while it runs', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    const release = hold('ToggleExerciseSaved');

    await user.click(saveButton());
    await user.click(menuButton());

    // Its response would bring the old saved state back.
    expect(menuButton()).toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    release();
    await waitFor(() => {
      expect(menuButton()).toHaveAttribute('aria-disabled', 'false');
    });
  });

  it('leaves out an exercise that was deleted elsewhere', async () => {
    setExercises(firstQuiz, secondQuiz);
    const { user } = await openQuiz();
    setExercises(secondQuiz);

    await user.click(saveButton());

    expect(await screen.findByRole('heading', { name: secondQuiz.question })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Вправу видалено.');
  });

  it('does not show a late failure on the next exercise', async () => {
    setExercises(firstQuiz, secondQuiz);
    const { user } = await openQuiz();
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    let isAnswered = false;
    server.use(
      api.mutation('ToggleExerciseSaved', async () => {
        await held;
        isAnswered = true;
        return HttpResponse.error();
      }),
    );
    await user.click(saveButton());
    await user.click(option('Правильний'));
    await waitForSaved();
    await user.click(screen.getByRole('button', NEXT));

    release();
    await waitFor(() => {
      expect(isAnswered).toBe(true);
    });
    // The exercise is read again before the failure is told.
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says when it failed and keeps the old state', async () => {
    setExercises({ ...firstQuiz, failsOnce: true });
    const { user } = await openQuiz();

    await user.click(saveButton());

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося зберегти вправу');
    expect(saveButton()).toHaveAttribute('aria-pressed', 'false');
  });

  it('shows the state of the server when only the response was lost', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    server.use(
      api.mutation(
        'ToggleExerciseSaved',
        () => {
          setExercises({ ...firstQuiz, isSaved: true });
          return HttpResponse.error();
        },
        { once: true },
      ),
    );

    await user.click(saveButton());

    await waitFor(() => {
      expect(saveButton()).toHaveAttribute('aria-pressed', 'true');
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('editing an exercise', () => {
  it('sends the version and the whole option list', async () => {
    setExercises(firstQuiz);
    const sent: unknown[] = [];
    server.use(
      api.mutation('UpdateExercise', ({ variables }) => {
        sent.push(variables);
        return undefined;
      }),
    );
    const { user } = await openQuiz();

    await choose(user, 'Редагувати');
    await replaceText(user, 'Питання', 'Нове запитання?');
    await user.click(button('Прибрати варіант 3'));
    await user.click(button('Додати варіант'));
    await user.type(field('Варіант 3'), 'Свіжий');
    await submitForm(user);

    expect(await screen.findByRole('heading', { name: 'Нове запитання?' })).toBeVisible();
    expect(sent).toEqual([
      {
        id: 'first',
        version: 1,
        input: {
          question: 'Нове запитання?',
          answer: firstQuiz.answer,
          hint: firstQuiz.hint,
          explanation: firstQuiz.explanation,
          options: [
            { id: 'first-1', text: 'Хибний А', isCorrect: false },
            { id: 'first-2', text: 'Правильний', isCorrect: true },
            { text: 'Свіжий', isCorrect: false },
          ],
        },
      },
    ]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('refuses one option, no correct option and empty fields', async () => {
    setExercises(secondQuiz);
    const { user } = await openQuiz(secondQuiz.question);
    await choose(user, 'Редагувати');

    // The correct one.
    await user.click(button('Прибрати варіант 1'));
    await submitForm(user);
    expect(screen.getByText('Додайте ще один варіант або приберіть усі')).toBeVisible();

    await user.click(button('Додати варіант'));
    await user.clear(field('Питання'));
    await submitForm(user);

    expect(screen.getByText('Позначте правильну відповідь')).toBeVisible();
    expect(field('Питання')).toHaveAccessibleDescription('Заповніть це поле');
    expect(field('Варіант 2')).toHaveAccessibleDescription('Заповніть це поле');
    expect(mockExercise('second')?.version).toBe(1);
  });

  it('drops the reason about the correct option when one is chosen', async () => {
    setExercises(secondQuiz);
    const { user } = await openQuiz(secondQuiz.question);
    await choose(user, 'Редагувати');
    await user.click(button('Прибрати варіант 1'));
    await user.click(button('Додати варіант'));
    await user.type(field('Варіант 2'), 'Новий');
    await submitForm(user);
    expect(screen.getByText('Позначте правильну відповідь')).toBeVisible();

    await user.click(screen.getByRole('radio', { name: 'Варіант 2 правильний' }));

    expect(screen.queryByText('Позначте правильну відповідь')).not.toBeInTheDocument();
  });

  it('moves the focus to the first refused field', async () => {
    setExercises(secondQuiz);
    const { user } = await openQuiz(secondQuiz.question);
    await choose(user, 'Редагувати');
    await user.clear(field('Підказка'));
    await user.clear(field('Пояснення'));

    await submitForm(user);

    expect(field('Підказка')).toHaveFocus();
  });

  it('keeps the focus in the form when an option is removed or added', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    await choose(user, 'Редагувати');

    await user.click(button('Прибрати варіант 3'));
    expect(button('Додати варіант')).toHaveFocus();
    await user.click(button('Додати варіант'));

    expect(field('Варіант 3')).toHaveFocus();
  });

  it('has no keys of the screen while it is open, also with the focus on the page', async () => {
    setExercises(secondQuiz);
    const { user } = await openQuiz(secondQuiz.question);
    await choose(user, 'Редагувати');
    (document.activeElement as HTMLElement).blur();

    await user.keyboard('1{Enter}{Escape}');

    expect(screen.getByRole('dialog')).toBeVisible();
    expect(mockAttempts()).toEqual([]);
  });

  it('drops the notice of an old version after a successful edit', async () => {
    setExercises({ ...firstQuiz, changesElsewhere: true });
    const { user } = await openQuiz();
    await choose(user, 'Редагувати');
    await submitForm(user);
    await screen.findByRole('alert');

    await choose(user, 'Редагувати');
    await replaceText(user, 'Пояснення', 'Краще пояснення.');
    await submitForm(user);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(mockExercise('first')?.explanation).toBe('Краще пояснення.');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([
    ['a refusal, the options removed', true, false, true],
    ['no network, the options removed', true, true, false],
    ['a refusal, no options before', false, false, false],
  ])(
    'speaks about an open mistake only when it can be the reason: %s',
    async (_, hasOptions, isOffline, isHinted) => {
      const exercise = hasOptions ? secondQuiz : card;
      setExercises(exercise);
      server.use(
        api.mutation('UpdateExercise', () =>
          isOffline ? HttpResponse.error() : HttpResponse.json({ errors: [{ message: 'No' }] }),
        ),
      );
      const { user } = await openQuiz(exercise.question);
      await choose(user, 'Редагувати');
      if (hasOptions) {
        await user.click(button('Прибрати варіант 2'));
        await user.click(button('Прибрати варіант 1'));
      }

      await submitForm(user);

      const alert = await within(screen.getByRole('dialog')).findByRole('alert');
      expect(alert).toHaveTextContent('Не вдалося зберегти зміни');
      expect(alert.textContent.includes('відкрита помилка')).toBe(isHinted);
    },
  );

  it('allows no options, which makes a card', async () => {
    setExercises(secondQuiz);
    const { user } = await openQuiz(secondQuiz.question);
    await choose(user, 'Редагувати');

    await user.click(button('Прибрати варіант 2'));
    await user.click(button('Прибрати варіант 1'));
    await submitForm(user);

    expect(await screen.findByRole('button', { name: 'Показати відповідь' })).toBeVisible();
    expect(mockExercise('second')?.options).toEqual([]);
  });

  it('keeps my answer when the options did not change', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    await user.click(option('Правильний'));
    await waitForSaved();

    await choose(user, 'Редагувати');
    await replaceText(user, 'Пояснення', 'Краще пояснення.');
    await submitForm(user);

    expect(await screen.findByText('Краще пояснення.')).toBeVisible();
    expect(option('Правильний')).toHaveTextContent('Правильно');
    // One attempt only, and the edit was made for the version after it.
    expect(mockAttempts()).toHaveLength(1);
    expect(mockExercise('first')?.version).toBe(3);
  });

  it('sends an answer that was not saved with the new version', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    server.use(api.mutation('SubmitAttempt', () => HttpResponse.error(), { once: true }));
    await user.click(option('Правильний'));
    await screen.findByRole('alert');

    await choose(user, 'Редагувати');
    await replaceText(user, 'Пояснення', 'Краще пояснення.');
    await submitForm(user);
    await screen.findByText('Краще пояснення.');
    await user.click(button('Спробувати ще раз'));
    await waitForSaved();

    expect(mockAttempts().map((attempt) => attempt.version)).toEqual([2]);
  });

  it('shows the exercise again when the options changed', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    await user.click(option('Правильний'));
    await waitForSaved();

    await choose(user, 'Редагувати');
    await replaceText(user, 'Варіант 1', 'Інший');
    await submitForm(user);

    expect(await screen.findByRole('button', { name: /^Інший/ })).toBeVisible();
    expect(heading(firstQuiz.question)).toHaveFocus();
    expect(option('Правильний')).not.toHaveTextContent('Правильно');
    expect(screen.queryByRole('button', NEXT)).not.toBeInTheDocument();
  });

  it('tells about an old version and shows the current exercise', async () => {
    setExercises({ ...firstQuiz, changesElsewhere: true });
    const { user } = await openQuiz();

    await choose(user, 'Редагувати');
    await replaceText(user, 'Пояснення', 'Краще пояснення.');
    await submitForm(user);

    const changed = `${firstQuiz.question} (оновлене запитання)`;
    expect(await screen.findByRole('heading', { name: changed })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Вправа змінилася, зміни не збережено');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the form with the text when saving failed', async () => {
    setExercises({ ...firstQuiz, failsOnce: true });
    const { user } = await openQuiz();

    await choose(user, 'Редагувати');
    await replaceText(user, 'Питання', 'Нове запитання?');
    await submitForm(user);

    const dialog = within(screen.getByRole('dialog'));
    expect(await dialog.findByRole('alert')).toHaveTextContent('Не вдалося зберегти зміни');
    expect(field('Питання')).toHaveValue('Нове запитання?');
    await submitForm(user);
    expect(await screen.findByRole('heading', { name: 'Нове запитання?' })).toBeVisible();
  });

  it('takes a lost response as saved when the server has the change', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    server.use(
      api.mutation(
        'UpdateExercise',
        () => {
          setExercises({ ...firstQuiz, version: 2, question: 'Нове запитання?' });
          return HttpResponse.error();
        },
        { once: true },
      ),
    );

    await choose(user, 'Редагувати');
    await replaceText(user, 'Питання', 'Нове запитання?');
    await submitForm(user);

    expect(await screen.findByRole('heading', { name: 'Нове запитання?' })).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('does not count one showing twice after a lost answer and an unchanged edit', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    // Saved on the server, and neither the response nor the read after it arrives.
    server.use(
      api.mutation(
        'SubmitAttempt',
        () => {
          setExercises({ ...firstQuiz, version: 2, isAnswered: true });
          return HttpResponse.error();
        },
        { once: true },
      ),
      api.query('QuizExercises', () => HttpResponse.error(), { once: true }),
    );
    await user.click(option('Правильний'));
    await screen.findByRole('alert');

    await choose(user, 'Редагувати');
    await submitForm(user);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: 'Спробувати ще раз' })).not.toBeInTheDocument();
    expect(mockAttempts()).toEqual([]);
  });

  it('is left without a change by the cancel button', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();

    await choose(user, 'Редагувати');
    await replaceText(user, 'Питання', 'Нове запитання?');
    await user.click(button('Скасувати'));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(heading(firstQuiz.question)).toBeVisible();
    expect(mockExercise('first')?.version).toBe(1);
  });
});

describe('deleting an exercise', () => {
  it('asks to confirm, then opens the next exercise', async () => {
    setExercises(firstQuiz, secondQuiz);
    const { user } = await openQuiz();

    await choose(user, 'Видалити');
    expect(screen.getByRole('dialog', { name: 'Видалити вправу?' })).toBeVisible();
    expect(mockExercise('first')).toBeDefined();
    await user.click(button('Видалити'));

    expect(await screen.findByRole('heading', { name: secondQuiz.question })).toHaveFocus();
    expect(screen.getByText('1 з 1')).toBeVisible();
    expect(mockExercise('first')).toBeUndefined();
  });

  it('deletes nothing on cancel', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();

    await choose(user, 'Видалити');
    await user.click(button('Скасувати'));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockExercise('first')).toBeDefined();
  });

  it('ends the session after the last exercise', async () => {
    setExercises(card);
    const { user } = await openQuiz(card.question);

    await choose(user, 'Видалити');
    await user.click(button('Видалити'));

    expect(await screen.findByRole('heading', { name: 'Вправи закінчилися' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Готово' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Меню вправи' })).not.toBeInTheDocument();
  });

  it('keeps the exercise and says when it failed', async () => {
    setExercises({ ...firstQuiz, failsOnce: true });
    const { user } = await openQuiz();

    await choose(user, 'Видалити');
    await user.click(button('Видалити'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося видалити вправу');
    expect(heading(firstQuiz.question)).toBeVisible();
  });

  it('tells about an old version and shows the current exercise', async () => {
    setExercises({ ...firstQuiz, changesElsewhere: true });
    const { user } = await openQuiz();

    await choose(user, 'Видалити');
    await user.click(button('Видалити'));

    const changed = `${firstQuiz.question} (оновлене запитання)`;
    expect(await screen.findByRole('heading', { name: changed })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Вправа змінилася, її не видалено');
  });
});

describe('regenerating an exercise', () => {
  it('turns off the button and the answers while it runs', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    const release = hold('RegenerateExercise');

    await choose(user, 'Перегенерувати');

    expect(screen.getByText('Перегенеровую вправу…')).toBeVisible();
    expect(menuButton()).toHaveAttribute('aria-disabled', 'true');
    expect(option('Правильний')).toHaveAttribute('aria-disabled', 'true');
    await user.click(option('Правильний'));
    await user.keyboard('2');
    expect(mockAttempts()).toEqual([]);

    release();

    const next = `${firstQuiz.question} (нове)`;
    const changed = await screen.findByRole('heading', { name: next });
    // Not the removed menu button: the new exercise takes the focus, in an effect.
    await waitFor(() => {
      expect(changed).toHaveFocus();
    });
    expect(menuButton()).toHaveAttribute('aria-disabled', 'false');
    expect(option('Правильний')).toHaveAttribute('aria-disabled', 'false');
  });

  it('turns off the ratings of a card and «Далі» of a quiz', async () => {
    setExercises(card);
    const { user } = await openQuiz(card.question);
    await user.click(button('Показати відповідь'));
    const release = hold('RegenerateExercise');

    await choose(user, 'Перегенерувати');

    expect(button('Знаю')).toHaveAttribute('aria-disabled', 'true');
    await user.click(button('Знаю'));
    expect(mockAttempts()).toEqual([]);
    release();
    await screen.findByRole('heading', { name: `${card.question} (нове)` });
  });

  it('keeps the old exercise when it failed', async () => {
    setExercises({ ...firstQuiz, failsOnce: true });
    const { user } = await openQuiz();

    await choose(user, 'Перегенерувати');

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося перегенерувати');
    expect(heading(firstQuiz.question)).toBeVisible();
    expect(option('Правильний')).toHaveAttribute('aria-disabled', 'false');
    expect(menuButton()).toHaveAttribute('aria-disabled', 'false');
  });

  it('shows the new exercise with no notice when only the response was lost', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    server.use(
      api.mutation('RegenerateExercise', () => {
        setExercises({ ...firstQuiz, version: 2, question: 'Нове запитання?' });
        return HttpResponse.error();
      }),
    );

    await choose(user, 'Перегенерувати');

    expect(await screen.findByRole('heading', { name: 'Нове запитання?' })).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('tells about an answer saved elsewhere when the response was lost', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    server.use(
      api.mutation('RegenerateExercise', () => {
        setExercises({ ...firstQuiz, version: 2, isAnswered: true });
        return HttpResponse.error();
      }),
    );

    await choose(user, 'Перегенерувати');

    expect(await screen.findByRole('alert')).toHaveTextContent('Вправа змінилася');
  });

  it('tells about an old version and shows the current exercise', async () => {
    setExercises({ ...firstQuiz, changesElsewhere: true });
    const { user } = await openQuiz();

    await choose(user, 'Перегенерувати');

    const changed = `${firstQuiz.question} (оновлене запитання)`;
    expect(await screen.findByRole('heading', { name: changed })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Вправа змінилася');
  });

  it('is not offered while an answer is being saved', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    const release = hold('SubmitAttempt');

    await user.click(option('Правильний'));

    expect(menuButton()).toHaveAttribute('aria-disabled', 'true');
    release();
    await waitForSaved();
    expect(menuButton()).toHaveAttribute('aria-disabled', 'false');
  });
});

describe('an exercise that was deleted elsewhere', () => {
  it.each([
    ['edit', 'Вправу видалено, зміни не збережено'],
    ['regeneration', 'Вправу видалено.'],
  ])('is told and left out after a refused %s', async (action, message) => {
    setExercises(firstQuiz, secondQuiz);
    const { user } = await openQuiz();
    setExercises(secondQuiz);

    if (action === 'edit') {
      await choose(user, 'Редагувати');
      await submitForm(user);
    } else {
      await choose(user, 'Перегенерувати');
    }

    expect(await screen.findByRole('heading', { name: secondQuiz.question })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(screen.getByText('1 з 1')).toBeVisible();
  });

  it('counts as deleted by me when only the response of the delete was lost', async () => {
    setExercises(firstQuiz, secondQuiz);
    const { user } = await openQuiz();
    server.use(
      api.mutation('DeleteExercise', () => {
        setExercises(secondQuiz);
        return HttpResponse.error();
      }),
    );

    await choose(user, 'Видалити');
    await user.click(button('Видалити'));

    expect(await screen.findByRole('heading', { name: secondQuiz.question })).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
