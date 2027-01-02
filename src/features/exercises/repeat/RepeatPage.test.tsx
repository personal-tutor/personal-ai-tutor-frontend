import { screen, waitFor, within } from '@testing-library/react';
import { HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { describe, expect, it } from 'vitest';
import { api } from '@/mocks/api';
import { setMockExercises } from '@/mocks/exercises/exerciseHandlers';
import { server } from '@/mocks/server';
import { paths } from '@/shared/routing/paths';
import {
  card,
  firstQuiz,
  openExercisesAt,
  option,
  secondQuiz,
  setExercises,
} from '../common/testExercises';

describe('RepeatPage', () => {
  it('shows the exercises to repeat, also the answered ones', async () => {
    setExercises({ ...secondQuiz, isAnswered: true });

    openExercisesAt(paths.repeat);

    expect(await screen.findByRole('heading', { name: secondQuiz.question })).toBeVisible();
    expect(screen.getByText('1 з 1')).toBeVisible();
  });

  it('says when there is nothing to repeat', async () => {
    setExercises();

    openExercisesAt(paths.repeat);

    expect(await screen.findByText('На сьогодні все')).toBeVisible();
  });

  it('says that loading failed and loads again on retry', async () => {
    setExercises(secondQuiz);
    server.use(api.query('RepeatExercises', () => HttpResponse.error(), { once: true }));
    const { user } = openExercisesAt(paths.repeat);

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити вправи');
    await user.click(screen.getByRole('button', { name: 'Спробувати ще раз' }));

    expect(await screen.findByRole('heading', { name: secondQuiz.question })).toBeVisible();
  });

  it('closes to the start screen', async () => {
    setExercises(secondQuiz);
    const { user } = openExercisesAt(paths.repeat);
    await screen.findByRole('heading', { name: secondQuiz.question });

    await user.click(screen.getByRole('link', { name: 'Закрити' }));

    expect(screen.getByText('Екран «Сьогодні»')).toBeVisible();
  });
});

async function openRepeat(question: string) {
  const opened = openExercisesAt(paths.repeat);
  await screen.findByRole('heading', { name: question });
  return opened;
}

type User = Awaited<ReturnType<typeof openRepeat>>['user'];

async function answerQuiz(user: User, ...choices: string[]) {
  for (const text of choices) {
    await user.click(option(text));
  }
  await user.click(screen.getByRole('button', { name: 'Далі' }));
}

async function rateCard(user: User, rating: string) {
  await user.click(screen.getByRole('button', { name: 'Показати відповідь' }));
  await user.click(screen.getByRole('button', { name: rating }));
}

const inState = (id: string, exercise: typeof card) => ({
  subtopic: { id, title: id, topicName: 'LangGraph' },
  exercises: [exercise],
});

const group = (name: string) => within(screen.getByRole('region', { name }));

describe('the result of a repetition', () => {
  it('tells by subtopic what was answered well and badly', async () => {
    setMockExercises([
      inState('State', firstQuiz),
      inState('Edges', secondQuiz),
      inState('Checkpointer', card),
    ]);
    const { user } = await openRepeat(firstQuiz.question);

    await answerQuiz(user, 'Правильний');
    // The second choice is right, but the first one counts.
    await answerQuiz(user, 'Ні', 'Так');
    await rateCard(user, 'Не знаю');

    expect(await screen.findByRole('heading', { name: 'Повторено 3 вправи' })).toHaveFocus();
    expect(
      group('Добре')
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['State']);
    expect(
      group('Варто ще раз')
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Edges: 1 помилка', 'Checkpointer: 1 помилка']);
  });

  it.each(['Важко', 'Знаю'])('counts a card rated «%s» as answered well', async (rating) => {
    setExercises(card);
    const { user } = await openRepeat(card.question);

    await rateCard(user, rating);

    expect(await screen.findByRole('heading', { name: 'Повторено 1 вправу' })).toBeVisible();
    expect(group('Добре').getByRole('listitem')).toHaveTextContent('State і nodes');
    expect(screen.queryByRole('region', { name: 'Варто ще раз' })).not.toBeInTheDocument();
  });

  it('counts the mistakes of one subtopic together', async () => {
    setExercises(firstQuiz, secondQuiz);
    const { user } = await openRepeat(firstQuiz.question);

    await answerQuiz(user, 'Хибний А', 'Правильний');
    await answerQuiz(user, 'Ні', 'Так');

    expect(group('Варто ще раз').getByRole('listitem')).toHaveTextContent(
      'State і nodes: 2 помилки',
    );
    expect(screen.queryByRole('region', { name: 'Добре' })).not.toBeInTheDocument();
  });

  it('still checks what is due after every exercise was deleted unanswered', async () => {
    setExercises(card);
    const { user } = await openRepeat(card.question);

    await user.click(screen.getByRole('button', { name: 'Меню вправи' }));
    const remove = () =>
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Видалити' });
    await user.click(remove());
    await user.click(remove());

    expect(await screen.findByRole('heading', { name: 'Вправи закінчилися' })).toBeVisible();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(await screen.findByText('На сьогодні все')).toBeVisible();
  });

  it('takes from the server whether an answer was right', async () => {
    setExercises(card);
    const { user } = await openRepeat(card.question);
    server.use(
      api.mutation('SubmitAttempt', () =>
        HttpResponse.json({
          data: { submitAttempt: { __typename: 'AttemptResult', isCorrect: false, version: 2 } },
        }),
      ),
    );

    await rateCard(user, 'Знаю');

    expect(await screen.findByRole('region', { name: 'Варто ще раз' })).toBeVisible();
  });

  it('counts the first choice of a quiz whose response was lost', async () => {
    setExercises(firstQuiz);
    const { user } = await openRepeat(firstQuiz.question);
    server.use(
      api.mutation(
        'SubmitAttempt',
        () => {
          // The server saved the answer, and its response does not arrive.
          setExercises({ ...firstQuiz, version: 2, isAnswered: true });
          return HttpResponse.error();
        },
        { once: true },
      ),
    );
    await user.click(option('Хибний А'));
    await user.click(option('Правильний'));
    const next = screen.getByRole('button', { name: 'Далі' });
    await waitFor(() => {
      expect(next).toHaveAttribute('aria-disabled', 'false');
    });

    await user.click(next);

    expect(await screen.findByRole('region', { name: 'Варто ще раз' })).toBeVisible();
  });

  it('tells a wrong answer whose response was lost', async () => {
    setExercises(card);
    const { user } = await openRepeat(card.question);
    server.use(
      api.mutation(
        'SubmitAttempt',
        () => {
          // The server saved the answer, and its response does not arrive.
          setExercises({ ...card, version: 2, isAnswered: true });
          return HttpResponse.error();
        },
        { once: true },
      ),
    );

    await rateCard(user, 'Не знаю');

    expect(await screen.findByRole('region', { name: 'Варто ще раз' })).toBeVisible();
  });

  it('counts an exercise answered twice once, and its mistake stays', async () => {
    setExercises(firstQuiz);
    const { user } = await openRepeat(firstQuiz.question);
    await user.click(option('Хибний А'));
    await user.click(option('Правильний'));
    const menu = screen.getByRole('button', { name: 'Меню вправи' });
    await waitFor(() => {
      expect(menu).toHaveAttribute('aria-disabled', 'false');
    });
    await user.click(menu);
    await user.click(screen.getByRole('button', { name: 'Перегенерувати' }));
    await screen.findByRole('heading', { name: `${firstQuiz.question} (нове)` });

    await answerQuiz(user, 'Правильний');

    expect(await screen.findByRole('heading', { name: 'Повторено 1 вправу' })).toBeVisible();
    expect(group('Варто ще раз').getByRole('listitem')).toHaveTextContent('1 помилка');
    expect(screen.queryByRole('region', { name: 'Добре' })).not.toBeInTheDocument();
  });

  it('says that nothing more is due', async () => {
    setExercises(card);
    const { user } = await openRepeat(card.question);

    await rateCard(user, 'Знаю');

    expect(await screen.findByText('На сьогодні все')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Ще 10' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Готово' }));
    expect(screen.getByText('Екран «Сьогодні»')).toBeVisible();
  });

  it('starts the next exercises with «Ще 10» while something is due', async () => {
    setExercises(card, secondQuiz);
    const { user } = await openRepeat(card.question);
    await rateCard(user, 'Не знаю');
    await answerQuiz(user, 'Так');

    await user.click(await screen.findByRole('button', { name: 'Ще 10' }));

    expect(await screen.findByRole('heading', { name: card.question })).toBeVisible();
    expect(screen.getByText('1 з 1')).toBeVisible();

    // The result is of this run only.
    await rateCard(user, 'Знаю');
    expect(await screen.findByRole('heading', { name: 'Повторено 1 вправу' })).toBeVisible();
    expect(await screen.findByText('На сьогодні все')).toBeVisible();
  });

  it('starts the next exercises with Enter', async () => {
    setExercises(card);
    const { user } = await openRepeat(card.question);
    await rateCard(user, 'Не знаю');
    await screen.findByRole('button', { name: 'Ще 10' });
    screen.getByRole('heading', { name: 'Повторено 1 вправу' }).focus();

    await user.keyboard('{Enter}');

    expect(await screen.findByRole('heading', { name: card.question })).toBeVisible();
  });

  it('keeps the result on Enter while it does not yet know what is due', async () => {
    setExercises(card);
    const { user } = await openRepeat(card.question);
    server.use(api.query('DueExercises', () => delay('infinite')));
    await rateCard(user, 'Знаю');
    await screen.findByRole('heading', { name: 'Повторено 1 вправу' });

    await user.keyboard('{Enter}');

    expect(screen.getByRole('heading', { name: 'Повторено 1 вправу' })).toBeVisible();
  });

  it('shows a placeholder while it checks what is still due', async () => {
    setExercises(card);
    const { user } = await openRepeat(card.question);
    server.use(api.query('DueExercises', () => delay('infinite')));

    await rateCard(user, 'Знаю');

    expect(await screen.findByText('Перевіряю, чи є ще вправи…')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Повторено 1 вправу' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Готово' })).toBeVisible();
    expect(screen.queryByText('На сьогодні все')).not.toBeInTheDocument();
  });

  it('says that the check failed and checks again on retry', async () => {
    setExercises(card);
    const { user } = await openRepeat(card.question);
    server.use(api.query('DueExercises', () => HttpResponse.error(), { once: true }));
    await rateCard(user, 'Не знаю');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося перевірити, чи є ще вправи',
    );
    expect(screen.getByRole('heading', { name: 'Повторено 1 вправу' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Спробувати ще раз' }));

    expect(await screen.findByRole('button', { name: 'Ще 10' })).toHaveFocus();
  });
});
