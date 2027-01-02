import { LoadError } from '@/shared/ui/LoadError';
import { Skeleton } from '@/shared/ui/Skeleton';
import { ExerciseFrame } from './ExerciseFrame';

interface ExerciseLoadingProps {
  title: string;
  closeTo: string;
  /** The request ended without the exercises. */
  hasFailed: boolean;
  onRetry: () => void;
}

export function ExerciseLoading({ title, closeTo, hasFailed, onRetry }: ExerciseLoadingProps) {
  return (
    <ExerciseFrame title={title} closeTo={closeTo}>
      {hasFailed ? (
        <LoadError message="Не вдалося завантажити вправи" onRetry={onRetry} />
      ) : (
        <Skeleton label="Завантажую вправи…" rows={4} />
      )}
    </ExerciseFrame>
  );
}
