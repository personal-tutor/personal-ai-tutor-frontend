import { paths } from '@/shared/routing/paths';
import { Link, useParams } from 'react-router';
import { useKeptQuery } from '@/shared/api/useKeptQuery';
import button from '@/shared/ui/Button.module.css';
import { LoadError } from '@/shared/ui/LoadError';
import { Skeleton } from '@/shared/ui/Skeleton';
import { BackToTopics } from './BackToTopics';
import { SubtopicRow } from './SubtopicRow';
import { TOPIC_CONTEXT } from './topicCache';
import { TopicMenu } from './TopicMenu';
import { TopicQuery } from './topicOperations';
import styles from './TopicPage.module.css';

export function TopicPage() {
  const { topicId = '' } = useParams();
  const [{ data, fetching, error }, reexecute] = useKeptQuery({
    query: TopicQuery,
    variables: { id: topicId },
    context: TOPIC_CONTEXT,
  });
  // While the address changes, urql still holds the previous topic.
  const topic = data?.topic.id === topicId ? data.topic : undefined;
  const loadError =
    error && !fetching ? (
      <LoadError
        message="Не вдалося завантажити тему"
        onRetry={() => {
          reexecute({ requestPolicy: 'network-only' });
        }}
      />
    ) : null;

  if (!topic) {
    return (
      <div className={styles.page}>
        <BackToTopics />
        {loadError ?? <Skeleton label="Завантажую тему…" rows={5} />}
      </div>
    );
  }

  const { nextSubtopic } = topic;
  return (
    <div className={styles.page}>
      <BackToTopics />
      {loadError}
      <div className={styles.head}>
        <h2 className={styles.name}>{topic.name}</h2>
        <TopicMenu
          key={topic.id}
          id={topic.id}
          name={topic.name}
          isArchived={topic.status === 'ARCHIVED'}
        />
      </div>
      <p className={styles.progress}>
        Пройдено {`${String(topic.passedSubtopicCount)} з ${String(topic.subtopicCount)}`}
      </p>
      {topic.sections.length === 0 && <p>У плані ще немає підтем</p>}
      {topic.sections.map((section) => (
        <section key={section.id}>
          <h3 className={styles.section}>{section.title}</h3>
          <ul className={styles.list}>
            {section.subtopics.map((subtopic) => (
              <SubtopicRow
                key={subtopic.id}
                topicId={topic.id}
                subtopic={subtopic}
                isNext={subtopic.id === nextSubtopic?.id}
              />
            ))}
          </ul>
        </section>
      ))}
      {nextSubtopic && (
        <Link
          className={[button.primary, styles.study].join(' ')}
          to={paths.subtopic(topic.id, nextSubtopic.id)}
        >
          Вчити: {nextSubtopic.title}
        </Link>
      )}
    </div>
  );
}
