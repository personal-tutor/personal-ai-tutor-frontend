import { useEffect, useEffectEvent } from 'react';

/** Keys of the whole screen. The names are those of `KeyboardEvent.key`. */
export function useKeys(actions: Partial<Record<string, () => void>>) {
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const { key, target } = event;
    if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    // A dialog has its own keys, and Enter or Space on a button or a link presses it.
    const pressesTarget = key === 'Enter' || key === ' ';
    const own = pressesTarget ? 'dialog, button, a' : 'dialog';
    if (target instanceof Element && target.closest(own)) {
      return;
    }
    const action = actions[key];
    if (action) {
      event.preventDefault();
      action();
    }
  });

  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, []);
}
