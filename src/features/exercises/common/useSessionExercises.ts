import { useState } from 'react';
import type { ShownExerciseFragment } from '@/gql/graphql';

interface Read {
  fetching: boolean;
  stale: boolean;
  error?: unknown;
}

/**
 * The exercises of the first answer to the query. Kept here on purpose: a later answer, with
 * new versions or fewer due exercises, must not change the session that the user is in.
 */
export function useSessionExercises(
  { fetching, stale, error }: Read,
  exercises: ShownExerciseFragment[] | undefined,
) {
  const [session, setSession] = useState<ShownExerciseFragment[]>();
  if (!session && exercises && !fetching && !stale && !error) {
    setSession(exercises);
  }
  return session;
}
