import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import styles from './ExerciseFrame.module.css';
import { useKeys } from './useKeys';

interface ExerciseFrameProps {
  /** The name of the screen, for screen readers. */
  title: string;
  /** Where the close button and Esc lead. */
  closeTo: string;
  position?: { number: number; total: number };
  children: ReactNode;
}

/** The top bar and the column of every exercise, without the navigation of the app. */
export function ExerciseFrame({ title, closeTo, position, children }: ExerciseFrameProps) {
  const navigate = useNavigate();
  // `replace`, so that Back does not open the closed exercise again.
  useKeys({ Escape: () => void navigate(closeTo, { replace: true }) });

  return (
    <div className={styles.frame}>
      <header className={styles.bar}>
        <Link className={styles.close} to={closeTo} replace aria-label="Закрити">
          <X aria-hidden="true" />
        </Link>
        <h1 className={styles.hidden}>{title}</h1>
        {position && (
          <p className={styles.position}>
            {`${String(position.number)} з ${String(position.total)}`}
          </p>
        )}
      </header>
      {position && (
        <div className={styles.track} aria-hidden="true">
          <div
            className={styles.done}
            style={{ width: `${String((position.number / position.total) * 100)}%` }}
          />
        </div>
      )}
      <main className={styles.column}>{children}</main>
    </div>
  );
}
