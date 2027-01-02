import { useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ShellSlotsContext, type ShellSlotName } from './shellSlots';

/** Shows its children in a place of the app shell. Without a shell they stay where they are. */
export function ShellSlot({ name, children }: { name: ShellSlotName; children: ReactNode }) {
  const slots = useContext(ShellSlotsContext);
  if (!slots) {
    return children;
  }
  const slot = slots[name];
  return slot && createPortal(children, slot);
}
