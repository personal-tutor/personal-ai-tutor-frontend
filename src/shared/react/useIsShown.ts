import { useEffect, useRef } from 'react';

/** For a change that takes seconds: the user may be on another screen when it ends. */
export function useIsShown() {
  const isShown = useRef(false);
  useEffect(() => {
    isShown.current = true;
    return () => {
      isShown.current = false;
    };
  }, []);
  return isShown;
}
