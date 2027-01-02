import { useEffect, useEffectEvent } from 'react';

/** Keys of the whole screen. The names are those of `KeyboardEvent.key`. */
export function useKeys(actions: Partial<Record<string, () => void>>) {
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const { key, target } = event;
    if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    // A dialog has its own keys, also when the focus fell out of it to the page.
    if (document.querySelector('dialog[open]')) {
      return;
    }
    // Enter or Space on a button or a link presses it.
    const pressesTarget = key === 'Enter' || key === ' ';
    if (pressesTarget && target instanceof Element && target.closest('button, a')) {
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
