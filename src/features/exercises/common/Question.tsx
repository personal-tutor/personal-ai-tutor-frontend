import { useEffect, useRef } from 'react';
import type { ShownExerciseFragment } from '@/gql/graphql';
import styles from './Question.module.css';

export function Question({ exercise }: { exercise: ShownExerciseFragment }) {
  const ref = useRef<HTMLHeadingElement>(null);
  // Each new exercise starts here, for the keyboard and for a screen reader.
  useEffect(() => {
    ref.current?.focus();
  }, []);

  const { subtopic } = exercise;
  return (
    <div className={styles.question}>
      <p className={styles.subtopic}>
        {subtopic.topic.name}: {subtopic.title}
      </p>
      <h2 ref={ref} className={styles.text} tabIndex={-1}>
        {exercise.question}
      </h2>
    </div>
  );
}
