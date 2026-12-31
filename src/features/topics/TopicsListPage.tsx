import { useState } from 'react';
import { useKeptQuery } from '@/shared/api/useKeptQuery';
import { PageFooter } from './PageFooter';
import { TOPIC_CONTEXT } from './topicCache';
import { TopicCard } from './TopicCard';
import { TopicsQuery } from './topicOperations';
import styles from './TopicList.module.css';

/**
 * One page of topics, and after "Показати ще" the next one. Each page takes its cursor from
 * the one before it, so the pages stay together after a change of the list.
 */
export function TopicsListPage({ after }: { after: string | null }) {
  const [{ data, fetching, error }, reexecute] = useKeptQuery({
    query: TopicsQuery,
    variables: { after },
    context: TOPIC_CONTEXT,
  });
  const [isNextShown, setNextShown] = useState(false);
  const edges = data?.topics.edges ?? [];
  const pageInfo = data?.topics.pageInfo;

  return (
    <>
      {after === null && data?.topics.totalCount === 0 && (
        <p className={styles.empty}>Додайте першу тему</p>
      )}
      {edges.length > 0 && (
        <ul className={styles.list}>
          {edges.map(({ node }) => (
            <TopicCard key={node.id} topic={node} />
          ))}
        </ul>
      )}
      {isNextShown && pageInfo?.endCursor ? (
        <TopicsListPage after={pageInfo.endCursor} />
      ) : (
        <PageFooter
          fetching={fetching}
          failed={Boolean(error)}
          hasData={Boolean(data)}
          hasNextPage={Boolean(pageInfo?.hasNextPage)}
          onRetry={() => {
            reexecute({ requestPolicy: 'network-only' });
          }}
          onMore={() => {
            setNextShown(true);
          }}
        />
      )}
    </>
  );
}
