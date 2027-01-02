import { useForm } from 'react-hook-form';
import button from '@/shared/ui/Button.module.css';
import { Dialog } from '@/shared/ui/Dialog/Dialog';
import { SelectField, TextField } from '@/shared/ui/Field/Field';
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
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { title: '', sectionId: sections.at(-1)?.id ?? '' } });

  function checkTitle(value: string) {
    const title = value.trim();
    if (title === '') {
      return 'Напишіть назву підтеми';
    }
    return (
      title.length <= MAX_TITLE_LENGTH ||
      `Назва має бути не довшою за ${String(MAX_TITLE_LENGTH)} символів`
    );
  }

  function checkSection(sectionId: string) {
    return (
      !isFull(sections.find((section) => section.id === sectionId)) ||
      `У розділі вже ${String(MAX_SUBTOPICS)} підтем. Виберіть інший.`
    );
  }

  return (
    <Dialog title="Нова підтема" variant="sheet" onClose={onClose}>
      <form
        className={styles.dialogForm}
        noValidate
        onSubmit={(event) =>
          void handleSubmit(({ title, sectionId }) => {
            onAdd(sectionId, title.trim());
          })(event)
        }
      >
        <TextField
          label="Назва підтеми"
          required
          error={errors.title?.message}
          {...register('title', { validate: checkTitle })}
        />
        <SelectField
          label="Розділ"
          error={errors.sectionId?.message}
          {...register('sectionId', { validate: checkSection })}
        >
          {sections.map((section) => (
            <option key={section.id} value={section.id}>
              {section.title}
            </option>
          ))}
        </SelectField>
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
