import { useId, useState, type SubmitEvent } from 'react';
import button from '@/shared/ui/Button.module.css';
import { Dialog } from '@/shared/ui/Dialog';
import { TextField } from '@/shared/ui/TextField';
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
  const [error, setError] = useState<string>();
  const selectId = useId();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const value = title.trim();
    const section = sections.find((item) => item.id === sectionId);
    if (value === '') {
      setError('Напишіть назву підтеми');
    } else if (value.length > MAX_TITLE_LENGTH) {
      setError(`Назва має бути не довшою за ${String(MAX_TITLE_LENGTH)} символів`);
    } else if (!section) {
      setError('У плані немає розділів, тому підтему не додати');
    } else if (isFull(section)) {
      setError(`У розділі вже ${String(MAX_SUBTOPICS)} підтем. Виберіть інший.`);
    } else {
      onAdd(sectionId, value);
    }
  }

  return (
    <Dialog title="Нова підтема" variant="sheet" onClose={onClose}>
      <form className={styles.dialogForm} noValidate onSubmit={submit}>
        <TextField
          label="Назва підтеми"
          required
          value={title}
          error={error}
          onChange={(event) => {
            setTitle(event.target.value);
          }}
        />
        <label className={styles.selectLabel} htmlFor={selectId}>
          Розділ
        </label>
        <select
          id={selectId}
          className={styles.select}
          value={sectionId}
          onChange={(event) => {
            setSectionId(event.target.value);
          }}
        >
          {sections.map((section) => (
            <option key={section.id} value={section.id}>
              {section.title}
            </option>
          ))}
        </select>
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
