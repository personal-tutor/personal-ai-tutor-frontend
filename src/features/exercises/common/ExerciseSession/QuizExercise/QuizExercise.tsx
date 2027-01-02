import { Check, Lightbulb, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import button from '@/shared/ui/Button.module.css';
import { Explanation } from '../Explanation/Explanation';
import type { ExerciseProps } from '../exerciseProps';
import { Question } from '../Question/Question';
import styles from './QuizExercise.module.css';
import { SaveFailure } from '../SaveFailure';
import { useKeys } from '@/features/exercises/common/useKeys';
import { useSubmitAttempt } from '../useSubmitAttempt';

export function QuizExercise(props: ExerciseProps) {
  const { exercise, isLocked, onNext } = props;
  const [choices, setChoices] = useState<string[]>([]);
  const { state, save, retry } = useSubmitAttempt(props);
  const nextRef = useRef<HTMLButtonElement>(null);
  const { options } = exercise;
  const correct = options.find((option) => option.isCorrect);
  const isRight = correct !== undefined && choices.includes(correct.id);
  const isFinished = isRight || choices.length === 2;
  const isSaved = state === 'saved';

  useEffect(() => {
    if (isFinished) {
      nextRef.current?.focus();
    }
  }, [isFinished]);

  // A retry button that had the focus is gone after a successful save.
  useEffect(() => {
    if (isSaved && document.activeElement === document.body) {
      nextRef.current?.focus();
    }
  }, [isSaved]);

  function choose(id: string | undefined) {
    if (!id || isLocked || isFinished || choices.includes(id)) {
      return;
    }
    const next = [...choices, id];
    setChoices(next);
    if (id === correct?.id || next.length === 2) {
      // The first choice counts. The hint is on the screen after a wrong one.
      const isHintUsed = next[0] !== correct?.id;
      void save({ quiz: { selectedOptionIds: next.slice(0, 1), isHintUsed } });
    }
  }

  function goOn() {
    if (isSaved && !isLocked) {
      onNext();
    }
  }

  useKeys({
    ...Object.fromEntries(
      ['1', '2', '3', '4'].map((key, index) => [
        key,
        () => {
          choose(options[index]?.id);
        },
      ]),
    ),
    Enter: goOn,
  });

  const announcement = isFinished
    ? isRight && choices.length === 1
      ? 'Правильно.'
      : `${isRight ? 'Правильно' : 'Неправильно'}. Правильна відповідь: ${correct?.text ?? ''}`
    : choices.length > 0
      ? `Неправильно. Підказка: ${exercise.hint}`
      : '';

  return (
    <>
      <Question exercise={exercise} />
      <ul className={styles.options}>
        {options.map((option, index) => {
          const isChosen = choices.includes(option.id);
          const mark =
            option.isCorrect && isFinished ? 'right' : isChosen ? 'wrong' : ('none' as const);
          return (
            <li key={option.id}>
              <button
                className={[styles.option, styles[mark]].filter(Boolean).join(' ')}
                type="button"
                // Not `disabled`, which would drop the focus of a keyboard user.
                aria-disabled={isLocked || isFinished || isChosen}
                onClick={() => {
                  choose(option.id);
                }}
              >
                {index < 4 && (
                  <span className={styles.key} aria-hidden="true">
                    {index + 1}
                  </span>
                )}
                <span className={styles.text}>{option.text}</span>
                {mark !== 'none' && (
                  <span className={styles.mark}>
                    {mark === 'right' ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}
                    {mark === 'right' ? 'Правильно' : 'Неправильно'}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <p role="status" className={styles.hidden}>
        {announcement}
      </p>
      {!isFinished && choices.length > 0 && (
        <div className={styles.hint}>
          <Lightbulb aria-hidden="true" />
          <div>
            <h3 className={styles.hintHeading}>Підказка</h3>
            <p className={styles.hintText}>{exercise.hint}</p>
          </div>
        </div>
      )}
      {isFinished && <Explanation exercise={exercise} />}
      <SaveFailure state={state} isLocked={isLocked} onRetry={() => void retry()} />
      <p className={styles.keys}>Клавіші: 1–4 обрати · Enter далі · Esc вийти</p>
      {isFinished && (
        <div className={styles.actions}>
          <button
            ref={nextRef}
            className={button.primary}
            type="button"
            aria-disabled={!isSaved || isLocked}
            onClick={goOn}
          >
            Далі
          </button>
        </div>
      )}
    </>
  );
}
