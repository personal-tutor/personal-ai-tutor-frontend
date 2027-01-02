import hidden from '@/shared/styles/visuallyHidden.module.css';
import styles from './Skeleton.module.css';

// Blocks in the shape of the content. The label is for screen readers.
export function Skeleton({ label, rows }: { label: string; rows: number }) {
  return (
    <div role="status" className={styles.skeleton}>
      <span className={hidden.visuallyHidden}>{label}</span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className={styles.row} aria-hidden="true" />
      ))}
    </div>
  );
}
