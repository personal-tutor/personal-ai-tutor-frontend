import { useId } from 'react';
import type { SubtopicQuery } from '@/gql/graphql';
import { webAddress } from '@/shared/web/webAddress';
import { sourceName } from '@/features/topics/common/sources';
import styles from './SubtopicSources.module.css';

export function SubtopicSources({ sources }: { sources: SubtopicQuery['subtopic']['sources'] }) {
  const headingId = useId();
  if (sources.length === 0) {
    return null;
  }
  return (
    <section>
      <h3 id={headingId} className={styles.heading}>
        Джерела
      </h3>
      <ul className={styles.list} aria-labelledby={headingId}>
        {sources.map((source) => {
          const address = webAddress(source.url);
          return (
            <li key={source.id} className={styles.source}>
              {address ? (
                <a className={styles.link} href={address.href} target="_blank" rel="noreferrer">
                  {sourceName(source)}
                </a>
              ) : (
                sourceName(source)
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
