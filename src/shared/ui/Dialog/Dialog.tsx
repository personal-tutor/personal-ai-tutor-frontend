import { ArrowLeft, X } from 'lucide-react';
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import styles from './Dialog.module.css';
import menu from '../Menu.module.css';

/**
 * `sheet` sits at the bottom of a phone screen, `screen` covers it and has a back button.
 * `panel` is a high sheet with a close button, whose content scrolls by itself. That button is
 * only an icon, so it needs a name.
 */
type Variant =
  | { variant?: 'center' | 'sheet' | 'screen'; closeLabel?: never }
  | { variant: 'panel'; closeLabel: string };

type DialogProps = Variant & {
  title: string;
  onClose: () => void;
  children: ReactNode;
};

// A native modal dialog: the browser keeps the focus inside, closes it on Esc and then
// gives the focus back. The parent shows it by rendering it.
export function Dialog({ title, variant = 'center', closeLabel, onClose, children }: DialogProps) {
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
      {variant === 'screen' ? (
        <div className={styles.header}>
          <button className={menu.trigger} type="button" aria-label="Назад" onClick={onClose}>
            <ArrowLeft aria-hidden="true" />
          </button>
          <h2 id={titleId} className={styles.heading}>
            {title}
          </h2>
        </div>
      ) : variant === 'panel' ? (
        <div className={styles.panelHeader}>
          <h2 id={titleId} className={styles.heading}>
            {title}
          </h2>
          <button className={menu.trigger} type="button" aria-label={closeLabel} onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </div>
      ) : (
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
      )}
      {children}
    </dialog>
  );
}
