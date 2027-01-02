import { ChevronRight, CircleCheck, FolderOpen, Plus } from 'lucide-react';
import { useId } from 'react';
import { Link } from 'react-router';
import { useQuery } from 'urql';
import type { TodayQuery as TodayData } from '@/gql/graphql';
import { paths } from '@/shared/routing/paths';
import button from '@/shared/ui/Button.module.css';
import { LoadError } from '@/shared/ui/LoadError/LoadError';
import { Skeleton } from '@/shared/ui/Skeleton/Skeleton';
import { expectedTime } from './expectedTime';
import styles from './TodayPage.module.css';
import { TodayQuery } from './todayQuery';

// A visit asks again: a repetition or a new topic changes what is to do today.
const TODAY_CONTEXT = { requestPolicy: 'cache-and-network' as const };

export function TodayPage() {
  const [{ data, fetching, error, stale }, reexecute] = useQuery({
    query: TodayQuery,
    context: TODAY_CONTEXT,
  });
  const loadError =
    error && !fetching && !stale ? (
      <LoadError
        message="Не вдалося завантажити план на сьогодні"
        onRetry={() => {
          reexecute({ requestPolicy: 'network-only' });
        }}
      />
    ) : null;

  if (!data) {
    return loadError ?? <Skeleton label="Завантажую…" rows={2} />;
  }
  return (
    <div className={styles.page}>
      {loadError}
      <ToDo data={data} />
    </div>
  );
}

function ToDo({ data: { today, topics } }: { data: TodayData }) {
  const timeId = useId();
  const due = today.exercises.length;
  const next = today.nextSubtopic;

  if (due === 0 && !next && topics.totalCount === 0) {
    return (
      <div className={styles.message}>
        <FolderOpen className={styles.icon} aria-hidden="true" />
        <h2 className={styles.title}>Додайте першу тему</h2>
        <p className={styles.note}>
          Назвіть, що хочете вивчити. Джерела й план застосунок запропонує сам.
        </p>
        <Link className={button.primary} to={paths.newTopic}>
          <Plus aria-hidden="true" />
          Нова тема
        </Link>
      </div>
    );
  }
  return (
    <>
      {due > 0 ? (
        <div className={styles.repeat}>
          <Link className={button.primary} to={paths.repeat} aria-describedby={timeId}>
            Повторити ({due})
          </Link>
          <p id={timeId} className={styles.note}>
            {expectedTime(due)}
          </p>
        </div>
      ) : (
        <div className={styles.message}>
          <CircleCheck className={styles.icon} aria-hidden="true" />
          <h2 className={styles.title}>На сьогодні все</h2>
        </div>
      )}
      {next && (
        <section className={styles.next}>
          <h2 className={styles.label}>Далі вивчати</h2>
          <Link className={styles.row} to={paths.subtopic(next.topic.id, next.id)}>
            <span>
              <span className={styles.topic}>{next.topic.name}</span>
              <span className={styles.subtopic}>{next.title}</span>
            </span>
            <ChevronRight aria-hidden="true" />
          </Link>
        </section>
      )}
    </>
  );
}
