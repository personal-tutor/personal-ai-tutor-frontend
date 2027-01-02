import { useSyncExternalStore } from 'react';

// The width of `--from-desktop` in shared/styles/breakpoints.css, which a script cannot read.
const QUERY = '(width >= 1024px)';

function subscribe(changed: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', changed);
  return () => {
    media.removeEventListener('change', changed);
  };
}

/** For what CSS cannot change with the width: another element, or what a key does. */
export function useIsDesktop() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches);
}
