import button from '../Button.module.css';
import styles from './LoadError.module.css';

interface LoadErrorProps {
  message: string;
  /** The retry runs, so another press does nothing. */
  busy?: boolean;
  onRetry: () => void;
}

export function LoadError({ message, busy = false, onRetry }: LoadErrorProps) {
  return (
    <div role="alert" className={styles.panel}>
      <p className={styles.message}>{message}</p>
      <button
        className={button.primary}
        type="button"
        // Not `disabled`, which would drop the focus of a keyboard user.
        aria-disabled={busy}
        onClick={() => {
          if (!busy) {
            onRetry();
          }
        }}
      >
        Спробувати ще раз
      </button>
    </div>
  );
}
