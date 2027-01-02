import { ExternalLink } from 'lucide-react';
import type { ShownExerciseFragment } from '@/gql/graphql';
import { webAddress } from '@/shared/web/webAddress';
import styles from './Explanation.module.css';

export function Explanation({ exercise }: { exercise: ShownExerciseFragment }) {
  const address = webAddress(exercise.docUrl);
  return (
    <div className={styles.panel}>
      <h3 className={styles.heading}>Пояснення</h3>
      <p className={styles.text}>{exercise.explanation}</p>
      {address && (
        <a className={styles.link} href={address.href} target="_blank" rel="noreferrer">
          <ExternalLink aria-hidden="true" />
          {address.hostname}
        </a>
      )}
    </div>
  );
}
