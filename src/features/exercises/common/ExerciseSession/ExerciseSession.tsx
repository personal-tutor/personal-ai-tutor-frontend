import { ErrorMessage } from '@/shared/ui/ErrorMessage/ErrorMessage';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { ShownExerciseFragment } from '@/gql/graphql';
import button from '@/shared/ui/Button.module.css';
import { CardExercise } from './CardExercise/CardExercise';
import { ExerciseActions, type PendingChange } from './ExerciseActions/ExerciseActions';
import { ExerciseFrame } from '../ExerciseFrame/ExerciseFrame';
import { QuizExercise } from './QuizExercise/QuizExercise';
import type { ExerciseResult } from './exerciseResult';
import { useClose } from '../useClose';
import styles from './ExerciseSession.module.css';

interface ExerciseSessionProps {
  title: string;
  closeTo: string;
  /** Read once: the exercises of a session do not change while it runs. */
  exercises: ShownExerciseFragment[];
  emptyText: string;
  /** What to show after the last exercise, instead of the plain end. */
  renderEnd?: (results: ExerciseResult[]) => ReactNode;
}

const PENDING_TEXTS: Record<PendingChange, string> = {
  edit: 'Зберігаю зміни…',
  delete: 'Видаляю вправу…',
  regenerate: 'Перегенеровую вправу…',
};

/** An answer is kept after an edit only when this stays the same. */
const optionsOf = ({ options }: ShownExerciseFragment) =>
  JSON.stringify(options.map(({ id, text, isCorrect }) => [id, text, isCorrect]));

/** The exercises one after another. The user moves on, never the screen. */
export function ExerciseSession(props: ExerciseSessionProps) {
  const { title, closeTo, exercises, emptyText, renderEnd } = props;
  const [queue, setQueue] = useState(exercises);
  const [index, setIndex] = useState(0);
  // Grows when the same exercise must be shown from the start.
  const [showing, setShowing] = useState(0);
  const [notice, setNotice] = useState<string>();
  // Kept with its exercise: a request can fail after the user moved on.
  const [failure, setFailure] = useState<{ id: string; message: string }>();
  const [pending, setPending] = useState<PendingChange>();
  const [isSending, setSending] = useState(false);
  // By exercise ID: one that is shown again stays one exercise of the result.
  const [results, setResults] = useState<Partial<Record<string, ExerciseResult>>>({});
  const exercise = queue[index];

  function next() {
    setNotice(undefined);
    setIndex(index + 1);
  }

  // All changes go by the ID: they may come after a request.
  function update(id: string, change: Partial<ShownExerciseFragment>) {
    setQueue((items) => items.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }

  function record({ id, subtopic }: ShownExerciseFragment, isCorrect: boolean) {
    setResults((all) => ({
      ...all,
      // A mistake stays one, also when the changed exercise is then answered well.
      [id]: { subtopic, isCorrect: isCorrect && (all[id]?.isCorrect ?? true) },
    }));
  }

  function remove(id: string) {
    setNotice(undefined);
    setQueue((items) => items.filter((item) => item.id !== id));
  }

  function showAgain(next: ShownExerciseFragment) {
    setNotice(undefined);
    update(next.id, next);
    setShowing((count) => count + 1);
  }

  function replace(id: string, current: ShownExerciseFragment | undefined, message: string) {
    if (current) {
      showAgain(current);
    } else {
      remove(id);
    }
    setNotice(message);
  }

  const Exercise = exercise?.shownAs === 'CARD' ? CardExercise : QuizExercise;
  // A changed exercise is shown from the start.
  const key = exercise && `${exercise.id} ${String(showing)}`;
  return (
    <ExerciseFrame
      title={title}
      closeTo={closeTo}
      position={exercise && { number: index + 1, total: queue.length }}
      actions={
        exercise && (
          <ExerciseActions
            key={key}
            exercise={exercise}
            pending={pending}
            isSending={isSending}
            onPendingChange={setPending}
            onFailure={(message) => {
              setFailure(message ? { id: exercise.id, message } : undefined);
            }}
            onSavedChange={(isSaved) => {
              update(exercise.id, { isSaved });
            }}
            onEdited={(edited) => {
              setNotice(undefined);
              if (optionsOf(edited) === optionsOf(exercise)) {
                update(edited.id, edited);
              } else {
                showAgain(edited);
              }
            }}
            onRegenerated={showAgain}
            onDeleted={() => {
              remove(exercise.id);
            }}
            onReplaced={(current, message) => {
              replace(exercise.id, current, message);
            }}
          />
        )
      }
    >
      {notice && (
        <p role="alert" className={styles.notice}>
          {notice}
        </p>
      )}
      {failure && failure.id === exercise?.id && <ErrorMessage>{failure.message}</ErrorMessage>}
      {pending && (
        <p role="status" className={styles.notice}>
          {PENDING_TEXTS[pending]}
        </p>
      )}
      {exercise ? (
        <Exercise
          key={key}
          exercise={exercise}
          isLocked={pending !== undefined}
          onNext={next}
          onSendingChange={setSending}
          onAttemptSaved={(version, isCorrect) => {
            update(exercise.id, { version, isAnswered: true });
            record(exercise, isCorrect);
          }}
          onReplaced={(current) => {
            replace(
              exercise.id,
              current,
              current
                ? 'Вправа змінилася, відповідь не збережено. Показано поточну версію.'
                : 'Вправу видалено, відповідь не збережено.',
            );
          }}
        />
      ) : renderEnd && exercises.length > 0 ? (
        renderEnd(Object.values(results).filter((result) => result !== undefined))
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
