import { createContext } from 'react';

export type ShellSlotName = 'topBar' | 'sideColumn';

/** The places of the app shell that a page can fill. Empty until the shell is on the page. */
export type ShellSlots = Record<ShellSlotName, HTMLElement | null>;

export const ShellSlotsContext = createContext<ShellSlots | undefined>(undefined);
