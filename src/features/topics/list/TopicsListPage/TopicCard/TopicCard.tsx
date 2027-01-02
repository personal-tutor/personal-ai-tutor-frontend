import { paths } from '@/shared/routing/paths';
import { Link } from 'react-router';
import { useFragment, type FragmentType } from '@/gql';
import type { TopicStatus } from '@/gql/graphql';
import { MemoryBadge } from '@/shared/ui/MemoryBadge/MemoryBadge';
import { TopicCardFragment } from '@/features/topics/common/topicOperations';
import styles from '@/features/topics/common/TopicList.module.css';

const STATUS_WORDS: Record<TopicStatus, string> = {
  APPROVED: 'вивчається',
  DRAFT: 'чернетка: план ще не затверджено',
  GENERATING: 'генерується',
  ARCHIVED: 'в архіві',
};

export function TopicCard({ topic }: { topic: FragmentType<typeof TopicCardFragment> }) {
  const { id, name, status, memoryState, passedSubtopicCount, subtopicCount } = useFragment(
    TopicCardFragment,
    topic,
  );
  return (
    <li className={styles.card}>
      <div className={styles.cardHead}>
        <h2 className={styles.name}>
          {/* The link covers the whole card, see the CSS. */}
          <Link className={styles.link} to={paths.topic(id)}>
            {name}
          </Link>
        </h2>
        <MemoryBadge state={memoryState} />
      </div>
      <p className={styles.details}>
        <span>пройдено {`${String(passedSubtopicCount)} з ${String(subtopicCount)}`}</span>
        <span>{STATUS_WORDS[status]}</span>
      </p>
      <progress
        className={styles.progress}
        aria-label="Прогрес"
        value={passedSubtopicCount}
        // A topic without subtopics must show an empty bar, and 0 is not a valid maximum.
        max={subtopicCount || 1}
      />
    </li>
  );
}
