import { paths } from '@/shared/routing/paths';
import { Link, useParams } from 'react-router';
import { useQuery } from 'urql';
import button from '@/shared/ui/Button.module.css';
import { LoadError } from '@/shared/ui/LoadError/LoadError';
import { Skeleton } from '@/shared/ui/Skeleton/Skeleton';
import { BackToTopics } from '../common/BackToTopics/BackToTopics';
import { GenerationStatus } from './GenerationStatus/GenerationStatus';
import { PlanApproval } from './PlanApproval/PlanApproval';
import { SubtopicRow } from './SubtopicRow/SubtopicRow';
import { TOPIC_CONTEXT } from '../common/topicCache';
import { TopicMenu } from './TopicMenu/TopicMenu';
import { TopicQuery } from '../common/topicOperations';
import { usePolling } from '../common/usePolling';
import styles from './TopicPage.module.css';

export function TopicPage() {
  const { topicId = '' } = useParams();
  const [{ data, fetching, error, stale }, reexecute] = useQuery({
    query: TopicQuery,
    variables: { id: topicId },
    context: TOPIC_CONTEXT,
  });
  // While the address changes, urql still holds the previous topic.
  const topic = data?.topic.id === topicId ? data.topic : undefined;
  const isPolling = topic?.status === 'GENERATING' && !topic.generation?.errorCode;
  usePolling(isPolling, fetching, reexecute);
  // While polling, the error stays until an answer comes: it would flicker at each request.
  const loadError =
    error && (isPolling || !fetching) && !stale ? (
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
  const head = (
    <>
      <BackToTopics />
      {loadError}
      <div className={styles.head}>
        <h2 className={styles.name}>{topic.name}</h2>
        <TopicMenu
          key={topic.id}
          id={topic.id}
          name={topic.name}
          isArchived={topic.status === 'ARCHIVED'}
          // A new topic has its plan on this screen already, or has none yet.
          canEditPlan={topic.status !== 'GENERATING' && topic.status !== 'DRAFT'}
        />
      </div>
    </>
  );

  if (topic.status === 'GENERATING') {
    return (
      <div className={styles.page}>
        {head}
        <GenerationStatus key={topic.id} topicId={topic.id} generation={topic.generation} />
      </div>
    );
  }
  if (topic.status === 'DRAFT') {
    return (
      <div className={styles.page}>
        {head}
        <PlanApproval key={topic.id} topic={topic} />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {head}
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
