import { useSyncExternalStore } from 'react';

const darkScheme = () => window.matchMedia('(prefers-color-scheme: dark)');

function onChange(changed: () => void) {
  const query = darkScheme();
  query.addEventListener('change', changed);
  return () => {
    query.removeEventListener('change', changed);
  };
}

/** The colour scheme of the system, which the theme follows. */
export function useColorScheme() {
  return useSyncExternalStore(onChange, () => (darkScheme().matches ? 'dark' : 'light'));
}
