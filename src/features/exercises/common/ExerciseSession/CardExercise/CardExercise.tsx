import { useEffect, useRef, useState } from 'react';
import type { Rating } from '@/gql/graphql';
import button from '@/shared/ui/Button.module.css';
import styles from './CardExercise.module.css';
import { Explanation } from '../Explanation/Explanation';
import type { ExerciseProps } from '../exerciseProps';
import { Question } from '../Question/Question';
import { SaveFailure } from '../SaveFailure';
import { useKeys } from '@/features/exercises/common/useKeys';
import { useSubmitAttempt } from '../useSubmitAttempt';

const RATINGS: [rating: Rating, label: string][] = [
  ['AGAIN', 'Не знаю'],
  ['HARD', 'Важко'],
  ['GOOD', 'Знаю'],
];

export function CardExercise(props: ExerciseProps) {
  const { exercise, isLocked, onNext } = props;
  const [isRevealed, setRevealed] = useState(false);
  const { state, save, retry } = useSubmitAttempt(props);
  const answerRef = useRef<HTMLDivElement>(null);
  // One rating for a showing: after a failure it may be saved already, so only a retry is left.
  const isSent = state !== 'idle';

  // The button that showed the answer is gone, so the focus goes to the answer.
  useEffect(() => {
    if (isRevealed) {
      answerRef.current?.focus();
    }
  }, [isRevealed]);

  function reveal() {
    setRevealed(true);
  }

  async function goOnWhenSaved(saving: Promise<boolean>) {
    if (await saving) {
      onNext();
    }
  }

  function rate(rating: Rating) {
    if (isRevealed && !isSent && !isLocked) {
      void goOnWhenSaved(save({ card: { rating } }));
    }
  }

  useKeys({
    // After that, Space scrolls a long answer.
    ' ': isRevealed ? undefined : reveal,
    ...Object.fromEntries(
      RATINGS.map(([rating], index) => [
        String(index + 1),
        () => {
          rate(rating);
        },
      ]),
    ),
  });

  return (
    <>
      <Question exercise={exercise} />
      {isRevealed && (
        <div ref={answerRef} className={styles.answer} tabIndex={-1}>
          <p className={styles.text}>{exercise.answer}</p>
          <Explanation exercise={exercise} />
        </div>
      )}
      <SaveFailure state={state} isLocked={isLocked} onRetry={() => void goOnWhenSaved(retry())} />
      <p className={styles.keys}>
        Клавіші: {isRevealed ? '1 Не знаю · 2 Важко · 3 Знаю' : 'Space показати відповідь'} · Esc
        вийти
      </p>
      <div className={styles.actions}>
        {isRevealed ? (
          RATINGS.map(([rating, label]) => (
            <button
              key={rating}
              className={button.secondary}
              type="button"
              aria-disabled={isSent || isLocked}
              onClick={() => {
                rate(rating);
              }}
            >
              {label}
            </button>
          ))
        ) : (
          <button className={button.primary} type="button" onClick={reveal}>
            Показати відповідь
          </button>
        )}
      </div>
    </>
  );
}
