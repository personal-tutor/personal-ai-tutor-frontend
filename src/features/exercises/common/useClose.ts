import type { MouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';

/**
 * Leaves an exercise screen for `closeTo`. When the screen was opened from there, it goes back
 * in history. When not, it replaces the entry, so that Back does not open the exercise again.
 */
export function useClose(closeTo: string) {
  const navigate = useNavigate();
  const state = useLocation().state as { from?: string } | null;
  const canGoBack = state?.from === closeTo;

  function close() {
    void (canGoBack ? navigate(-1) : navigate(closeTo, { replace: true }));
  }

  const linkProps = {
    to: closeTo,
    onClick(event: MouseEvent) {
      // A modified click opens a new tab, as for every link.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
        return;
      }
      event.preventDefault();
      close();
    },
  };

  return { close, linkProps };
}
