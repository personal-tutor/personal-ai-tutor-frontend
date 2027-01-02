import type { ShownExerciseFragment } from '@/gql/graphql';

export interface ExerciseProps {
  exercise: ShownExerciseFragment;
  /** The exercise is being changed or deleted: it takes no answer and stays on the screen. */
  isLocked: boolean;
  onNext: () => void;
  /** The exercise is not the one that was shown: this is the current one, or it was deleted. */
  onReplaced: (current: ShownExerciseFragment | undefined) => void;
  onSendingChange: (isSending: boolean) => void;
  /** The answer is saved, which gave the exercise a new version. */
  onAttemptSaved: (version: number, isCorrect: boolean) => void;
}
