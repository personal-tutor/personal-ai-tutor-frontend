import { ArchiveListPage } from './ArchiveListPage';
import { BackToTopics } from './BackToTopics';
import styles from './TopicList.module.css';

export function ArchivePage() {
  return (
    <div className={styles.page}>
      <BackToTopics />
      <p className={styles.note}>Архівовані теми не беруть участі в повторенні.</p>
      <ArchiveListPage after={null} />
    </div>
  );
}
