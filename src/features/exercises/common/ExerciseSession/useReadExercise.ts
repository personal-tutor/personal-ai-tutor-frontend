import { useClient } from 'urql';
import { useFragment as readFragment } from '@/gql';
import type { ShownExerciseFragment as ShownExercise } from '@/gql/graphql';
import { QuizExercisesQuery, ShownExerciseFragment } from '../exerciseOperations';
import { isNotFound } from '../isNotFound';

/**
 * Reads the exercise as the server has it now, after a request about it failed. Gives no
 * `current` when it was deleted, and nothing at all when the read failed too.
 */
export function useReadExercise() {
  const client = useClient();

  return async function readExercise(
    subtopicId: string,
    exerciseId: string,
  ): Promise<{ current: ShownExercise | undefined } | undefined> {
    const read = await client
      .query(QuizExercisesQuery, { id: subtopicId }, { requestPolicy: 'network-only' })
      .toPromise();
    // Without a network the client gives the last answer next to the error: it proves nothing.
    if (read.data && !read.error) {
      const exercises = readFragment(ShownExerciseFragment, read.data.subtopic.exercises);
      return { current: exercises.find((item) => item.id === exerciseId) };
    }
    // The subtopic or the whole topic is gone, and the exercise with it.
    return isNotFound(read.error) ? { current: undefined } : undefined;
  };
}
