import { ArchiveListPage } from './ArchiveListPage/ArchiveListPage';
import { BackToTopics } from '../common/BackToTopics/BackToTopics';
import styles from '../common/TopicList.module.css';

export function ArchivePage() {
  return (
    <div className={styles.page}>
      <BackToTopics />
      <p className={styles.note}>Архівовані теми не беруть участі в повторенні.</p>
      <ArchiveListPage after={null} />
    </div>
  );
}
