import { useState } from 'react';
import { LoadError } from '@/shared/ui/LoadError/LoadError';
import type { SaveState } from './useSubmitAttempt';

/** Stays while the retry runs, so the focus stays on its button. */
interface SaveFailureProps {
  state: SaveState;
  isLocked: boolean;
  onRetry: () => void;
}

export function SaveFailure({ state, isLocked, onRetry }: SaveFailureProps) {
  const [hasFailed, setHasFailed] = useState(false);
  if (state === 'failed' && !hasFailed) {
    setHasFailed(true);
  }
  if (!hasFailed || state === 'saved') {
    return null;
  }
  return (
    <LoadError
      message="Не вдалося зберегти відповідь"
      busy={state === 'saving' || isLocked}
      onRetry={onRetry}
    />
  );
}
