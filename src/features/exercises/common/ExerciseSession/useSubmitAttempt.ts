import { useRef, useState } from 'react';
import { useMutation } from 'urql';
import type { AttemptResponse, ShownExerciseFragment as ShownExercise } from '@/gql/graphql';
import { SubmitAttemptMutation } from '../exerciseOperations';
import type { ExerciseProps } from './exerciseProps';
import { useReadExercise } from './useReadExercise';

export type SaveState = 'idle' | 'saving' | 'saved' | 'failed';

/** An edit or a regeneration changes what is shown. A saved attempt changes only the version. */
function hasOnlyNewAttempt(current: ShownExercise, shown: ShownExercise) {
  const content = ({ question, answer, hint, explanation, docUrl, options }: ShownExercise) =>
    JSON.stringify([question, answer, hint, explanation, docUrl, options]);
  return (
    current.isAnswered &&
    current.version === shown.version + 1 &&
    content(current) === content(shown)
  );
}

/**
 * For a saved answer whose response was lost. The rule of the API: the first choice counts,
 * and «Важко» is still known.
 */
function isCorrectResponse({ options }: ShownExercise, { quiz, card }: AttemptResponse) {
  return quiz
    ? options.some((option) => option.isCorrect && option.id === quiz.selectedOptionIds[0])
    : card.rating !== 'AGAIN';
}

/**
 * Saves the answer of one showing. A refused save may mean that the version is old, which the
 * API has no own error code for, so the exercise is read again and the versions are compared.
 * `onReplaced` gets the current exercise, or nothing when it was deleted.
 */
export function useSubmitAttempt({
  exercise,
  onReplaced,
  onSendingChange,
  onAttemptSaved,
}: ExerciseProps) {
  const readExercise = useReadExercise();
  const [, submitAttempt] = useMutation(SubmitAttemptMutation);
  const [state, setState] = useState<SaveState>('idle');
  const sent = useRef<AttemptResponse>(undefined);
  // A request with no response may have saved the answer on the server.
  const mayBeSaved = useRef(false);

  function saved(version: number, isCorrect: boolean) {
    setState('saved');
    onAttemptSaved(version, isCorrect);
    return true;
  }

  async function send(response: AttemptResponse) {
    const { id: exerciseId, version, subtopic } = exercise;
    const result = await submitAttempt({ exerciseId, version, response });
    const attempt = result.data?.submitAttempt;
    if (!result.error && attempt) {
      return saved(attempt.version, attempt.isCorrect);
    }
    mayBeSaved.current ||= Boolean(result.error?.networkError);
    const read = await readExercise(subtopic.id, exerciseId);
    if (read) {
      const { current } = read;
      // Saved already: sending it for the new version would count the showing twice.
      if (current && mayBeSaved.current && hasOnlyNewAttempt(current, exercise)) {
        return saved(current.version, isCorrectResponse(exercise, response));
      }
      if (current?.version !== version) {
        onReplaced(current);
        return false;
      }
    }
    setState('failed');
    return false;
  }

  /** Gives true when the answer is saved. */
  async function save(response: AttemptResponse) {
    sent.current = response;
    setState('saving');
    onSendingChange(true);
    const isSaved = await send(response);
    onSendingChange(false);
    return isSaved;
  }

  const retry = () => (sent.current ? save(sent.current) : Promise.resolve(false));

  return { state, save, retry };
}
