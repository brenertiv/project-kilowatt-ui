import { createContext, useContext, useEffect, useSyncExternalStore } from 'react';

/**
 * The detail drawer's stack in the URL: `item` names what the drawer shows and `under` the items it was reached
 * through, oldest first, so a shared link, a reload or the browser's Back restores the whole trail. A link inside the
 * drawer adds the item showing to `under`; Back takes the last one off.
 */
export const itemParam = 'item';
export const underParam = 'under';
/** The group of a record being edited; it belongs to the item showing, so it goes whenever that changes. */
export const editParam = 'edit';
const separator = ',';

/**
 * The app's router, as the drawer uses it: the location's search string, and a way to change it. Provide it once round
 * the app, from its own router (React Router's `useLocation` and `useNavigate`, for one).
 */
export type DrawerRouter = {
  /** The location's search string, such as `'?item=a&under=b'`. */
  search: string;
  /** Goes to the same page with another search string, in place of the current history entry. */
  replace: (search: string) => void;
};

/**
 * The router the drawer reads and writes its stack through. Default a router with an empty search string.
 *
 * @summary The app's router, for the detail drawer.
 * @import import { DrawerRouterContext } from 'src/components/drawerTrail';
 */
export const DrawerRouterContext = createContext<DrawerRouter>({ search: '', replace: () => {} });
export const useDrawerRouter = () => useContext(DrawerRouterContext);

const toSearch = (params: URLSearchParams) => {
  const search = params.toString();
  return search ? `?${search}` : '';
};

/** The ids under the item showing, oldest first. */
export const readUnder = (search: string): string[] => (new URLSearchParams(search).get(underParam) ?? '').split(separator).filter(Boolean);

/** Writes the ids under the item showing; none removes the parameter. */
export function writeUnder(params: URLSearchParams, under: readonly string[]) {
  if (under.length) params.set(underParam, under.join(separator));
  else params.delete(underParam);
}

/** The search string with another item in the drawer, over the one showing: a link inside the drawer. */
export function openedSearch(search: string, id: string): string {
  const params = new URLSearchParams(search);
  const item = params.get(itemParam);
  if (item && item !== id) writeUnder(params, [...readUnder(search), item]);
  params.set(itemParam, id);
  params.delete(editParam);
  return toSearch(params);
}

/** The search string with the drawer closed: no item, no group to edit, nothing under it. */
export function closedSearch(search: string): string {
  const params = new URLSearchParams(search);
  for (const name of [itemParam, editParam, underParam]) params.delete(name);
  return toSearch(params);
}

/** The search string one step back: the last item under the one showing takes its place. None where nothing is under it. */
export function backSearch(search: string): string | undefined {
  const under = readUnder(search);
  if (!under.length) return undefined;
  const params = new URLSearchParams(search);
  params.set(itemParam, under[under.length - 1]);
  params.delete(editParam);
  writeUnder(params, under.slice(0, -1));
  return toSearch(params);
}

/** The search string with another item in the place of the one showing, the stack under it kept: Previous and Next. */
export function steppedSearch(search: string, id: string): string {
  const params = new URLSearchParams(search);
  params.set(itemParam, id);
  params.delete(editParam);
  return toSearch(params);
}

export type DrawerTrailValue = {
  /** The names of the items under the one the URL shows, oldest first. */
  under: string[];
  /** The name of the item the URL shows, where it shows one. */
  current?: string;
};

/** The names of the drawer's items, which the app gives, since only it can name an id. Default none. */
export const DrawerTrailContext = createContext<DrawerTrailValue>({ under: [] });

/** The ids each mounted list holds, in order, by list. */
let runs: readonly { key: symbol; ids: readonly string[] }[] = [];
const listeners = new Set<() => void>();
const setRuns = (next: typeof runs) => {
  runs = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const snapshot = () => runs;

/** A list tells the drawer what its rows open, in the order shown, so Previous and Next step through them. */
export function useDrawerRun(ids: readonly string[]) {
  const signature = ids.join(separator);
  useEffect(() => {
    const key = Symbol('run');
    setRuns([...runs, { key, ids: signature ? signature.split(separator) : [] }]);
    return () => setRuns(runs.filter((run) => run.key !== key));
  }, [signature]);
}

/** The ids before and after `item` in the page's list that holds it, the last to mount winning; none where no list does. */
export function useDrawerSteps(item: string | undefined): { previous?: string; next?: string } {
  const all = useSyncExternalStore(subscribe, snapshot, snapshot);
  const run = item === undefined ? undefined : [...all].reverse().find(({ ids }) => ids.includes(item));
  if (!run || item === undefined) return {};
  const at = run.ids.indexOf(item);
  return { previous: run.ids[at - 1], next: run.ids[at + 1] };
}
