import { paths } from '@/shared/routing/paths';
import { Settings } from 'lucide-react';
import { NavLink } from 'react-router';
import styles from './Navigation.module.css';
import { sections } from '../../sections';

export function Navigation() {
  return (
    <nav aria-label="Розділи">
      <ul className={styles.list}>
        {sections.map(({ path, label, icon: Icon }) => (
          <li key={path}>
            <NavLink className={styles.link} to={path} end={path === paths.today}>
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          </li>
        ))}
        {/* On a phone settings open from the top bar, so CSS hides this item there. */}
        <li className={styles.settings}>
          <NavLink className={styles.link} to={paths.settings}>
            <Settings aria-hidden="true" />
            <span>Налаштування</span>
          </NavLink>
        </li>
      </ul>
    </nav>
  );
}
