import { useId } from 'react';
import type { ProgressQuery } from '@/gql/graphql';
import hidden from '@/shared/styles/visuallyHidden.module.css';
import { exercisesWord, repetitionsWord, toLongDay, toShortDay } from './dayWords';
import styles from './WeekChart.module.css';

/** A bar for each day, oldest first, so the last one is today. */
export function WeekChart({ days }: { days: ProgressQuery['progress']['days'] }) {
  const headingId = useId();
  // A day counts different exercises, so the sum counts one again on each day it was answered:
  // these are repetitions, not different exercises.
  const total = days.reduce((sum, day) => sum + day.exerciseCount, 0);
  const most = Math.max(...days.map((day) => day.exerciseCount));

  return (
    <section className={styles.panel} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.heading}>
        За 7 днів: {total} {repetitionsWord(total)}
      </h2>
      <ol className={styles.chart} aria-label="Вправи за кожен день">
        {days.map(({ date, exerciseCount }, index) => {
          const isToday = index === days.length - 1;
          return (
            <li key={date} className={isToday ? styles.today : styles.day}>
              {/* What a screen reader says. The rest of the column is for the eyes. */}
              <span className={hidden.visuallyHidden} data-spoken>
                {toLongDay(date)}
                {isToday && ', сьогодні'}: {exerciseCount} {exercisesWord(exerciseCount)}
              </span>
              <span aria-hidden="true">{exerciseCount}</span>
              <span className={styles.track} aria-hidden="true">
                <span
                  className={styles.bar}
                  style={{ height: `${String((exerciseCount / most) * 100)}%` }}
                />
              </span>
              <span className={styles.weekday} aria-hidden="true">
                {toShortDay(date)}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
