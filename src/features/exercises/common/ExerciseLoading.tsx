import { LoadError } from '@/shared/ui/LoadError/LoadError';
import { Skeleton } from '@/shared/ui/Skeleton/Skeleton';
import { ExerciseFrame } from './ExerciseFrame/ExerciseFrame';

interface ExerciseLoadingProps {
  title: string;
  closeTo: string;
  /** The request ended without the exercises. */
  hasFailed: boolean;
  /** What to say when there is no such thing, and asking again cannot help. */
  missingText?: string;
  onRetry: () => void;
}

export function ExerciseLoading({
  title,
  closeTo,
  hasFailed,
  missingText,
  onRetry,
}: ExerciseLoadingProps) {
  return (
    <ExerciseFrame title={title} closeTo={closeTo}>
      {missingText ? (
        <p role="alert">{missingText}</p>
      ) : hasFailed ? (
        <LoadError message="Не вдалося завантажити вправи" onRetry={onRetry} />
      ) : (
        <Skeleton label="Завантажую вправи…" rows={4} />
      )}
    </ExerciseFrame>
  );
}
