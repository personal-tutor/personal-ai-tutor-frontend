import type { UpdateExerciseInput } from '@/gql/graphql';

export interface DraftOption {
  /** For the list of the form. */
  key: string;
  /** Only an option that exists has one. */
  id?: string;
  text: string;
  isCorrect: boolean;
}

export interface ExerciseDraft {
  question: string;
  answer: string;
  hint: string;
  explanation: string;
  options: DraftOption[];
}

export type TextName = 'question' | 'answer' | 'hint' | 'explanation';

export interface DraftErrors {
  fields: Partial<Record<TextName, string>>;
  /** By the key of the option. */
  options: Partial<Record<string, string>>;
  list?: string;
}

const EMPTY = 'Заповніть це поле';

function listError(options: DraftOption[]) {
  if (options.length === 1) {
    return 'Додайте ще один варіант або приберіть усі';
  }
  if (options.length > 1 && options.filter((option) => option.isCorrect).length !== 1) {
    return 'Позначте правильну відповідь';
  }
  return undefined;
}

/** Gives the input for the API, or why the draft is refused. */
export function validateExercise(
  draft: ExerciseDraft,
): { input: UpdateExerciseInput; errors?: never } | { errors: DraftErrors; input?: never } {
  const input = {
    question: draft.question.trim(),
    answer: draft.answer.trim(),
    hint: draft.hint.trim(),
    explanation: draft.explanation.trim(),
    options: draft.options.map(({ id, text, isCorrect }) => ({
      ...(id && { id }),
      text: text.trim(),
      isCorrect,
    })),
  };
  const errors: DraftErrors = { fields: {}, options: {} };
  for (const name of ['question', 'answer', 'hint', 'explanation'] as const) {
    if (!input[name]) {
      errors.fields[name] = EMPTY;
    }
  }
  for (const { key, text } of draft.options) {
    if (!text.trim()) {
      errors.options[key] = EMPTY;
    }
  }
  const list = listError(draft.options);
  if (list) {
    errors.list = list;
  }
  const isRefused =
    list !== undefined ||
    Object.keys(errors.fields).length > 0 ||
    Object.keys(errors.options).length > 0;
  return isRefused ? { errors } : { input };
}
