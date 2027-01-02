import { ChevronRight } from 'lucide-react';
import { useId } from 'react';
import { Link } from 'react-router';
import type { MemoryState, ProgressQuery } from '@/gql/graphql';
import { paths } from '@/shared/routing/paths';
import { MemoryBadge } from '@/shared/ui/MemoryBadge/MemoryBadge';
import styles from './TopicGroup.module.css';

interface TopicGroupProps {
  state: MemoryState;
  topics: ProgressQuery['progress']['learnedTopics'];
}

/** The topics of one memory state. A state without topics is left out. */
export function TopicGroup({ state, topics }: TopicGroupProps) {
  const headingId = useId();
  if (topics.length === 0) {
    return null;
  }
  return (
    <section className={styles.group} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.heading}>
        <MemoryBadge state={state} />
      </h2>
      <ul className={styles.list}>
        {topics.map(({ id, name }) => (
          <li key={id}>
            <Link className={styles.link} to={paths.topic(id)}>
              <span className={styles.name}>{name}</span>
              <ChevronRight className={styles.icon} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
