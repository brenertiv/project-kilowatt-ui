import { editParam, itemParam, readUnder, writeUnder } from './drawerTrail';

/** A month in the drawer's stack: `monthIndex` from 0. */
export type StackMonth = { year: number; monthIndex: number };

/** How the app writes a month into a drawer item's id. */
export type MonthIds = {
  /** The month an id names; none for any other id. */
  monthOf: (id: string) => StackMonth | undefined;
  /** The same id at another month. */
  atMonth: (id: string, month: StackMonth) => string;
};

/** The drawer's stack, oldest first, and the deepest month in it; none where no month is in the stack. */
export function monthInStack(search: string, { monthOf }: Pick<MonthIds, 'monthOf'>) {
  const item = new URLSearchParams(search).get(itemParam);
  const ids = [...readUnder(search), ...(item ? [item] : [])];
  for (let at = ids.length - 1; at >= 0; at--) {
    const month = monthOf(ids[at]);
    if (month) return { ids, at, month };
  }
  return undefined;
}

/** The search string with every month in the stack moved by `by`, showing the deepest one: what's above it closes. */
export function steppedMonthSearch(search: string, by: number, months: MonthIds): string | undefined {
  const stacked = monthInStack(search, months);
  if (!stacked) return undefined;
  const ids = stacked.ids.slice(0, stacked.at + 1).map((id) => {
    const month = months.monthOf(id);
    if (!month) return id;
    const next = new Date(Date.UTC(month.year, month.monthIndex + by, 1));
    return months.atMonth(id, { year: next.getUTCFullYear(), monthIndex: next.getUTCMonth() });
  });
  const params = new URLSearchParams(search);
  params.set(itemParam, ids[ids.length - 1]);
  params.delete(editParam);
  writeUnder(params, ids.slice(0, -1));
  return `?${params}`;
}
