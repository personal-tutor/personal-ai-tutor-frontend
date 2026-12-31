import { useEffect } from 'react';

const INTERVAL_MS = 2000;

/**
 * Asks again after each answer while something runs on the server. The next request starts
 * only when the last one has ended, so slow answers do not pile up.
 */
export function usePolling(
  isRunning: boolean,
  fetching: boolean,
  reexecute: (context: { requestPolicy: 'network-only' }) => void,
) {
  useEffect(() => {
    if (!isRunning || fetching) {
      return;
    }
    const timer = setTimeout(() => {
      reexecute({ requestPolicy: 'network-only' });
    }, INTERVAL_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [isRunning, fetching, reexecute]);
}
