import { paths } from '@/shared/routing/paths';
import { ArrowRight, Circle, CircleCheck, CircleDot, Clock, LoaderCircle } from 'lucide-react';
import { Link } from 'react-router';
import type { SubtopicState } from '@/gql/graphql';
import styles from './SubtopicRow.module.css';

const STATES: Record<SubtopicState, { word: string; icon: typeof Circle; className?: string }> = {
  NOT_STARTED: { word: 'Не почато', icon: Circle },
  GENERATING: { word: 'Генерується', icon: LoaderCircle },
  READY: { word: 'Готово', icon: CircleDot },
  PASSED: { word: 'Засвоєно', icon: CircleCheck, className: styles.learned },
  FADING: { word: 'Забувається', icon: Clock, className: styles.fading },
};

interface SubtopicRowProps {
  topicId: string;
  subtopic: { id: string; title: string; state: SubtopicState };
  isNext: boolean;
}

export function SubtopicRow({ topicId, subtopic, isNext }: SubtopicRowProps) {
  const { word, icon: Icon, className = '' } = STATES[subtopic.state];
  return (
    <li>
      <Link
        className={[styles.row, isNext && styles.next].filter(Boolean).join(' ')}
        to={paths.subtopic(topicId, subtopic.id)}
      >
        <span className={styles.title}>{subtopic.title}</span>
        <span className={[styles.state, className].join(' ')}>
          <Icon className={styles.icon} aria-hidden="true" />
          {word}
        </span>
        {isNext && (
          <span className={styles.nextMark}>
            <ArrowRight className={styles.icon} aria-hidden="true" />
            Далі
          </span>
        )}
      </Link>
    </li>
  );
}
