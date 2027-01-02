import type { ShownExerciseFragment, UpdateExerciseInput } from '@/gql/graphql';

export interface FormOption {
  /** For the choice of the correct one. */
  optionKey: string;
  /** Only an option that exists has one. Not `id`, which `useFieldArray` uses itself. */
  serverId?: string;
  text: string;
}

export interface ExerciseForm {
  question: string;
  answer: string;
  hint: string;
  explanation: string;
  options: FormOption[];
  /** The `optionKey` of the correct option. */
  correct: string;
}

export function formOf(exercise: ShownExerciseFragment): ExerciseForm {
  const { question, answer, hint, explanation, options } = exercise;
  return {
    question,
    answer,
    hint,
    explanation,
    options: options.map(({ id, text }) => ({ optionKey: id, serverId: id, text })),
    correct: options.find((option) => option.isCorrect)?.id ?? '',
  };
}

export function checkFilled(value: string) {
  return value.trim() !== '' || 'Заповніть це поле';
}

/** No options, or at least two with a correct one. */
export function checkOptions(options: FormOption[], correct: string) {
  if (options.length === 1) {
    return 'Додайте ще один варіант або приберіть усі';
  }
  if (options.length > 1 && !options.some((option) => option.optionKey === correct)) {
    return 'Позначте правильну відповідь';
  }
  return true;
}

export function exerciseInput(form: ExerciseForm): UpdateExerciseInput {
  return {
    question: form.question.trim(),
    answer: form.answer.trim(),
    hint: form.hint.trim(),
    explanation: form.explanation.trim(),
    options: form.options.map(({ optionKey, serverId, text }) => ({
      ...(serverId && { id: serverId }),
      text: text.trim(),
      isCorrect: optionKey === form.correct,
    })),
  };
}
