import { useRef, useState } from 'react';
import { useClient, useMutation } from 'urql';
import { useFragment as readFragment } from '@/gql';
import type { AttemptResponse, ShownExerciseFragment as ShownExercise } from '@/gql/graphql';
import {
  QuizExercisesQuery,
  ShownExerciseFragment,
  SubmitAttemptMutation,
} from './exerciseOperations';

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
 * Saves the answer of one showing. A refused save may mean that the version is old, which the
 * API has no own error code for, so the exercise is read again and the versions are compared.
 * `onReplaced` gets the current exercise, or nothing when it was deleted.
 */
export function useSubmitAttempt(
  exercise: ShownExercise,
  onReplaced: (current: ShownExercise | undefined) => void,
) {
  const client = useClient();
  const [, submitAttempt] = useMutation(SubmitAttemptMutation);
  const [state, setState] = useState<SaveState>('idle');
  const sent = useRef<AttemptResponse>(undefined);
  // A request with no response may have saved the answer on the server.
  const mayBeSaved = useRef(false);

  /** Gives true when the answer is saved. */
  async function save(response: AttemptResponse) {
    sent.current = response;
    setState('saving');
    const { id: exerciseId, version, subtopic } = exercise;
    const result = await submitAttempt({ exerciseId, version, response });
    if (!result.error) {
      setState('saved');
      return true;
    }
    mayBeSaved.current ||= Boolean(result.error.networkError);
    const read = await client
      .query(QuizExercisesQuery, { id: subtopic.id }, { requestPolicy: 'network-only' })
      .toPromise();
    // Without a network the client gives the last answer next to the error: it proves nothing.
    if (read.data && !read.error) {
      const exercises = readFragment(ShownExerciseFragment, read.data.subtopic.exercises);
      const current = exercises.find((item) => item.id === exerciseId);
      // Saved already: sending it for the new version would count the showing twice.
      if (current && mayBeSaved.current && hasOnlyNewAttempt(current, exercise)) {
        setState('saved');
        return true;
      }
      if (current?.version !== version) {
        onReplaced(current);
        return false;
      }
    }
    // The subtopic or the whole topic is gone, and the exercise with it.
    if (read.error?.graphQLErrors.some((error) => error.extensions.code === 'NOT_FOUND')) {
      onReplaced(undefined);
      return false;
    }
    setState('failed');
    return false;
  }

  const retry = () => (sent.current ? save(sent.current) : Promise.resolve(false));

  return { state, save, retry };
}
