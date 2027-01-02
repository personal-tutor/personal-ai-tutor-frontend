import { useState } from 'react';
import { useQuery } from 'urql';
import { useFragment as readFragment } from '@/gql';
import { paths } from '@/shared/routing/paths';
import { ExerciseLoading } from '../common/ExerciseLoading';
import { RepeatExercisesQuery, ShownExerciseFragment } from '../common/exerciseOperations';
import { ExerciseSession } from '../common/ExerciseSession/ExerciseSession';
import { useSessionExercises } from '../common/useSessionExercises';
import { SessionResult } from './SessionResult/SessionResult';

export function RepeatPage() {
  const [round, setRound] = useState(0);
  return (
    <Repetition
      key={round}
      onMore={() => {
        setRound(round + 1);
      }}
    />
  );
}

/** One run through the exercises that are due. */
function Repetition({ onMore }: { onMore: () => void }) {
  const [read, reexecute] = useQuery({
    query: RepeatExercisesQuery,
    requestPolicy: 'network-only',
  });
  const exercises = useSessionExercises(
    read,
    readFragment(ShownExerciseFragment, read.data?.today.exercises) ?? undefined,
  );

  if (!exercises) {
    return (
      <ExerciseLoading
        title="Повторення"
        closeTo={paths.today}
        hasFailed={Boolean(read.error) && !read.fetching}
        onRetry={() => {
          reexecute({ requestPolicy: 'network-only' });
        }}
      />
    );
  }
  return (
    <ExerciseSession
      title="Повторення"
      closeTo={paths.today}
      exercises={exercises}
      emptyText="На сьогодні все"
      renderEnd={(results) => (
        <SessionResult results={results} closeTo={paths.today} onMore={onMore} />
      )}
    />
  );
}
