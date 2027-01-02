import { screen } from '@testing-library/react';
import { HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { api } from '@/mocks/api';
import { server } from '@/mocks/server';
import { paths } from '@/shared/routing/paths';
import { openExercisesAt, secondQuiz, setExercises } from '../common/testExercises';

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
