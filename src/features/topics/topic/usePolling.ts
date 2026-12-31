import { useEffect, useSyncExternalStore } from 'react';

const INTERVAL_MS = 2000;

function onVisibilityChange(changed: () => void) {
  document.addEventListener('visibilitychange', changed);
  return () => {
    document.removeEventListener('visibilitychange', changed);
  };
}

/**
 * Asks again after each answer while something runs on the server. The next request starts
 * only when the last one has ended, so slow answers do not pile up. A hidden tab does not ask:
 * requests cost money. The server ends a run that takes too long, so a shown tab stops too.
 */
export function usePolling(
  isRunning: boolean,
  fetching: boolean,
  reexecute: (context: { requestPolicy: 'network-only' }) => void,
) {
  const isHidden = useSyncExternalStore(onVisibilityChange, () => document.hidden);
  useEffect(() => {
    if (!isRunning || fetching || isHidden) {
      return;
    }
    const timer = setTimeout(() => {
      reexecute({ requestPolicy: 'network-only' });
    }, INTERVAL_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [isRunning, fetching, isHidden, reexecute]);
}
