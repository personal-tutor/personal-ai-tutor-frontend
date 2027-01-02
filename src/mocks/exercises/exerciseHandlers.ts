import { HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import type { AttemptResponse, UpdateExerciseInput } from '@/gql/graphql';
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
let dueCheckFails = false;

export function setMockExercises(next: MockExerciseSet[]) {
  sets = structuredClone(next);
  attempts = [];
  dueCheckFails = false;
}

export function resetMockExercises() {
  setMockExercises(seedExercises);
}

/** The exercise as the server has it, for tests. */
export function mockExercise(id: string) {
  return findExercise(id)?.exercise;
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
    isSaved: exercise.isSaved,
    options: options.map((option) => ({ __typename: 'ExerciseOption', ...option })),
    subtopic: {
      __typename: 'Subtopic',
      id: subtopic.id,
      title: subtopic.title,
      topic: { __typename: 'Topic', id: 'langgraph', name: subtopic.topicName },
    },
  };
}

interface Change {
  id: string;
  version: number;
}

// One response type for both outcomes, which the types of the MSW handlers need.
interface Answer {
  data?: Record<string, unknown>;
  errors?: { message: string; extensions?: { code: string } }[];
}

// The codes are those of the backend.
const refuse = (message: string, code?: string) =>
  HttpResponse.json<Answer>({ errors: [{ message, ...(code && { extensions: { code } }) }] });

function findExercise(id: string) {
  for (const set of sets) {
    const exercise = set.exercises.find((item) => item.id === id);
    if (exercise) {
      return { set, exercise };
    }
  }
  return undefined;
}

/** Gives the exercise when a change of this version is allowed, and the refusal when not. */
function checkChange(
  id: string,
  version: number,
):
  | { set: MockExerciseSet; exercise: MockExercise; refusal?: never }
  | { refusal: HttpResponse<Answer>; set?: never; exercise?: never } {
  const found = findExercise(id);
  if (!found) {
    return { refusal: refuse('Exercise not found') };
  }
  const { exercise } = found;
  if (exercise.failsOnce) {
    exercise.failsOnce = false;
    return { refusal: refuse('Something went wrong') };
  }
  if (exercise.changesElsewhere) {
    exercise.changesElsewhere = false;
    exercise.version += 1;
    exercise.question = `${exercise.question} (оновлене запитання)`;
  }
  if (exercise.version !== version) {
    return { refusal: refuse('The exercise has changed') };
  }
  return found;
}

function submit({ exerciseId, version, response }: MockAttempt) {
  const { exercise, refusal } = checkChange(exerciseId, version);
  if (!exercise) {
    return refusal;
  }
  exercise.version += 1;
  exercise.isAnswered = true;
  const correct = response.quiz
    ? exercise.options.some(
        (option) => option.isCorrect && option.id === response.quiz.selectedOptionIds[0],
      )
    : response.card.rating !== 'AGAIN';
  exercise.isDone = correct;
  if (exercise.failsDueCheck) {
    exercise.failsDueCheck = false;
    dueCheckFails = true;
  }
  attempts.push({ exerciseId, version, response });
  return HttpResponse.json<Answer>({
    data: {
      submitAttempt: {
        __typename: 'AttemptResult',
        isCorrect: correct,
        isMistakeOpen: false,
        nextDueAt: '2027-01-05T09:00:00Z',
        version: exercise.version,
      },
    },
  });
}

function toggleSaved(id: string) {
  const found = findExercise(id);
  if (!found) {
    return refuse('Exercise not found');
  }
  const { set, exercise } = found;
  if (exercise.failsOnce) {
    exercise.failsOnce = false;
    return refuse('Something went wrong');
  }
  exercise.isSaved = !exercise.isSaved;
  return HttpResponse.json<Answer>({
    data: { toggleExerciseSaved: asExercise(exercise, set) },
  });
}

function update({ id, version, input }: Change & { input: UpdateExerciseInput }) {
  const { set, exercise, refusal } = checkChange(id, version);
  if (!exercise) {
    return refusal;
  }
  const { options } = input;
  const correct = options.filter((option) => option.isCorrect).length;
  if (options.length > 0 && (options.length < 2 || correct !== 1)) {
    return refuse('Options must be empty or have exactly one correct one');
  }
  exercise.version += 1;
  const { question, answer, hint, explanation } = input;
  Object.assign(exercise, { question, answer, hint, explanation });
  exercise.options = options.map((option, index) => ({
    id: option.id ? String(option.id) : `${id}-v${String(exercise.version)}-${String(index + 1)}`,
    text: option.text,
    isCorrect: option.isCorrect,
  }));
  exercise.shownAs = options.length > 0 ? 'QUIZ' : 'CARD';
  return HttpResponse.json<Answer>({ data: { updateExercise: asExercise(exercise, set) } });
}

function remove({ id, version }: Change) {
  const { set, exercise, refusal } = checkChange(id, version);
  if (!exercise) {
    return refusal;
  }
  set.exercises = set.exercises.filter((item) => item !== exercise);
  return HttpResponse.json<Answer>({ data: { deleteExercise: id } });
}

function regenerate({ id, version }: Change) {
  const { set, exercise, refusal } = checkChange(id, version);
  if (!exercise) {
    return refusal;
  }
  exercise.version += 1;
  exercise.isAnswered = false;
  exercise.question = `${exercise.question} (нове)`;
  exercise.options = exercise.options.map((option) => ({
    ...option,
    id: `${option.id}-new`,
  }));
  return HttpResponse.json<Answer>({
    data: { regenerateExercise: asExercise(exercise, set) },
  });
}

function today() {
  const due = sets.flatMap((set) =>
    set.exercises.filter((item) => !item.isDone).map((item) => asExercise(item, set)),
  );
  return HttpResponse.json<Answer>({
    data: { today: { __typename: 'Today', exercises: due.slice(0, 10) } },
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
  api.query('RepeatExercises', () => today()),
  api.query('DueExercises', () => {
    if (dueCheckFails) {
      dueCheckFails = false;
      return refuse('Something went wrong');
    }
    return today();
  }),
  api.mutation('SubmitAttempt', ({ variables }) => submit(variables as unknown as MockAttempt)),
  api.mutation('ToggleExerciseSaved', ({ variables }) => toggleSaved(variables.id as string)),
  api.mutation('UpdateExercise', ({ variables }) =>
    update(variables as unknown as Parameters<typeof update>[0]),
  ),
  api.mutation('DeleteExercise', ({ variables }) => remove(variables as unknown as Change)),
  api.mutation('RegenerateExercise', async ({ variables }) => {
    // The backend waits for the model.
    await delay();
    return regenerate(variables as unknown as Change);
  }),
];
