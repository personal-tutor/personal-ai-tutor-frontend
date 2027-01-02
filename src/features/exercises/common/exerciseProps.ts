import type { ShownExerciseFragment } from '@/gql/graphql';

export interface ExerciseProps {
  exercise: ShownExerciseFragment;
  onNext: () => void;
  /** The exercise is not the one that was shown: this is the current one, or it was deleted. */
  onReplaced: (current: ShownExerciseFragment | undefined) => void;
}
