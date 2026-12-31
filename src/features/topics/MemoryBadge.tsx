import { CircleAlert, CircleCheck, Circle, Clock } from 'lucide-react';
import type { MemoryState } from '@/gql/graphql';
import styles from './MemoryBadge.module.css';

// Icon, word and colour together: the state is never shown by colour only.
const STATES = {
  LEARNED: { word: 'Засвоєно', icon: CircleCheck, className: styles.learned },
  FADING: { word: 'Забувається', icon: Clock, className: styles.fading },
  GAP: { word: 'Прогалина', icon: CircleAlert, className: styles.gap },
};

const NOTHING_YET = { word: 'Ще нічого повторювати', icon: Circle, className: styles.none };

export function MemoryBadge({ state }: { state: MemoryState | null | undefined }) {
  const { word, icon: Icon, className } = state ? STATES[state] : NOTHING_YET;
  return (
    <span className={[styles.badge, className].join(' ')}>
      <Icon className={styles.icon} aria-hidden="true" />
      {word}
    </span>
  );
}
