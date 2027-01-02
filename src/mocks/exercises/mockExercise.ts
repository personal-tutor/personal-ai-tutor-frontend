import type { ShownAs } from '@/gql/graphql';

export interface MockExercise {
  id: string;
  shownAs: ShownAs;
  question: string;
  answer: string;
  hint: string;
  explanation: string;
  docUrl: string | null;
  options: { id: string; text: string; isCorrect: boolean }[];
  version: number;
  isAnswered: boolean;
  isSaved: boolean;
  /** The repetition of today no longer gives it. A wrong answer keeps it due. */
  isDone?: boolean;
  /** For checks by hand and in the browser: the first check for due exercises after its answer fails. */
  failsDueCheck?: boolean;
  /** For checks by hand and in the browser: the first save or change fails. */
  failsOnce?: boolean;
  /** The first save or change is refused, as if another tab had changed the exercise. */
  changesElsewhere?: boolean;
}

export interface MockExerciseSet {
  subtopic: { id: string; title: string; topicName: string };
  exercises: MockExercise[];
}

/** A quiz with the options in the given order. The option IDs are made from the exercise ID. */
export function mockQuiz(
  id: string,
  question: string,
  options: [text: string, isCorrect?: 'correct'][],
  changes: Partial<MockExercise> = {},
): MockExercise {
  return {
    id,
    shownAs: 'QUIZ',
    question,
    answer: options.find(([, isCorrect]) => isCorrect)?.[0] ?? '',
    hint: `Підказка до: ${question}`,
    explanation: `Пояснення до: ${question}`,
    docUrl: 'https://docs.langchain.com/langgraph',
    options: options.map(([text, isCorrect], index) => ({
      id: `${id}-${String(index + 1)}`,
      text,
      isCorrect: isCorrect === 'correct',
    })),
    version: 1,
    isAnswered: false,
    isSaved: false,
    ...changes,
  };
}

export function mockCard(
  id: string,
  question: string,
  answer: string,
  changes: Partial<MockExercise> = {},
): MockExercise {
  return { ...mockQuiz(id, question, []), shownAs: 'CARD', answer, ...changes };
}
