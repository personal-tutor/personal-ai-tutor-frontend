import { paths } from '@/shared/routing/paths';
import { Archive, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { useKeptQuery } from '@/shared/api/useKeptQuery';
import button from '@/shared/ui/Button.module.css';
import { TOPIC_CONTEXT } from './topicCache';
import { ArchivedTopicsQuery } from './topicOperations';
import styles from './TopicList.module.css';
import { TopicsListPage } from './TopicsListPage';

export function TopicsPage() {
  // The first page of the archive, only for the number of topics in it.
  const [{ data: archive }] = useKeptQuery({
    query: ArchivedTopicsQuery,
    variables: { after: null },
    context: TOPIC_CONTEXT,
  });

  return (
    <div className={styles.page}>
      <TopicsListPage after={null} />
      <Link className={styles.archiveLink} to={paths.topicArchive}>
        <Archive aria-hidden="true" />
        {/* The number is left out when it is not known. The archive page shows the error. */}
        {archive ? `Архів тем (${String(archive.archivedTopics.totalCount)})` : 'Архів тем'}
      </Link>
      <Link className={button.primary} to={paths.newTopic}>
        <Plus aria-hidden="true" />
        Нова тема
      </Link>
    </div>
  );
}
