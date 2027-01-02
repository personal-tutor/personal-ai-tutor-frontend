import { useParams } from 'react-router';
import { useQuery } from 'urql';
import { useFragment as readFragment } from '@/gql';
import { paths } from '@/shared/routing/paths';
import { ExerciseLoading } from '../common/ExerciseLoading';
import { QuizExercisesQuery, ShownExerciseFragment } from '../common/exerciseOperations';
import { ExerciseSession } from '../common/ExerciseSession/ExerciseSession';
import { isNotFound } from '../common/isNotFound';
import { useSessionExercises } from '../common/useSessionExercises';

export function QuizPage() {
  const { topicId = '', subtopicId = '' } = useParams();
  const closeTo = paths.subtopic(topicId, subtopicId);
  return <Quiz key={subtopicId} subtopicId={subtopicId} closeTo={closeTo} />;
}

function Quiz({ subtopicId, closeTo }: { subtopicId: string; closeTo: string }) {
  const [read, reexecute] = useQuery({
    query: QuizExercisesQuery,
    variables: { id: subtopicId },
    // The versions of a cached answer may be old.
    requestPolicy: 'network-only',
  });
  const all = readFragment(ShownExerciseFragment, read.data?.subtopic.exercises) ?? undefined;
  const unanswered = all?.filter((exercise) => !exercise.isAnswered);
  const exercises = useSessionExercises(read, unanswered?.length ? unanswered : all);

  if (!exercises) {
    return (
      <ExerciseLoading
        title="Квіз"
        closeTo={closeTo}
        hasFailed={Boolean(read.error) && !read.fetching}
        missingText={isNotFound(read.error) ? 'Підтему не знайдено' : undefined}
        onRetry={() => {
          reexecute({ requestPolicy: 'network-only' });
        }}
      />
    );
  }
  return (
    <ExerciseSession
      title="Квіз"
      closeTo={closeTo}
      exercises={exercises}
      emptyText="У цій підтемі ще немає вправ"
    />
  );
}
