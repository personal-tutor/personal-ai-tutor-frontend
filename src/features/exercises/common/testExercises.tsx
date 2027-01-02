import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Provider } from 'urql';
import { setMockExercises } from '@/mocks/exercises/exerciseHandlers';
import { mockCard, mockQuiz, type MockExercise } from '@/mocks/exercises/mockExercise';
import { createClient } from '@/shared/api/client';
import { paths } from '@/shared/routing/paths';
import { QuizPage } from '../quiz/QuizPage';
import { RepeatPage } from '../repeat/RepeatPage';

// For tests only.

export const firstQuiz = mockQuiz('first', 'Перше запитання?', [
  ['Хибний А'],
  ['Правильний', 'correct'],
  ['Хибний Б'],
]);
export const secondQuiz = mockQuiz('second', 'Друге запитання?', [['Так', 'correct'], ['Ні']]);
export const card = mockCard('card', 'Що таке state?', 'Спільні дані графа.');

export function setExercises(...exercises: MockExercise[]) {
  setMockExercises([
    { subtopic: { id: 'state', title: 'State і nodes', topicName: 'LangGraph' }, exercises },
  ]);
}

/** The exercise screens at their addresses. Other addresses only show their name. */
export function openExercisesAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: paths.today, element: <p>Екран «Сьогодні»</p> },
      { path: paths.subtopicPattern, element: <p>Екран підтеми</p> },
      { path: paths.quizPattern, element: <QuizPage /> },
      { path: paths.repeat, element: <RepeatPage /> },
    ],
    { initialEntries: [path] },
  );
  render(
    <Provider value={createClient()}>
      <RouterProvider router={router} />
    </Provider>,
  );
  return { user: userEvent.setup(), router };
}

export async function openQuiz(question = firstQuiz.question) {
  const opened = openExercisesAt(paths.quiz('langgraph', 'state'));
  await screen.findByRole('heading', { name: question });
  return opened;
}

export function option(text: string) {
  return screen.getByRole('button', { name: new RegExp(`^${text}`) });
}
