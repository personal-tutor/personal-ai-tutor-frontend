import { paths } from '@/shared/routing/paths';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';
import styles from './BackToTopics.module.css';

export function BackToTopics() {
  return (
    <Link className={styles.back} to={paths.topics}>
      <ArrowLeft aria-hidden="true" />
      Усі теми
    </Link>
  );
}
