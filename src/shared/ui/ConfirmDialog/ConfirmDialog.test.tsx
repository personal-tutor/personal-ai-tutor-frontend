import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';

function show() {
  const onConfirm = vi.fn();
  const onClose = vi.fn();
  render(
    <ConfirmDialog
      title="Видалити?"
      confirmLabel="Видалити"
      onConfirm={onConfirm}
      onClose={onClose}
    >
      Це не можна скасувати.
    </ConfirmDialog>,
  );
  return { onConfirm, onClose, user: userEvent.setup() };
}

describe('ConfirmDialog', () => {
  it('starts on the safe button', () => {
    show();

    // The browser focuses the first button of a modal dialog.
    expect(screen.getAllByRole('button')[0]).toHaveTextContent('Скасувати');
  });

  it('confirms only by the confirm button', async () => {
    const { user, onConfirm, onClose } = show();

    await user.click(screen.getByRole('button', { name: 'Скасувати' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Видалити' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
