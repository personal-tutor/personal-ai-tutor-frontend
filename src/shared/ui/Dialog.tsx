import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import styles from './Dialog.module.css';

interface DialogProps {
  title: string;
  /** `sheet` sits at the bottom of a phone screen. */
  variant?: 'center' | 'sheet';
  onClose: () => void;
  children: ReactNode;
}

// A native modal dialog: the browser keeps the focus inside, closes it on Esc and then
// gives the focus back. The parent shows it by rendering it.
export function Dialog({ title, variant = 'center', onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // A layout effect: it closes the dialog while it is still on the page, so the focus goes back.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={styles[variant]}
      aria-labelledby={titleId}
      onClose={(event) => {
        // StrictMode closes and opens the dialog again, and the late event must not close it.
        if (!event.currentTarget.open) {
          onClose();
        }
      }}
    >
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      {children}
    </dialog>
  );
}
