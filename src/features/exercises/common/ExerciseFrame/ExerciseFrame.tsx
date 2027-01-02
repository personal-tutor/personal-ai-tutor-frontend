import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import styles from './ExerciseFrame.module.css';
import { useClose } from '../useClose';
import { useKeys } from '../useKeys';

interface ExerciseFrameProps {
  /** The name of the screen, for screen readers. */
  title: string;
  /** Where the close button and Esc lead. */
  closeTo: string;
  position?: { number: number; total: number };
  /** Buttons for the shown exercise, at the end of the top bar. */
  actions?: ReactNode;
  children: ReactNode;
}

/** The top bar and the column of every exercise, without the navigation of the app. */
export function ExerciseFrame({ title, closeTo, position, actions, children }: ExerciseFrameProps) {
  const { close, linkProps } = useClose(closeTo);
  useKeys({ Escape: close });

  return (
    <div className={styles.frame}>
      <header className={styles.bar}>
        <Link className={styles.close} {...linkProps} aria-label="Закрити">
          <X aria-hidden="true" />
        </Link>
        <h1 className={styles.hidden}>{title}</h1>
        {position && (
          <p className={styles.position}>
            {`${String(position.number)} з ${String(position.total)}`}
          </p>
        )}
        {actions && <div className={styles.barActions}>{actions}</div>}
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
