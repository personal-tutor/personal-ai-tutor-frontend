import { NavLink } from 'react-router';
import styles from './Navigation.module.css';
import { sections } from './sections';

export function Navigation() {
  return (
    <nav aria-label="Розділи">
      <ul className={styles.list}>
        {sections.map(({ path, label, icon: Icon }) => (
          <li key={path}>
            <NavLink className={styles.link} to={path} end={path === '/'}>
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
