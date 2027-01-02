import { useId, useState, type SubmitEvent } from 'react';
import { flushSync } from 'react-dom';
import button from '@/shared/ui/Button.module.css';
import { Dialog } from '@/shared/ui/Dialog/Dialog';
import { TextField } from '@/shared/ui/TextField/TextField';
import { isFull, MAX_SUBTOPICS, type DraftSection } from './planDraft';
import styles from './PlanApproval.module.css';

// The limit of `PlanSubtopicInput` in the schema.
const MAX_TITLE_LENGTH = 200;

interface AddSubtopicDialogProps {
  sections: DraftSection[];
  onAdd: (sectionId: string, title: string) => void;
  onClose: () => void;
}

export function AddSubtopicDialog({ sections, onAdd, onClose }: AddSubtopicDialogProps) {
  const [title, setTitle] = useState('');
  const [sectionId, setSectionId] = useState(sections.at(-1)?.id ?? '');
  const [errors, setErrors] = useState<{ title?: string; section?: string }>({});
  const selectId = useId();
  const sectionErrorId = `${selectId}-error`;

  function check(value: string) {
    const section = sections.find((item) => item.id === sectionId);
    if (value === '') {
      return { title: 'Напишіть назву підтеми' };
    }
    if (value.length > MAX_TITLE_LENGTH) {
      return { title: `Назва має бути не довшою за ${String(MAX_TITLE_LENGTH)} символів` };
    }
    if (isFull(section)) {
      return { section: `У розділі вже ${String(MAX_SUBTOPICS)} підтем. Виберіть інший.` };
    }
    return null;
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const value = title.trim();
    const found = check(value);
    if (!found) {
      onAdd(sectionId, value);
      return;
    }
    flushSync(() => {
      setErrors(found);
    });
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }

  return (
    <Dialog title="Нова підтема" variant="sheet" onClose={onClose}>
      <form className={styles.dialogForm} noValidate onSubmit={submit}>
        <TextField
          label="Назва підтеми"
          required
          value={title}
          error={errors.title}
          onChange={(event) => {
            setTitle(event.target.value);
            setErrors({});
          }}
        />
        <label className={styles.selectLabel} htmlFor={selectId}>
          Розділ
        </label>
        <select
          id={selectId}
          className={styles.select}
          value={sectionId}
          aria-invalid={Boolean(errors.section)}
          aria-describedby={errors.section ? sectionErrorId : undefined}
          onChange={(event) => {
            setSectionId(event.target.value);
            setErrors({});
          }}
        >
          {sections.map((section) => (
            <option key={section.id} value={section.id}>
              {section.title}
            </option>
          ))}
        </select>
        {errors.section && (
          <p id={sectionErrorId} className={styles.failure}>
            {errors.section}
          </p>
        )}
        <div className={styles.dialogActions}>
          <button className={button.secondary} type="button" onClick={onClose}>
            Скасувати
          </button>
          <button className={button.primary} type="submit">
            Додати
          </button>
        </div>
      </form>
    </Dialog>
  );
}
