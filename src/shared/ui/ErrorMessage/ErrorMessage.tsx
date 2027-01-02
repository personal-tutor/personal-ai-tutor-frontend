import type { ComponentPropsWithRef } from 'react';
import styles from './ErrorMessage.module.css';

/** Why an action failed. A screen reader says it when it appears. */
export function ErrorMessage({ className, ...paragraph }: ComponentPropsWithRef<'p'>) {
  return <p {...paragraph} role="alert" className={[styles.message, className].join(' ')} />;
}
