import { useState } from 'react';
import { useKeptQuery } from '@/shared/api/useKeptQuery';
import { ArchivedTopic } from './ArchivedTopic';
import { PageFooter } from './PageFooter';
import { TOPIC_CONTEXT } from './topicCache';
import { ArchivedTopicsQuery } from './topicOperations';
import styles from './TopicList.module.css';

/** One page of the archive, built the same way as `TopicsListPage`. */
export function ArchiveListPage({ after }: { after: string | null }) {
  const [{ data, fetching, error }, reexecute] = useKeptQuery({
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
      {isNextShown && pageInfo?.endCursor ? (
        <ArchiveListPage after={pageInfo.endCursor} />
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
