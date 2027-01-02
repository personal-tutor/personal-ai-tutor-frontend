import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { ShownExerciseFragment } from '@/gql/graphql';
import button from '@/shared/ui/Button.module.css';
import { CardExercise } from './CardExercise';
import { ExerciseFrame } from './ExerciseFrame';
import { QuizExercise } from './QuizExercise';
import { useClose } from './useClose';
import styles from './ExerciseSession.module.css';

interface ExerciseSessionProps {
  title: string;
  closeTo: string;
  /** Read once: the exercises of a session do not change while it runs. */
  exercises: ShownExerciseFragment[];
  emptyText: string;
}

/** The exercises one after another. The user moves on, never the screen. */
export function ExerciseSession({ title, closeTo, exercises, emptyText }: ExerciseSessionProps) {
  const [queue, setQueue] = useState(exercises);
  const [index, setIndex] = useState(0);
  const [notice, setNotice] = useState<string>();
  const exercise = queue[index];

  function next() {
    setNotice(undefined);
    setIndex(index + 1);
  }

  function replace(current: ShownExerciseFragment | undefined) {
    setNotice(
      current
        ? 'Вправа змінилася, відповідь не збережено. Показано поточну версію.'
        : 'Вправу видалено, відповідь не збережено.',
    );
    setQueue(
      current
        ? queue.map((item, at) => (at === index ? current : item))
        : queue.filter((_, at) => at !== index),
    );
  }

  const Exercise = exercise?.shownAs === 'CARD' ? CardExercise : QuizExercise;
  return (
    <ExerciseFrame
      title={title}
      closeTo={closeTo}
      position={exercise && { number: index + 1, total: queue.length }}
    >
      {notice && (
        <p role="alert" className={styles.notice}>
          {notice}
        </p>
      )}
      {exercise ? (
        <Exercise
          // A changed exercise is shown from the start.
          key={`${exercise.id} ${String(exercise.version)}`}
          exercise={exercise}
          onNext={next}
          onReplaced={replace}
        />
      ) : (
        <SessionEnd
          // The first list: deleted exercises leave the queue.
          text={exercises.length > 0 ? 'Вправи закінчилися' : emptyText}
          closeTo={closeTo}
        />
      )}
    </ExerciseFrame>
  );
}

function SessionEnd({ text, closeTo }: { text: string; closeTo: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const { linkProps } = useClose(closeTo);
  useEffect(() => {
    ref.current?.focus();
  }, []);

  return (
    <div className={styles.end}>
      <h2 className={styles.endText}>{text}</h2>
      <Link ref={ref} className={button.primary} {...linkProps}>
        Готово
      </Link>
    </div>
  );
}
