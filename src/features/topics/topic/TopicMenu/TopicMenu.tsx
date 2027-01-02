import { paths } from '@/shared/routing/paths';
import { Archive, ArchiveRestore, EllipsisVertical, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation } from 'urql';
import button from '@/shared/ui/Button.module.css';
import { Dialog } from '@/shared/ui/Dialog/Dialog';
import menu from '@/shared/ui/Menu.module.css';
import { TOPIC_CONTEXT } from '@/features/topics/common/topicCache';
import {
  ArchiveTopicMutation,
  DeleteTopicMutation,
  RestoreTopicMutation,
} from '@/features/topics/common/topicOperations';
import { useIsShown } from '@/shared/react/useIsShown';
import styles from './TopicMenu.module.css';

interface TopicMenuProps {
  id: string;
  name: string;
  isArchived: boolean;
  canEditPlan: boolean;
}

const FAILED = {
  archive: 'Не вдалося архівувати тему. Спробуйте ще раз.',
  restore: 'Не вдалося повернути тему. Спробуйте ще раз.',
  delete: 'Не вдалося видалити тему. Спробуйте ще раз.',
};

export function TopicMenu({ id, name, isArchived, canEditPlan }: TopicMenuProps) {
  const [open, setOpen] = useState<'menu' | 'confirmDelete' | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [archiving, archiveTopic] = useMutation(ArchiveTopicMutation);
  const [restoring, restoreTopic] = useMutation(RestoreTopicMutation);
  const [deleting, deleteTopic] = useMutation(DeleteTopicMutation);
  const navigate = useNavigate();
  const isShown = useIsShown();
  const busy = archiving.fetching || restoring.fetching || deleting.fetching;

  const close = () => {
    setOpen(null);
  };

  // All three leave for the list when they succeed, and stay here with a message when not.
  async function change(action: keyof typeof FAILED) {
    close();
    setFailure(null);
    const run = { archive: archiveTopic, restore: restoreTopic, delete: deleteTopic }[action];
    const { error } = await run({ id }, TOPIC_CONTEXT);
    if (error) {
      setFailure(FAILED[action]);
      return;
    }
    if (!isShown.current) {
      return;
    }
    await navigate(paths.topics, { replace: action === 'delete' });
  }

  return (
    <>
      <button
        className={menu.trigger}
        type="button"
        aria-label="Меню теми"
        aria-haspopup="dialog"
        // Not `disabled`: the focus comes back here from the menu, and must stay.
        aria-disabled={busy}
        onClick={() => {
          if (!busy) {
            setOpen('menu');
          }
        }}
      >
        <EllipsisVertical aria-hidden="true" />
      </button>
      {failure && (
        <p role="alert" className={styles.failure}>
          {failure}
        </p>
      )}
      {open === 'menu' && (
        <Dialog title="Тема" variant="sheet" onClose={close}>
          <div className={menu.items}>
            {canEditPlan && (
              <Link className={menu.item} to={paths.planEdit(id)}>
                <Pencil aria-hidden="true" />
                Редагувати план
              </Link>
            )}
            <button
              className={menu.item}
              type="button"
              onClick={() => void change(isArchived ? 'restore' : 'archive')}
            >
              {isArchived ? <ArchiveRestore aria-hidden="true" /> : <Archive aria-hidden="true" />}
              {isArchived ? 'Повернути з архіву' : 'Архівувати тему'}
            </button>
            <button
              className={[menu.item, menu.danger].join(' ')}
              type="button"
              onClick={() => {
                setOpen('confirmDelete');
              }}
            >
              <Trash2 aria-hidden="true" />
              Видалити тему
            </button>
            <button className={button.secondary} type="button" onClick={close}>
              Закрити
            </button>
          </div>
        </Dialog>
      )}
      {open === 'confirmDelete' && (
        <Dialog title={`Видалити тему ${name}?`} onClose={close}>
          <p>Зникнуть план, конспекти, вправи, сесії та пам’ять теми. Це не можна скасувати.</p>
          <div className={menu.actions}>
            {/* First, so that the dialog starts with the focus on the safe button. */}
            <button className={button.secondary} type="button" onClick={close}>
              Скасувати
            </button>
            <button className={button.danger} type="button" onClick={() => void change('delete')}>
              Видалити
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
