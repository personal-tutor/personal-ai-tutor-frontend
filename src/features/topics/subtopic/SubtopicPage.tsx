import { ArrowLeft } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery } from 'urql';
import { paths } from '@/shared/routing/paths';
import button from '@/shared/ui/Button.module.css';
import { LoadError } from '@/shared/ui/LoadError/LoadError';
import { Skeleton } from '@/shared/ui/Skeleton/Skeleton';
import { BackToTopics } from '../common/BackToTopics';
import back from '../common/BackLink.module.css';
import { SUBTOPIC_CONTEXT } from '../common/topicCache';
import { SubtopicQuery } from '../common/topicOperations';
import { usePolling } from '../common/usePolling';
import { isGenerating } from './isGenerating';
import { SubtopicChat } from './SubtopicChat/SubtopicChat';
import { SubtopicGeneration } from './SubtopicGeneration/SubtopicGeneration';
import { SubtopicSources } from './SubtopicSources/SubtopicSources';
import styles from './SubtopicPage.module.css';

// The Markdown library is large, and only this page needs it.
const Summary = lazy(() => import('./Summary/Summary'));

export function SubtopicPage() {
  const { subtopicId = '' } = useParams();
  const [{ data, fetching, error, stale }, reexecute] = useQuery({
    query: SubtopicQuery,
    variables: { id: subtopicId },
    context: SUBTOPIC_CONTEXT,
  });
  // While the address changes, urql still holds the previous subtopic.
  const subtopic = data?.subtopic.id === subtopicId ? data.subtopic : undefined;
  const isPolling = subtopic !== undefined && isGenerating(subtopic);
  usePolling(isPolling, fetching, reexecute);
  // While polling, the error stays until an answer comes: it would flicker at each request.
  const loadError =
    error && (isPolling || !fetching) && !stale ? (
      <LoadError
        message="Не вдалося завантажити підтему"
        onRetry={() => {
          reexecute({ requestPolicy: 'network-only' });
        }}
      />
    ) : null;

  if (!subtopic) {
    return (
      <div className={styles.page}>
        <BackToTopics />
        {loadError ?? <Skeleton label="Завантажую підтему…" rows={5} />}
      </div>
    );
  }

  const { topic, summary } = subtopic;
  return (
    <div className={styles.page}>
      <Link className={back.back} to={paths.topic(topic.id)}>
        <ArrowLeft aria-hidden="true" />
        {topic.name}
      </Link>
      {loadError}
      <h2 className={styles.title}>{subtopic.title}</h2>
      <SubtopicGeneration key={subtopic.id} subtopic={subtopic} />
      {summary && (
        // The sources and the button wait for the text, so they do not jump when it comes.
        <Suspense fallback={<Skeleton label="Завантажую конспект…" rows={5} />}>
          <Summary markdown={summary} />
          <SubtopicSources sources={subtopic.sources} />
          <Link
            className={[button.primary, styles.quiz].join(' ')}
            to={paths.quiz(topic.id, subtopic.id)}
            // The quiz closes by going back to this page.
            state={{ from: paths.subtopic(topic.id, subtopic.id) }}
          >
            Пройти квіз
          </Link>
        </Suspense>
      )}
      {/* The chat is about the material, so a subtopic without one has none. */}
      {summary && <SubtopicChat key={`chat-${subtopic.id}`} subtopicId={subtopic.id} />}
    </div>
  );
}
