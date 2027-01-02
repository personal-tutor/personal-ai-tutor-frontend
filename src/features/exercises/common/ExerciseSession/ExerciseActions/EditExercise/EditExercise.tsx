import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { useFieldArray, useForm } from 'react-hook-form';
import type { ShownExerciseFragment, UpdateExerciseInput } from '@/gql/graphql';
import button from '@/shared/ui/Button.module.css';
import { Dialog } from '@/shared/ui/Dialog/Dialog';
import { ErrorMessage } from '@/shared/ui/ErrorMessage/ErrorMessage';
import { TextArea } from '@/shared/ui/Field/Field';
import menu from '@/shared/ui/Menu.module.css';
import styles from './EditExercise.module.css';
import {
  checkFilled,
  checkOptions,
  exerciseInput,
  formOf,
  type ExerciseForm,
} from './exerciseForm';

const MAX_OPTIONS = 10;

const FIELDS = [
  ['question', 'Питання', 2000, 3],
  ['answer', 'Відповідь', 5000, 4],
  ['hint', 'Підказка', 5000, 2],
  ['explanation', 'Пояснення', 5000, 4],
] as const;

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
  // The values of the form are a draft of the user: they do not follow the exercise.
  const {
    register,
    control,
    handleSubmit,
    getValues,
    formState: { errors, submitCount },
  } = useForm<ExerciseForm>({ defaultValues: formOf(exercise), shouldFocusError: false });
  const options = useFieldArray({
    control,
    name: 'options',
    rules: { validate: (items) => checkOptions(items, getValues('correct')) },
  });
  const added = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const listError = errors.options?.root?.message;

  // On a phone the refused field can be far above the button that was pressed. Not the focus
  // of the library: the refusal of the whole list is not a field.
  useEffect(() => {
    if (submitCount > 0) {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-refused]')?.focus();
    }
  }, [submitCount]);

  function addOption() {
    added.current += 1;
    // The new field gets the focus: with ten options the pressed button goes away.
    options.append({ optionKey: `new-${String(added.current)}`, text: '' });
  }

  // The pressed button goes away, so the focus is moved.
  function removeOption(index: number) {
    flushSync(() => {
      options.remove(index);
    });
    addRef.current?.focus();
  }

  return (
    <Dialog title="Редагувати вправу" variant="screen" onClose={onClose}>
      <form
        ref={formRef}
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!isSaving) {
            void handleSubmit((form) => {
              onSubmit(exerciseInput(form));
            })(event);
          }
        }}
      >
        {FIELDS.map(([name, label, maxLength, rows]) => (
          <TextArea
            key={name}
            label={label}
            rows={rows}
            maxLength={maxLength}
            error={errors[name]?.message}
            {...register(name, { validate: checkFilled })}
          />
        ))}
        <fieldset className={styles.options}>
          <legend className={styles.legend}>Варіанти відповіді</legend>
          <p className={styles.note}>
            Позначте правильний. Без варіантів вправа буде лише карткою.
          </p>
          {options.fields.map((option, index) => {
            const number = String(index + 1);
            return (
              <div key={option.id} className={styles.option}>
                <input
                  className={styles.correct}
                  type="radio"
                  value={option.optionKey}
                  aria-label={`Варіант ${number} правильний`}
                  {...register('correct', { deps: 'options' })}
                />
                <TextArea
                  label={`Варіант ${number}`}
                  rows={2}
                  maxLength={500}
                  error={errors.options?.[index]?.text?.message}
                  {...register(`options.${String(index)}.text` as `options.${number}.text`, {
                    validate: checkFilled,
                  })}
                />
                <button
                  className={menu.trigger}
                  type="button"
                  aria-label={`Прибрати варіант ${number}`}
                  onClick={() => {
                    removeOption(index);
                  }}
                >
                  <Trash2 aria-hidden="true" />
                </button>
              </div>
            );
          })}
          {listError && (
            <ErrorMessage tabIndex={-1} data-refused>
              {listError}
            </ErrorMessage>
          )}
          {options.fields.length < MAX_OPTIONS && (
            <button ref={addRef} className={button.secondary} type="button" onClick={addOption}>
              <Plus aria-hidden="true" />
              Додати варіант
            </button>
          )}
        </fieldset>
        <div className={styles.actions}>
          {failure && <ErrorMessage>{failure}</ErrorMessage>}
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
