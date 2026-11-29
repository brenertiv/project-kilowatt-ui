/**
 * What a filter holds, as pure functions, with one meaning of "all" everywhere: an empty selection filters nothing,
 * and choosing every option is the same as choosing none, so it is stored as none. `FilterControls` draws it.
 */
import type { IconName } from '../icons';

/** One option of a filter. */
export type FilterOption<T extends string = string> = {
  /** Identifies the option. */
  value: T;
  /** Its name. */
  label: string;
  /** How many rows it holds, where the page can count them. An option with none is disabled, unless it's chosen. */
  count?: number;
  /** An icon before its name. */
  icon?: IconName;
};

/** A named set of a checklist's options that one tick chooses together. */
export type FilterGroup<T extends string = string> = {
  /** Identifies the group. */
  id: string;
  /** Its name. */
  label: string;
  /** The options it holds. */
  values: readonly T[];
};

/** Turns one option on or off in a selection, storing every option chosen as none (all). */
export function toggled<T extends string>(value: readonly T[], option: T, all: readonly T[]): T[] {
  const next = value.includes(option) ? value.filter((v) => v !== option) : [...value, option];
  return next.length >= all.length ? [] : all.filter((v) => next.includes(v));
}

/** Turns a group's options on, or off when they're all on, storing every option chosen as none (all). */
export function groupToggled<T extends string>(value: readonly T[], group: FilterGroup<T>, all: readonly T[]): T[] {
  const on = group.values.every((v) => value.includes(v));
  const next = on ? value.filter((v) => !group.values.includes(v)) : [...value, ...group.values.filter((v) => !value.includes(v))];
  return next.length >= all.length ? [] : all.filter((v) => next.includes(v));
}

/** What a selection reads as on the row: the "all" name, one option's name, two, or the first and how many more. */
export function listSummary<T extends string>(value: readonly T[], options: readonly FilterOption<T>[], allLabel: string) {
  if (!value.length) return allLabel;
  const names = options.filter((o) => value.includes(o.value)).map((o) => o.label);
  if (names.length <= 2) return names.join(', ');
  return `${names[0]} +${new Intl.NumberFormat().format(names.length - 1)}`;
}

/** How many rows hold each value, for a filter's options: `of` gives a row's value, or values. */
export function countBy<R, T extends string>(rows: readonly R[], of: (row: R) => T | readonly T[] | undefined | null): Map<T, number> {
  const counts = new Map<T, number>();
  for (const row of rows) {
    const got = of(row);
    if (got == null) continue;
    for (const value of (Array.isArray(got) ? got : [got]) as T[]) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
}

/** Options with their counts from `countBy`, where the page can count them. */
export const withCounts = <T extends string>(options: readonly FilterOption<T>[], counts: Map<T, number>): FilterOption<T>[] => options.map((o) => ({ ...o, count: counts.get(o.value) ?? 0 }));

/** Whether an option holds no rows, so it's disabled rather than hidden; a chosen one stays on, so it can be unchosen. */
export const isEmptyOption = (option: FilterOption, chosen: boolean) => option.count === 0 && !chosen;
