import { useState } from 'react';
import { useQuery } from 'urql';
import { ArchivedTopic } from './ArchivedTopic';
import { PageFooter } from '@/features/topics/common/PageFooter';
import { TOPIC_CONTEXT } from '@/features/topics/common/topicCache';
import { ArchivedTopicsQuery } from '@/features/topics/common/topicOperations';
import styles from '@/features/topics/common/TopicList.module.css';

/** One page of the archive, built the same way as `TopicsListPage`. */
export function ArchiveListPage({ after }: { after: string | null }) {
  const [{ data, fetching, error, stale }, reexecute] = useQuery({
    query: ArchivedTopicsQuery,
    variables: { after },
    context: TOPIC_CONTEXT,
  });
  const [isNextShown, setNextShown] = useState(false);
  const edges = data?.archivedTopics.edges ?? [];
  const pageInfo = data?.archivedTopics.pageInfo;

  return (
    <>
      {after === null && data?.archivedTopics.totalCount === 0 && (
        <p className={styles.empty}>В архіві немає тем</p>
      )}
      {edges.length > 0 && (
        <ul className={styles.list}>
          {edges.map(({ node }) => (
            <ArchivedTopic key={node.id} id={node.id} name={node.name} />
          ))}
        </ul>
      )}
      <PageFooter
        fetching={fetching}
        failed={Boolean(error) && !stale}
        hasData={Boolean(data)}
        hasNextPage={Boolean(pageInfo?.hasNextPage)}
        nextPage={
          isNextShown && pageInfo?.endCursor ? <ArchiveListPage after={pageInfo.endCursor} /> : null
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
