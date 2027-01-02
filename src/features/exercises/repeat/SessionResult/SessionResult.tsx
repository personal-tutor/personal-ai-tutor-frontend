import { CircleCheck, Clock } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useQuery } from 'urql';
import button from '@/shared/ui/Button.module.css';
import { LoadError } from '@/shared/ui/LoadError/LoadError';
import { Skeleton } from '@/shared/ui/Skeleton/Skeleton';
import type { ExerciseResult } from '@/features/exercises/common/ExerciseSession/exerciseResult';
import { useClose } from '@/features/exercises/common/useClose';
import { useKeys } from '@/features/exercises/common/useKeys';
import { DueExercisesQuery } from './dueExercisesQuery';
import styles from './SessionResult.module.css';

interface SessionResultProps {
  /** The answers of this run. */
  results: ExerciseResult[];
  closeTo: string;
  /** Starts the next exercises that are due. */
  onMore: () => void;
}

const plural = new Intl.PluralRules('uk');

function counted(count: number, one: string, few: string, many: string) {
  const form = plural.select(count);
  return `${String(count)} ${form === 'one' ? one : form === 'few' ? few : many}`;
}

/** Each subtopic once, with the number of its wrong answers. */
function bySubtopic(results: ExerciseResult[]) {
  const subtopics = new Map<string, { id: string; title: string; mistakes: number }>();
  for (const { subtopic, isCorrect } of results) {
    const { id, title } = subtopic;
    const mistakes = (subtopics.get(id)?.mistakes ?? 0) + (isCorrect ? 0 : 1);
    subtopics.set(id, { id, title, mistakes });
  }
  return [...subtopics.values()];
}

export function SessionResult({ results, closeTo, onMore }: SessionResultProps) {
  const [{ data, error, fetching, stale }, reexecute] = useQuery({
    query: DueExercisesQuery,
    requestPolicy: 'network-only',
  });
  const isChecked = !error && !fetching && !stale && data !== undefined;
  const hasMore = isChecked && data.today.exercises.length > 0;

  const headingRef = useRef<HTMLHeadingElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef<HTMLAnchorElement>(null);
  const { close, linkProps } = useClose(closeTo);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  // A retry button that had the focus is gone after a successful check.
  useEffect(() => {
    if (isChecked && document.activeElement === document.body) {
      (moreRef.current ?? doneRef.current)?.focus();
    }
  }, [isChecked]);

  // Not before the check ends: an early Enter would lose the result and «Ще 10».
  useKeys({ Enter: isChecked ? (hasMore ? onMore : close) : undefined });

  const subtopics = bySubtopic(results);
  const good = subtopics.filter((subtopic) => subtopic.mistakes === 0);
  const bad = subtopics.filter((subtopic) => subtopic.mistakes > 0);

  return (
    <div className={styles.result}>
      <h2 ref={headingRef} className={styles.heading} tabIndex={-1}>
        {results.length > 0
          ? `Повторено ${counted(results.length, 'вправу', 'вправи', 'вправ')}`
          : 'Вправи закінчилися'}
      </h2>
      {good.length > 0 && (
        <Group
          className={styles.good}
          icon={<CircleCheck aria-hidden="true" size={18} />}
          name="Добре"
          lines={good.map(({ id, title }) => [id, title])}
        />
      )}
      {bad.length > 0 && (
        <Group
          className={styles.bad}
          icon={<Clock aria-hidden="true" size={18} />}
          name="Варто ще раз"
          lines={bad.map(({ id, title, mistakes }) => [
            id,
            `${title}: ${counted(mistakes, 'помилка', 'помилки', 'помилок')}`,
          ])}
        />
      )}
      <div className={styles.actions}>
        {error ? (
          <LoadError
            message="Не вдалося перевірити, чи є ще вправи"
            busy={fetching}
            onRetry={() => {
              reexecute({ requestPolicy: 'network-only' });
            }}
          />
        ) : !isChecked ? (
          <Skeleton label="Перевіряю, чи є ще вправи…" rows={1} />
        ) : hasMore ? (
          <button ref={moreRef} className={button.primary} type="button" onClick={onMore}>
            Ще 10
          </button>
        ) : (
          <p className={styles.allDone}>На сьогодні все</p>
        )}
        <Link
          ref={doneRef}
          className={isChecked && !hasMore ? button.primary : button.quiet}
          {...linkProps}
        >
          Готово
        </Link>
      </div>
    </div>
  );
}

interface GroupProps {
  className: string | undefined;
  icon: ReactNode;
  name: string;
  lines: [id: string, text: string][];
}

function Group({ className, icon, name, lines }: GroupProps) {
  const nameId = useId();
  return (
    <section className={styles.group} aria-labelledby={nameId}>
      <h3 id={nameId} className={`${styles.name ?? ''} ${className ?? ''}`}>
        {icon}
        {name}
      </h3>
      <ul className={styles.lines}>
        {lines.map(([id, text]) => (
          <li key={id}>{text}</li>
        ))}
      </ul>
    </section>
  );
}
