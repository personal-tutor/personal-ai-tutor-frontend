import type { ReactNode } from 'react';
import button from '../Button.module.css';
import { Dialog } from '../Dialog/Dialog';
import menu from '../Menu.module.css';

interface ConfirmDialogProps {
  title: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  /** What the user loses. */
  children: ReactNode;
}

/** Asks before an action that cannot be undone. */
export function ConfirmDialog({
  title,
  confirmLabel,
  onConfirm,
  onClose,
  children,
}: ConfirmDialogProps) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{children}</p>
      <div className={menu.actions}>
        {/* First, so that the dialog starts with the focus on the safe button. */}
        <button className={button.secondary} type="button" onClick={onClose}>
          Скасувати
        </button>
        <button className={button.danger} type="button" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
