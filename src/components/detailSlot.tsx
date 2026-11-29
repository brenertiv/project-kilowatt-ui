import { createContext, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import Box from '@mui/material/Box';

export type OpenDetail = { id: symbol; label: string };

/** The surfaces asking for one drawer, in the order they opened. */
type DetailStack = {
  subscribe: (listener: () => void) => () => void;
  get: () => readonly OpenDetail[];
  /** Opens a surface over the others. */
  add: (detail: OpenDetail) => void;
  remove: (id: symbol) => void;
};

function createStack(): DetailStack {
  let open: readonly OpenDetail[] = [];
  const listeners = new Set<() => void>();
  const set = (next: readonly OpenDetail[]) => {
    open = next;
    listeners.forEach((listener) => listener());
  };
  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    get: () => open,
    add: (detail) => set([...open, detail]),
    remove: (id) => set(open.filter((item) => item.id !== id)),
  };
}

export type DetailSlot = {
  /** The element a surface draws into, once the drawer is shown. */
  target: HTMLElement | null;
  stack: DetailStack;
};

/** The drawer's slot, which `useDetailSlot` fills; `null` outside an app that provides one. */
export const DetailSlotContext = createContext<DetailSlot | null>(null);

/** How many surfaces are open under this one in the drawer. */
export const DetailDepth = createContext(0);

/**
 * The app's side of the detail drawer. Provide `slot` through `DetailSlotContext` round the page, and pass `detail`
 * and `detailLabel` to `AppShell`: any page then opens a `DrawerSurface` in the shell's drawer. `header` (a `MonthBar`)
 * sits above every surface while one is open.
 *
 * @summary Wires `DrawerSurface` to `AppShell`'s `detail`.
 * @import import { DetailSlotContext, useDetailSlot } from 'src/components/detailSlot';
 */
export function useDetailSlot({ header }: { /** Content above every surface, such as `MonthBar`. Default none. */ header?: ReactNode } = {}) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [stack] = useState(createStack);
  const open = useSyncExternalStore(stack.subscribe, stack.get, stack.get);
  const slot = useMemo(() => ({ target, stack }), [target, stack]);
  const detail = open.length ? (
    <Box sx={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      {header}
      <Box ref={setTarget} sx={{ flex: 1, minHeight: 0, display: 'flex' }} />
    </Box>
  ) : undefined;
  return { slot, detail, detailLabel: open[open.length - 1]?.label };
}
