import { useState } from 'react';
import { useQuery } from 'urql';
import { PageFooter } from '@/features/topics/common/PageFooter';
import { TOPIC_CONTEXT } from '@/features/topics/common/topicCache';
import { TopicCard } from './TopicCard/TopicCard';
import { TopicsQuery } from '@/features/topics/common/topicOperations';
import styles from '@/features/topics/common/TopicList.module.css';

/**
 * One page of topics, and after "Показати ще" the next one. Each page takes its cursor from
 * the one before it, so the pages stay together after a change of the list.
 */
export function TopicsListPage({ after }: { after: string | null }) {
  const [{ data, fetching, error, stale }, reexecute] = useQuery({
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
      <PageFooter
        fetching={fetching}
        failed={Boolean(error) && !stale}
        hasData={Boolean(data)}
        hasNextPage={Boolean(pageInfo?.hasNextPage)}
        nextPage={
          isNextShown && pageInfo?.endCursor ? <TopicsListPage after={pageInfo.endCursor} /> : null
        }
        onRetry={() => {
          reexecute({ requestPolicy: 'network-only' });
        }}
        onMore={() => {
          setNextShown(true);
        }}
      />
    </>
  );
}
