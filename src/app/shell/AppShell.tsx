import { paths } from '@/shared/routing/paths';
import { Settings } from 'lucide-react';
import { Link, Outlet, useMatches } from 'react-router';
import styles from './AppShell.module.css';
import { Navigation } from './Navigation/Navigation';

function hasTitle(handle: unknown): handle is { title: string } {
  return (
    typeof handle === 'object' &&
    handle !== null &&
    'title' in handle &&
    typeof handle.title === 'string'
  );
}

export function AppShell() {
  const title = useMatches()
    .map((match) => match.handle)
    .findLast(hasTitle)?.title;

  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#content">
        До змісту
      </a>
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        <Link className={styles.settings} to={paths.settings} aria-label="Налаштування">
          <Settings aria-hidden="true" />
        </Link>
      </header>
      <div className={styles.navigation}>
        <Navigation />
      </div>
      <main id="content" className={styles.content} tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
