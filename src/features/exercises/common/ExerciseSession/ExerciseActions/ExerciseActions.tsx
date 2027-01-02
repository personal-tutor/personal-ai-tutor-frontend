import { Bookmark, EllipsisVertical, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { useMutation } from 'urql';
import { useFragment as readFragment } from '@/gql';
import type { ShownExerciseFragment as ShownExercise, UpdateExerciseInput } from '@/gql/graphql';
import { timedFetch } from '@/shared/api/client';
import { useIsShown } from '@/shared/react/useIsShown';
import button from '@/shared/ui/Button.module.css';
import { Dialog } from '@/shared/ui/Dialog/Dialog';
import menu from '@/shared/ui/Menu.module.css';
import { EditExercise } from './EditExercise/EditExercise';
import {
  DeleteExerciseMutation,
  RegenerateExerciseMutation,
  ShownExerciseFragment,
  ToggleExerciseSavedMutation,
  UpdateExerciseMutation,
} from '@/features/exercises/common/exerciseOperations';
import { hasContentOf } from './hasContentOf';
import { useReadExercise } from '../useReadExercise';

// The model writes a new exercise while the request waits.
const REGENERATE_TIMEOUT_MS = 120_000;

export type PendingChange = 'edit' | 'delete' | 'regenerate';

interface ExerciseActionsProps {
  exercise: ShownExercise;
  /** A change of this exercise runs. */
  pending: PendingChange | undefined;
  /** An answer is being saved, which changes the version. */
  isSending: boolean;
  onPendingChange: (pending: PendingChange | undefined) => void;
  onFailure: (message: string | undefined) => void;
  onSavedChange: (isSaved: boolean) => void;
  onEdited: (next: ShownExercise) => void;
  onRegenerated: (next: ShownExercise) => void;
  onDeleted: () => void;
  /** The server has another exercise than the shown one, or none. */
  onReplaced: (current: ShownExercise | undefined, message: string) => void;
}

/** The save button and the menu of the shown exercise. */
export function ExerciseActions({
  exercise,
  pending,
  isSending,
  onPendingChange,
  onFailure,
  onSavedChange,
  onEdited,
  onRegenerated,
  onDeleted,
  onReplaced,
}: ExerciseActionsProps) {
  const [open, setOpen] = useState<'menu' | 'edit' | 'confirmDelete'>();
  const [editFailure, setEditFailure] = useState<string>();
  // The form can be closed while its save runs.
  const isFormOpen = useRef(false);
  const readExercise = useReadExercise();
  const isShown = useIsShown();
  const [, toggleSaved] = useMutation(ToggleExerciseSavedMutation);
  // Also while the exercise is read again after a failure: a second press would undo the first.
  const [isToggling, setToggling] = useState(false);
  const [, updateExercise] = useMutation(UpdateExerciseMutation);
  const [, deleteExercise] = useMutation(DeleteExerciseMutation);
  const [, regenerateExercise] = useMutation(RegenerateExerciseMutation);
  const { id, version, isSaved, subtopic } = exercise;
  // Not while the save button works: an edit or a regeneration returns the saved state too.
  const isMenuOff = isSending || isToggling || pending !== undefined;
  const isSaveOff = isToggling || pending !== undefined;

  const close = () => {
    isFormOpen.current = false;
    setOpen(undefined);
  };

  async function toggle() {
    if (isSaveOff) {
      return;
    }
    onFailure(undefined);
    setToggling(true);
    const result = await toggleSaved({ id });
    if (result.data) {
      onSavedChange(result.data.toggleExerciseSaved.isSaved);
      setToggling(false);
      return;
    }
    // A lost response may have changed it, and a second press would change it back.
    const read = await readExercise(subtopic.id, id);
    if (read && !read.current) {
      // When the user moved on, the exercise is behind them and stays in the count.
      if (isShown.current) {
        onReplaced(undefined, 'Вправу видалено.');
      }
    } else if (read?.current && read.current.isSaved !== isSaved) {
      onSavedChange(read.current.isSaved);
    } else {
      onFailure('Не вдалося зберегти вправу. Спробуйте ще раз.');
    }
    setToggling(false);
  }

  async function edit(input: UpdateExerciseInput) {
    onFailure(undefined);
    setEditFailure(undefined);
    onPendingChange('edit');
    const result = await updateExercise({ id, version, input });
    if (result.data) {
      close();
      onEdited(readFragment(ShownExerciseFragment, result.data.updateExercise));
    } else {
      const read = await readExercise(subtopic.id, id);
      const current = read?.current;
      if (read && !current) {
        onReplaced(undefined, 'Вправу видалено, зміни не збережено.');
      } else if (current && current.version !== version) {
        // Only the response was lost when the server has what was sent. An edit that changed
        // nothing proves it not: a saved answer raises the version too, and must not be resent.
        const isApplied =
          current.version === version + 1 &&
          hasContentOf(current, input) &&
          !hasContentOf(exercise, input);
        if (isApplied) {
          close();
          onEdited(current);
        } else {
          onReplaced(current, 'Вправа змінилася, зміни не збережено. Показано поточну версію.');
        }
      } else {
        // The server refuses to remove the options of an exercise with an open mistake.
        const mayBeOpenMistake =
          !result.error?.networkError && exercise.options.length > 0 && input.options.length === 0;
        const message = mayBeOpenMistake
          ? 'Не вдалося зберегти зміни. Якщо у вправи є відкрита помилка, залиште варіанти.'
          : 'Не вдалося зберегти зміни. Спробуйте ще раз.';
        if (isFormOpen.current) {
          setEditFailure(message);
        } else {
          onFailure(message);
        }
      }
    }
    onPendingChange(undefined);
  }

  async function remove() {
    close();
    onFailure(undefined);
    onPendingChange('delete');
    const result = await deleteExercise({ id, version });
    const read = result.error ? await readExercise(subtopic.id, id) : undefined;
    if (!result.error || (read && !read.current)) {
      onDeleted();
    } else if (read?.current && read.current.version !== version) {
      onReplaced(read.current, 'Вправа змінилася, її не видалено. Показано поточну версію.');
    } else {
      onFailure('Не вдалося видалити вправу. Спробуйте ще раз.');
    }
    onPendingChange(undefined);
  }

  async function regenerate() {
    close();
    onFailure(undefined);
    onPendingChange('regenerate');
    const result = await regenerateExercise(
      { id, version },
      { fetch: timedFetch(REGENERATE_TIMEOUT_MS) },
    );
    if (result.data) {
      onRegenerated(readFragment(ShownExerciseFragment, result.data.regenerateExercise));
    } else {
      const read = await readExercise(subtopic.id, id);
      const current = read?.current;
      // Only the response was lost: one new version with no answer is what this run makes. An
      // edit from elsewhere of an unanswered exercise looks the same, and is shown without a
      // notice: the API does not tell the two apart.
      const isApplied =
        Boolean(result.error?.networkError) &&
        current?.version === version + 1 &&
        !current.isAnswered;
      if (read && !current) {
        onReplaced(undefined, 'Вправу видалено.');
      } else if (current && isApplied) {
        onRegenerated(current);
      } else if (current && current.version !== version) {
        onReplaced(current, 'Вправа змінилася. Показано поточну версію.');
      } else {
        onFailure('Не вдалося перегенерувати вправу. Залишилася попередня.');
      }
    }
    onPendingChange(undefined);
  }

  return (
    <>
      <button
        className={menu.trigger}
        type="button"
        aria-label="Зберегти вправу"
        aria-pressed={isSaved}
        // Not `disabled`, which would drop the focus of a keyboard user.
        aria-disabled={isSaveOff}
        onClick={() => void toggle()}
      >
        <Bookmark aria-hidden="true" fill={isSaved ? 'currentColor' : 'none'} />
      </button>
      <button
        className={menu.trigger}
        type="button"
        aria-label="Меню вправи"
        aria-haspopup="dialog"
        aria-disabled={isMenuOff}
        onClick={() => {
          if (!isMenuOff) {
            setOpen('menu');
          }
        }}
      >
        <EllipsisVertical aria-hidden="true" />
      </button>
      {open === 'menu' && (
        <Dialog title="Вправа" variant="sheet" onClose={close}>
          <div className={menu.items}>
            <button
              className={menu.item}
              type="button"
              onClick={() => {
                isFormOpen.current = true;
                setEditFailure(undefined);
                setOpen('edit');
              }}
            >
              <Pencil aria-hidden="true" />
              Редагувати
            </button>
            <button className={menu.item} type="button" onClick={() => void regenerate()}>
              <RefreshCw aria-hidden="true" />
              Перегенерувати
            </button>
            <button
              className={[menu.item, menu.danger].join(' ')}
              type="button"
              onClick={() => {
                setOpen('confirmDelete');
              }}
            >
              <Trash2 aria-hidden="true" />
              Видалити
            </button>
            <button className={button.secondary} type="button" onClick={close}>
              Закрити
            </button>
          </div>
        </Dialog>
      )}
      {open === 'edit' && (
        <EditExercise
          exercise={exercise}
          isSaving={pending === 'edit'}
          failure={editFailure}
          onSubmit={(input) => void edit(input)}
          onClose={close}
        />
      )}
      {open === 'confirmDelete' && (
        <Dialog title="Видалити вправу?" onClose={close}>
          <p>Вправа та її історія повторень зникнуть. Це не можна скасувати.</p>
          <div className={menu.actions}>
            {/* First, so that the dialog starts with the focus on the safe button. */}
            <button className={button.secondary} type="button" onClick={close}>
              Скасувати
            </button>
            <button className={button.danger} type="button" onClick={() => void remove()}>
              Видалити
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
