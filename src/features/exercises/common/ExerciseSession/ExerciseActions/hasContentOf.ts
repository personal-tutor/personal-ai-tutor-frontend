import type { ShownExerciseFragment, UpdateExerciseInput } from '@/gql/graphql';

/** The exercise has exactly what the edit sent. A new option has no ID in the input. */
export function hasContentOf(exercise: ShownExerciseFragment, input: UpdateExerciseInput) {
  const { question, answer, hint, explanation, options } = input;
  return (
    exercise.question === question &&
    exercise.answer === answer &&
    exercise.hint === hint &&
    exercise.explanation === explanation &&
    exercise.options.length === options.length &&
    exercise.options.every(
      (option, index) =>
        option.text === options[index]?.text && option.isCorrect === options[index].isCorrect,
    )
  );
}
