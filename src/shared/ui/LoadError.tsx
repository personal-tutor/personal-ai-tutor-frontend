import button from './Button.module.css';
import styles from './LoadError.module.css';

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className={styles.panel}>
      <p className={styles.message}>{message}</p>
      <button className={button.primary} type="button" onClick={onRetry}>
        Спробувати ще раз
      </button>
    </div>
  );
}
