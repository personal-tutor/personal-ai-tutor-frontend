import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState, type SyntheticEvent } from 'react';
import { flushSync } from 'react-dom';
import type { ShownExerciseFragment, UpdateExerciseInput } from '@/gql/graphql';
import button from '@/shared/ui/Button.module.css';
import { Dialog } from '@/shared/ui/Dialog/Dialog';
import menu from '@/shared/ui/Menu.module.css';
import { TextArea } from '@/shared/ui/TextField/TextField';
import styles from './EditExercise.module.css';
import {
  validateExercise,
  type DraftErrors,
  type DraftOption,
  type ExerciseDraft,
  type TextName,
} from './validateExercise';

const MAX_OPTIONS = 10;

const FIELDS: [name: TextName, label: string, maxLength: number, rows: number][] = [
  ['question', 'Питання', 2000, 3],
  ['answer', 'Відповідь', 5000, 4],
  ['hint', 'Підказка', 5000, 2],
  ['explanation', 'Пояснення', 5000, 4],
];

interface EditExerciseProps {
  exercise: ShownExerciseFragment;
  isSaving: boolean;
  /** Why the last save failed. */
  failure: string | undefined;
  onSubmit: (input: UpdateExerciseInput) => void;
  onClose: () => void;
}

export function EditExercise({
  exercise,
  isSaving,
  failure,
  onSubmit,
  onClose,
}: EditExerciseProps) {
  // A draft of the user: it does not follow the exercise.
  const [draft, setDraft] = useState<ExerciseDraft>(() => ({
    question: exercise.question,
    answer: exercise.answer,
    hint: exercise.hint,
    explanation: exercise.explanation,
    options: exercise.options.map(({ id, text, isCorrect }) => ({
      key: id,
      id,
      text,
      isCorrect,
    })),
  }));
  const [errors, setErrors] = useState<DraftErrors>();
  const added = useRef(0);
  const correctName = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);

  // On a phone the refused field can be far above the button that was pressed.
  useEffect(() => {
    if (errors) {
      const form = formRef.current;
      form?.querySelector<HTMLElement>('[aria-invalid="true"], [data-refused]')?.focus();
    }
  }, [errors]);

  function setOptions(change: (options: DraftOption[]) => DraftOption[]) {
    setDraft((current) => ({ ...current, options: change(current.options) }));
  }

  // The pressed button goes away (with ten options, also «Додати»), so the focus is moved.
  function addOption() {
    added.current += 1;
    const key = `new-${String(added.current)}`;
    flushSync(() => {
      setOptions((options) => [...options, { key, text: '', isCorrect: false }]);
    });
    formRef.current?.querySelector<HTMLElement>(`[data-option="${key}"] textarea`)?.focus();
  }

  function removeOption(key: string) {
    flushSync(() => {
      setOptions((options) => options.filter((item) => item.key !== key));
    });
    addRef.current?.focus();
  }

  function submit(event: SyntheticEvent) {
    event.preventDefault();
    if (isSaving) {
      return;
    }
    const result = validateExercise(draft);
    setErrors(result.errors);
    if (result.input) {
      onSubmit(result.input);
    }
  }

  return (
    <Dialog title="Редагувати вправу" variant="screen" onClose={onClose}>
      <form ref={formRef} className={styles.form} noValidate onSubmit={submit}>
        {FIELDS.map(([name, label, maxLength, rows]) => (
          <TextArea
            key={name}
            label={label}
            rows={rows}
            maxLength={maxLength}
            value={draft[name]}
            error={errors?.fields[name]}
            onChange={(event) => {
              const { value } = event.target;
              setDraft((current) => ({ ...current, [name]: value }));
            }}
          />
        ))}
        <fieldset className={styles.options}>
          <legend className={styles.legend}>Варіанти відповіді</legend>
          <p className={styles.note}>
            Позначте правильний. Без варіантів вправа буде лише карткою.
          </p>
          {draft.options.map((option, index) => {
            const number = String(index + 1);
            return (
              <div key={option.key} className={styles.option} data-option={option.key}>
                <input
                  className={styles.correct}
                  type="radio"
                  name={correctName}
                  aria-label={`Варіант ${number} правильний`}
                  checked={option.isCorrect}
                  onChange={() => {
                    setOptions((options) =>
                      options.map((item) => ({ ...item, isCorrect: item.key === option.key })),
                    );
                  }}
                />
                <TextArea
                  label={`Варіант ${number}`}
                  rows={2}
                  maxLength={500}
                  value={option.text}
                  error={errors?.options[option.key]}
                  onChange={(event) => {
                    const { value } = event.target;
                    setOptions((options) =>
                      options.map((item) =>
                        item.key === option.key ? { ...item, text: value } : item,
                      ),
                    );
                  }}
                />
                <button
                  className={menu.trigger}
                  type="button"
                  aria-label={`Прибрати варіант ${number}`}
                  onClick={() => {
                    removeOption(option.key);
                  }}
                >
                  <Trash2 aria-hidden="true" />
                </button>
              </div>
            );
          })}
          {errors?.list && (
            <p role="alert" className={styles.error} tabIndex={-1} data-refused>
              {errors.list}
            </p>
          )}
          {draft.options.length < MAX_OPTIONS && (
            <button ref={addRef} className={button.secondary} type="button" onClick={addOption}>
              <Plus aria-hidden="true" />
              Додати варіант
            </button>
          )}
        </fieldset>
        <div className={styles.actions}>
          {failure && (
            <p role="alert" className={styles.error}>
              {failure}
            </p>
          )}
          <button className={button.primary} type="submit" aria-disabled={isSaving}>
            Зберегти
          </button>
          <button className={button.secondary} type="button" onClick={onClose}>
            Скасувати
          </button>
        </div>
      </form>
    </Dialog>
  );
}
