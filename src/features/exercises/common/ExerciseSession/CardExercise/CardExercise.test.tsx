import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mockAttempts } from '@/mocks/exercises/exerciseHandlers';
import {
  card,
  openQuiz,
  secondQuiz,
  setExercises,
} from '@/features/exercises/common/testExercises';

const SHOW = { name: 'Показати відповідь' };

describe('a card', () => {
  it('shows the answer only when asked', async () => {
    setExercises(card);
    const { user } = await openQuiz(card.question);
    expect(screen.queryByText(card.answer)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Знаю' })).not.toBeInTheDocument();

    expect(screen.getByText(/^Клавіші/)).toHaveTextContent('Space показати відповідь');
    expect(screen.getByText(/^Клавіші/)).not.toHaveTextContent('Знаю');

    await user.click(screen.getByRole('button', SHOW));

    // Space only scrolls from now on.
    expect(screen.getByText(/^Клавіші/)).not.toHaveTextContent('Space');
    expect(screen.getByText(/^Клавіші/)).toHaveTextContent('1 Не знаю · 2 Важко · 3 Знаю');
    expect(screen.getByText(card.answer)).toBeVisible();
    expect(screen.getByText(card.explanation)).toBeVisible();
    expect(screen.getByRole('link', { name: 'docs.langchain.com' })).toBeVisible();
  });

  it.each([
    ['Не знаю', 'AGAIN'],
    ['Важко', 'HARD'],
    ['Знаю', 'GOOD'],
  ])('saves «%s» and goes on', async (name, rating) => {
    setExercises(card, secondQuiz);
    const { user } = await openQuiz(card.question);
    await user.click(screen.getByRole('button', SHOW));

    await user.click(screen.getByRole('button', { name }));

    expect(await screen.findByRole('heading', { name: secondQuiz.question })).toBeVisible();
    expect(mockAttempts()).toEqual([
      { exerciseId: 'card', version: 1, response: { card: { rating } } },
    ]);
  });

  it('is answered with Space and the keys 1 to 3', async () => {
    setExercises(card, secondQuiz);
    const { user } = await openQuiz(card.question);

    // A rating before the answer is shown does nothing.
    await user.keyboard('3');
    await user.keyboard(' ');
    expect(screen.getByText(card.answer)).toBeVisible();
    await user.keyboard('2');

    expect(await screen.findByRole('heading', { name: secondQuiz.question })).toBeVisible();
    expect(mockAttempts().map((attempt) => attempt.response)).toEqual([
      { card: { rating: 'HARD' } },
    ]);
  });

  it('stays after a failed save and goes on when the retry works', async () => {
    setExercises({ ...card, failsOnce: true }, secondQuiz);
    const { user } = await openQuiz(card.question);
    await user.click(screen.getByRole('button', SHOW));

    await user.click(screen.getByRole('button', { name: 'Знаю' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Не вдалося зберегти відповідь');
    expect(screen.getByText(card.answer)).toBeVisible();
    // The first rating may be saved already, so only it can be sent again.
    expect(screen.getByRole('button', { name: 'Не знаю' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await user.keyboard('1');
    await user.click(screen.getByRole('button', { name: 'Спробувати ще раз' }));

    expect(await screen.findByRole('heading', { name: secondQuiz.question })).toBeVisible();
    expect(mockAttempts()).toHaveLength(1);
  });
});
