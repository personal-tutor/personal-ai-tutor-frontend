import { useQuery } from 'urql';
import { Link } from 'react-router';
import { paths } from '@/shared/routing/paths';
import button from '@/shared/ui/Button.module.css';
import { LoadError } from '@/shared/ui/LoadError/LoadError';
import { Skeleton } from '@/shared/ui/Skeleton/Skeleton';
import styles from './ProgressPage.module.css';
import { ProgressQuery } from './progressQuery';
import { TopicGroup } from './TopicGroup/TopicGroup';
import { WeekChart } from './WeekChart/WeekChart';

// A change of a topic asks again, and so does each visit: answers change the progress too.
const PROGRESS_CONTEXT = {
  additionalTypenames: ['Topic'],
  requestPolicy: 'cache-and-network' as const,
};

export function ProgressPage() {
  const [{ data, fetching, error, stale }, reexecute] = useQuery({
    query: ProgressQuery,
    context: PROGRESS_CONTEXT,
  });
  const loadError =
    error && !fetching && !stale ? (
      <LoadError
        message="Не вдалося завантажити прогрес"
        onRetry={() => {
          reexecute({ requestPolicy: 'network-only' });
        }}
      />
    ) : null;

  if (!data) {
    return loadError ?? <Skeleton label="Завантажую прогрес…" rows={4} />;
  }

  const { days, learnedTopics, fadingTopics, gapTopics } = data.progress;
  const hasAttempts = days.some((day) => day.exerciseCount > 0);
  const hasTopics = learnedTopics.length + fadingTopics.length + gapTopics.length > 0;

  return (
    <div className={styles.page}>
      {loadError}
      <div className={hasTopics ? styles.columns : undefined}>
        {hasAttempts ? (
          <WeekChart days={days} />
        ) : (
          <div className={styles.empty}>
            <h2 className={styles.emptyTitle}>За останні 7 днів повторень немає</h2>
            <p className={styles.emptyText}>Відкрийте тему й пройдіть квіз у підтемі.</p>
            <Link className={button.primary} to={paths.topics}>
              До тем
            </Link>
          </div>
        )}
        {hasTopics && (
          <div className={styles.groups}>
            <TopicGroup state="LEARNED" topics={learnedTopics} />
            <TopicGroup state="FADING" topics={fadingTopics} />
            <TopicGroup state="GAP" topics={gapTopics} />
          </div>
        )}
      </div>
    </div>
  );
}
