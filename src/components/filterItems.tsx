/**
 * Builders from a filter's state to a `FilterBarItem` with its control, by what kind of filter it is. Each gives the
 * item its value on the row, whether it's set and what Clear does.
 */
import type { ReactNode } from 'react';
import Stack from '@mui/material/Stack';
import type { FilterBarItem } from './FilterBar';
import { ChecklistFilter, RadioListFilter, SegmentFilter, TogglesFilter, type RadioOption, type ToggleOption } from './FilterControls';
import { listSummary, type FilterGroup, type FilterOption } from './filterModel';

type Base = { id: string; label: string; width?: number };

const sameSet = <T,>(a: readonly T[], b: readonly T[]) => a.length === b.length && a.every((v) => b.includes(v));

/**
 * Pick several, as a checklist, searchable past eight options; nothing chosen is all. `fallback` is a default other
 * than nothing chosen (everyone but the deactivated): the filter counts as set only away from it, Clear returns it
 * there, and `fallbackSummary` names it on the row ("All but Deactivated").
 */
export function listItem<T extends string>({ id, label, width, options, value, onChange, allLabel, search, groups, fallback, fallbackSummary }: Base & { options: readonly FilterOption<T>[]; value: readonly T[]; onChange: (next: T[]) => void; allLabel: string; search?: boolean; groups?: readonly FilterGroup<T>[]; fallback?: readonly T[]; fallbackSummary?: string }): FilterBarItem {
  const atFallback = fallback ? sameSet(value, fallback) : value.length === 0;
  return {
    id,
    label,
    width,
    summary: (atFallback && fallbackSummary) || (groups?.find((g) => g.values.length === value.length && g.values.every((v) => value.includes(v)))?.label ?? listSummary(value, options, allLabel)),
    set: !atFallback,
    onClear: () => onChange(fallback ? [...fallback] : []),
    control: <ChecklistFilter label={label} options={options} value={value} onChange={onChange} allLabel={allLabel} search={search} groups={groups} />,
  };
}

/** Two to six exclusive choices, or a threshold's steps, as segmented buttons; `fallback` is its default. */
export function segmentItem<T extends string>({ id, label, width, options, value, fallback, onChange }: Base & { options: readonly FilterOption<T>[]; value: T; fallback: T; onChange: (next: T) => void }): FilterBarItem {
  return { id, label, width, summary: options.find((o) => o.value === value)?.label ?? value, set: value !== fallback, onClear: () => onChange(fallback), control: <SegmentFilter label={label} options={options} value={value} onChange={onChange} /> };
}

/** One choice from a long list, as radio buttons; `fallback` is its default, `after` anything under the list. */
export function radioItem<T extends string>({ id, label, width, options, value, fallback, onChange, after }: Base & { options: readonly RadioOption<T>[]; value: T; fallback: T; onChange: (next: T) => void; after?: ReactNode }): FilterBarItem {
  return {
    id,
    label,
    width,
    summary: options.find((o) => o.value === value)?.label ?? value,
    set: value !== fallback,
    onClear: () => onChange(fallback),
    control: (
      <Stack sx={{ gap: 2 }}>
        <RadioListFilter label={label} options={options} value={value} onChange={onChange} />
        {after}
      </Stack>
    ),
  };
}

/** One choice from a plain list, as a select, each option with a `detail` at its right; `fallback` is its default. */
export function menuItem<T extends string>({ id, label, width, options, value, fallback, onChange }: Base & { options: readonly { value: T; label: string; detail?: string }[]; value: T; fallback: T; onChange: (next: T) => void }): FilterBarItem {
  // The select hands back one of `options`' values.
  return { id, label, width, set: value !== fallback, onClear: () => onChange(fallback), menu: { value, options: [...options], onChange: (next) => onChange(next as T) } };
}

/** A yes/no, as a toggle on the row and a switch inside the Filters field; `fallback` is its default, and `disabled` is for one that can't apply to what's shown. */
export function toggleItem({ id, label, checked, onChange, fallback = false, disabled = false }: Omit<Base, 'width'> & { checked: boolean; onChange: (next: boolean) => void; fallback?: boolean; disabled?: boolean }): FilterBarItem {
  return { id, label, set: checked !== fallback, onClear: () => onChange(fallback), toggle: { checked, onChange, disabled } };
}

/** Several yeses and nos under one name, as checkboxes; each keeps its own default. Its value on the row names the ones on. */
export function togglesItem({ id, label, width, options }: Base & { options: readonly ToggleOption[] }): FilterBarItem {
  const on = options.filter((o) => o.checked);
  const away = options.filter((o) => !o.disabled && o.checked !== (o.fallback ?? false));
  return {
    id,
    label,
    width,
    summary: on.length === 0 ? 'None' : on.length === 1 ? on[0].label : on.map((o) => o.short ?? o.label).join(', '),
    set: away.length > 0,
    onClear: () => away.forEach((o) => o.onChange(o.fallback ?? false)),
    control: <TogglesFilter label={label} options={options} />,
  };
}
