import { useState } from 'react';
import { LoadError } from '@/shared/ui/LoadError';
import type { SaveState } from './useSubmitAttempt';

/** Stays while the retry runs, so the focus stays on its button. */
export function SaveFailure({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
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
      busy={state === 'saving'}
      onRetry={onRetry}
    />
  );
}
