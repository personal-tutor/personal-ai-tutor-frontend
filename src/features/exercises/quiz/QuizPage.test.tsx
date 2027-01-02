import { screen, waitFor } from '@testing-library/react';
import { HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { describe, expect, it } from 'vitest';
import { api } from '@/mocks/api';
import { mockAttempts, setMockExercises } from '@/mocks/exercises/exerciseHandlers';
import { server } from '@/mocks/server';
import { setMockTopics } from '@/mocks/topics/topicHandlers';
import { paths } from '@/shared/routing/paths';
import {
  firstQuiz,
  openExercisesAt,
  openQuiz,
  option,
  secondQuiz,
  setExercises,
} from '../common/testExercises';

const NEXT = { name: 'Далі' };
const heading = (name: string) => screen.queryByRole('heading', { name });

/** «Далі» works only after the answer is saved. */
async function waitForSaved() {
  await waitFor(() => {
    expect(screen.getByRole('button', NEXT)).toHaveAttribute('aria-disabled', 'false');
  });
}

describe('QuizPage', () => {
  it('shows loading and a way out while the request runs', () => {
    server.use(
      api.query('QuizExercises', async () => {
        await delay('infinite');
        return HttpResponse.error();
      }),
    );

    openExercisesAt(paths.quiz('langgraph', 'state'));

    expect(screen.getByRole('status')).toHaveTextContent('Завантажую вправи…');
    expect(screen.getByRole('link', { name: 'Закрити' })).toBeVisible();
  });

  it('says that loading failed and loads again on retry', async () => {
    setExercises(firstQuiz);
    server.use(api.query('QuizExercises', () => HttpResponse.error(), { once: true }));
    const { user } = openExercisesAt(paths.quiz('langgraph', 'state'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося завантажити вправи');
    await user.click(screen.getByRole('button', { name: 'Спробувати ще раз' }));

    expect(await screen.findByRole('heading', { name: firstQuiz.question })).toBeVisible();
  });

  it('says that the subtopic does not exist, with no retry', async () => {
    setMockExercises([]);

    openExercisesAt(paths.quiz('langgraph', 'unknown'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Підтему не знайдено');
    expect(screen.queryByRole('button', { name: 'Спробувати ще раз' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Закрити' })).toBeVisible();
  });

  it('says when the subtopic has no exercises', async () => {
    setExercises();

    openExercisesAt(paths.quiz('langgraph', 'state'));

    expect(await screen.findByText('У цій підтемі ще немає вправ')).toBeVisible();
  });

  it('says so for a known subtopic that has no mocked exercises', async () => {
    openExercisesAt(paths.quiz('graphql', 'graphql-1'));

    expect(await screen.findByText('У цій підтемі ще немає вправ')).toBeVisible();
  });

  it('shows only the exercises with no answer', async () => {
    setExercises({ ...firstQuiz, isAnswered: true }, secondQuiz);

    await openQuiz(secondQuiz.question);

    expect(screen.getByText('1 з 1')).toBeVisible();
    expect(screen.getByText('LangGraph: State і nodes')).toBeVisible();
  });

  it('shows all exercises when each has an answer', async () => {
    setExercises({ ...firstQuiz, isAnswered: true }, { ...secondQuiz, isAnswered: true });

    await openQuiz();

    expect(screen.getByText('1 з 2')).toBeVisible();
  });

  it('marks a first wrong choice, shows the hint and lets the user try again', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();

    await user.click(option('Хибний А'));

    expect(option('Хибний А')).toHaveTextContent('Неправильно');
    expect(screen.getByText(firstQuiz.hint)).toBeVisible();
    expect(screen.queryByText(firstQuiz.explanation)).not.toBeInTheDocument();
    expect(option('Правильний')).not.toHaveTextContent('Правильно');
    expect(option('Правильний')).toHaveAttribute('aria-disabled', 'false');
    expect(screen.queryByRole('button', NEXT)).not.toBeInTheDocument();
    expect(mockAttempts()).toEqual([]);
  });

  it('shows the answer, the explanation and the link after a second wrong choice', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();

    await user.click(option('Хибний А'));
    await user.click(option('Хибний Б'));

    expect(option('Хибний Б')).toHaveTextContent('Неправильно');
    expect(option('Правильний')).toHaveTextContent('Правильно');
    expect(screen.getByText(firstQuiz.explanation)).toBeVisible();
    expect(screen.getByRole('link', { name: 'docs.langchain.com' })).toHaveAttribute(
      'href',
      firstQuiz.docUrl,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Неправильно. Правильна відповідь');
    await waitForSaved();
    expect(mockAttempts()).toEqual([
      {
        exerciseId: 'first',
        version: 1,
        response: { quiz: { selectedOptionIds: ['first-1'], isHintUsed: true } },
      },
    ]);
  });

  it('sends the first choice when the second one is correct', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();

    await user.click(option('Хибний Б'));
    await user.click(option('Правильний'));
    await waitForSaved();

    expect(mockAttempts().map((attempt) => attempt.response)).toEqual([
      { quiz: { selectedOptionIds: ['first-3'], isHintUsed: true } },
    ]);
  });

  it('saves a correct first choice once and waits for the user to go on', async () => {
    setExercises(firstQuiz, secondQuiz);
    const { user } = await openQuiz();

    await user.click(option('Правильний'));
    expect(screen.getByRole('button', NEXT)).toHaveFocus();
    // The answer is given: another choice does nothing.
    await user.click(option('Хибний А'));
    await waitForSaved();

    expect(mockAttempts().map((attempt) => attempt.response)).toEqual([
      { quiz: { selectedOptionIds: ['first-2'], isHintUsed: false } },
    ]);
    expect(heading(firstQuiz.question)).toBeVisible();

    await user.click(screen.getByRole('button', NEXT));

    expect(heading(secondQuiz.question)).toHaveFocus();
    expect(screen.getByText('2 з 2')).toBeVisible();
  });

  it('ends with a link back to the subtopic', async () => {
    setExercises(secondQuiz);
    const { user } = await openQuiz(secondQuiz.question);

    await user.click(option('Так'));
    await waitForSaved();
    await user.click(screen.getByRole('button', NEXT));
    await user.click(screen.getByRole('link', { name: 'Готово' }));

    expect(screen.getByText('Екран підтеми')).toBeVisible();
  });

  it('keeps the finished exercises and not the current one when closed', async () => {
    setExercises(firstQuiz, secondQuiz);
    const { user, router } = await openQuiz();
    await user.click(option('Правильний'));
    await waitForSaved();
    await user.click(screen.getByRole('button', NEXT));

    await user.click(option('Ні'));
    await user.click(screen.getByRole('link', { name: 'Закрити' }));

    expect(screen.getByText('Екран підтеми')).toBeVisible();
    expect(mockAttempts().map((attempt) => attempt.exerciseId)).toEqual(['first']);

    await router.navigate(paths.quiz('langgraph', 'state'));

    expect(await screen.findByRole('heading', { name: secondQuiz.question })).toBeVisible();
    expect(screen.getByText('1 з 1')).toBeVisible();
  });

  it('says that saving failed and saves the same answer on retry', async () => {
    setExercises({ ...firstQuiz, failsOnce: true }, secondQuiz);
    const { user } = await openQuiz();

    await user.click(option('Правильний'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося зберегти відповідь');
    expect(screen.getByRole('button', NEXT)).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('button', NEXT));
    expect(heading(firstQuiz.question)).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Спробувати ще раз' }));
    await waitForSaved();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    // The retry button is gone, and the keyboard goes on from «Далі».
    expect(screen.getByRole('button', NEXT)).toHaveFocus();
    expect(mockAttempts().map((attempt) => attempt.response)).toEqual([
      { quiz: { selectedOptionIds: ['first-2'], isHintUsed: false } },
    ]);
  });

  it('says that saving failed when there is no network', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    server.use(
      api.mutation('SubmitAttempt', () => HttpResponse.error()),
      api.query('QuizExercises', () => HttpResponse.error()),
    );

    await user.click(option('Правильний'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося зберегти відповідь');
    expect(heading(firstQuiz.question)).toBeVisible();
  });

  /** The server saves the next answer, and its response does not arrive. */
  function loseTheNextResponse() {
    server.use(
      api.mutation(
        'SubmitAttempt',
        () => {
          setExercises({ ...firstQuiz, version: 2, isAnswered: true });
          return HttpResponse.error();
        },
        { once: true },
      ),
    );
  }

  it('takes the answer as saved when only its response was lost', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    loseTheNextResponse();

    await user.click(option('Правильний'));
    await waitForSaved();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(option('Правильний')).toHaveTextContent('Правильно');
    // No second attempt for the same showing.
    expect(mockAttempts()).toEqual([]);
  });

  it('finds on retry that a lost response was saved', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    loseTheNextResponse();
    server.use(api.query('QuizExercises', () => HttpResponse.error(), { once: true }));
    await user.click(option('Правильний'));
    await screen.findByRole('alert');

    await user.click(screen.getByRole('button', { name: 'Спробувати ще раз' }));
    await waitForSaved();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(mockAttempts()).toEqual([]);
  });

  it('does not take a lost answer as saved when the exercise was changed too', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    server.use(
      api.mutation(
        'SubmitAttempt',
        () => {
          setExercises({ ...firstQuiz, version: 2, isAnswered: true, question: 'Нове запитання?' });
          return HttpResponse.error();
        },
        { once: true },
      ),
    );

    await user.click(option('Правильний'));

    expect(await screen.findByRole('heading', { name: 'Нове запитання?' })).toBeVisible();
    expect(option('Правильний')).not.toHaveTextContent('Правильно');
  });

  it('goes on when the whole subtopic was deleted elsewhere', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    setMockTopics([]);
    setMockExercises([]);

    await user.click(option('Правильний'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Вправу видалено');
    expect(screen.getByRole('link', { name: 'Готово' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Вправи закінчилися' })).toBeVisible();
  });

  it('leaves the focus on the link when the save ends', async () => {
    setExercises(firstQuiz);
    const { user } = await openQuiz();
    let answer: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      answer = resolve;
    });
    server.use(
      api.mutation('SubmitAttempt', async () => {
        await held;
        return undefined;
      }),
    );
    await user.click(option('Правильний'));
    const link = screen.getByRole('link', { name: 'docs.langchain.com' });
    link.focus();

    answer();
    await waitForSaved();

    expect(link).toHaveFocus();
  });

  it('shows the current exercise when the version is old and saves the new answer', async () => {
    setExercises({ ...firstQuiz, changesElsewhere: true });
    const { user } = await openQuiz();

    await user.click(option('Правильний'));

    const changed = `${firstQuiz.question} (оновлене запитання)`;
    expect(await screen.findByRole('heading', { name: changed })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Вправа змінилася');
    expect(option('Правильний')).not.toHaveTextContent('Правильно');

    await user.click(option('Правильний'));
    await waitForSaved();

    expect(mockAttempts().map((attempt) => attempt.version)).toEqual([2]);
  });

  it('goes on when the exercise was deleted elsewhere', async () => {
    setExercises(firstQuiz, secondQuiz);
    const { user } = await openQuiz();
    setExercises(secondQuiz);

    await user.click(option('Правильний'));

    expect(await screen.findByRole('heading', { name: secondQuiz.question })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Вправу видалено');
    expect(screen.getByText('1 з 1')).toBeVisible();
  });

  it('is answered with the keys 1 to 4, Enter and Esc', async () => {
    setExercises(firstQuiz, secondQuiz);
    const { user } = await openQuiz();

    await user.keyboard('1');
    expect(option('Хибний А')).toHaveTextContent('Неправильно');
    await user.keyboard('2');
    await waitForSaved();
    await user.keyboard('{Enter}');

    expect(heading(secondQuiz.question)).toBeVisible();
    await user.keyboard('{Escape}');

    expect(screen.getByText('Екран підтеми')).toBeVisible();
    expect(mockAttempts()).toHaveLength(1);
  });

  it('goes on with Enter when the focus is not on a button', async () => {
    setExercises(firstQuiz, secondQuiz);
    const { user } = await openQuiz();
    await user.keyboard('2');
    await waitForSaved();
    screen.getByRole('heading', { name: firstQuiz.question }).focus();

    await user.keyboard('{Enter}');

    expect(heading(secondQuiz.question)).toBeVisible();
  });

  it('makes no link from an address that is not a web address', async () => {
    setExercises({ ...secondQuiz, docUrl: 'javascript:alert(1)' });
    const { user } = await openQuiz(secondQuiz.question);

    await user.click(option('Так'));

    expect(screen.getByText(secondQuiz.explanation)).toBeVisible();
    // The only link is the one that closes the screen.
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });
});
