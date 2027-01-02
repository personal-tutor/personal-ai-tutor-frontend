import { HttpResponse } from 'msw/http';
import type { AttemptResponse } from '@/gql/graphql';
import { api } from '../api';
import { findMockSubtopic } from '../topics/topicHandlers';
import type { MockExercise, MockExerciseSet } from './mockExercise';
import { seedExercises } from './seedExercises';

export interface MockAttempt {
  exerciseId: string;
  version: number;
  response: AttemptResponse;
}

// The changes live in memory, so a reload of the page brings the seed exercises back.
let sets = structuredClone(seedExercises);
let attempts: MockAttempt[] = [];

export function setMockExercises(next: MockExerciseSet[]) {
  sets = structuredClone(next);
  attempts = [];
}

export function resetMockExercises() {
  setMockExercises(seedExercises);
}

/** The saved attempts, for tests. */
export function mockAttempts() {
  return attempts;
}

function asExercise(exercise: MockExercise, { subtopic }: MockExerciseSet) {
  const { id, shownAs, question, answer, hint, explanation, docUrl, options } = exercise;
  return {
    __typename: 'Exercise',
    id,
    shownAs,
    question,
    answer,
    hint,
    explanation,
    docUrl,
    version: exercise.version,
    isAnswered: exercise.isAnswered,
    options: options.map((option) => ({ __typename: 'ExerciseOption', ...option })),
    subtopic: {
      __typename: 'Subtopic',
      id: subtopic.id,
      title: subtopic.title,
      topic: { __typename: 'Topic', id: 'langgraph', name: subtopic.topicName },
    },
  };
}

// One response type for both outcomes, which the types of the MSW handlers need.
interface Answer {
  data?: Record<string, unknown>;
  errors?: { message: string; extensions?: { code: string } }[];
}

// The codes are those of the backend.
const refuse = (message: string, code?: string) =>
  HttpResponse.json<Answer>({ errors: [{ message, ...(code && { extensions: { code } }) }] });

function submit({ exerciseId, version, response }: MockAttempt) {
  const exercise = sets.flatMap((set) => set.exercises).find((item) => item.id === exerciseId);
  if (!exercise) {
    return refuse('Exercise not found');
  }
  if (exercise.failsOnce) {
    exercise.failsOnce = false;
    return refuse('Something went wrong');
  }
  if (exercise.changesElsewhere) {
    exercise.changesElsewhere = false;
    exercise.version += 1;
    exercise.question = `${exercise.question} (оновлене запитання)`;
  }
  if (exercise.version !== version) {
    return refuse('The exercise has changed');
  }
  exercise.version += 1;
  exercise.isAnswered = true;
  attempts.push({ exerciseId, version, response });
  return HttpResponse.json<Answer>({
    data: {
      submitAttempt: {
        __typename: 'AttemptResult',
        isCorrect: true,
        isMistakeOpen: false,
        nextDueAt: '2027-01-05T09:00:00Z',
        version: exercise.version,
      },
    },
  });
}

export const exerciseHandlers = [
  api.query('QuizExercises', ({ variables }) => {
    const set = sets.find((item) => item.subtopic.id === variables.id);
    if (!set && !findMockSubtopic(variables.id)) {
      return refuse('Subtopic not found', 'NOT_FOUND');
    }
    return HttpResponse.json<Answer>({
      data: {
        subtopic: {
          __typename: 'Subtopic',
          id: variables.id as string,
          exercises: set?.exercises.map((exercise) => asExercise(exercise, set)) ?? [],
        },
      },
    });
  }),
  api.query('RepeatExercises', () => {
    const due = sets.flatMap((set) => set.exercises.map((exercise) => asExercise(exercise, set)));
    return HttpResponse.json<Answer>({
      data: { today: { __typename: 'Today', exercises: due.slice(0, 10) } },
    });
  }),
  api.mutation('SubmitAttempt', ({ variables }) => submit(variables as unknown as MockAttempt)),
];
