/**
 * The Properties Scope dialog's filter, as pure functions: which properties a filter keeps, and the filter in words.
 * `ScopePicker` draws it.
 */
import type { ScopeProperty } from './ScopePicker';

/**
 * What the filter holds: criteria that narrow the table, and properties picked by hand. When any are picked they are
 * the filter's set, whatever the criteria now show; otherwise the set is every property the criteria keep.
 */
export type ScopeFilter = {
  /** States, as properties carry them (`TX`). */
  states: string[];
  /** Cities, as properties carry them (`Austin, TX`). */
  cities: string[];
  /** Property types (`Office`). */
  types: string[];
  /** Management companies, as properties carry them. Optional so a filter stored before it still reads. */
  managers?: string[];
  /** Floor area bounds in ft², either left open. */
  minArea?: number;
  maxArea?: number;
  /** Properties picked by hand, in the order they were picked. */
  selected: string[];
};

export const emptyFilter: ScopeFilter = { states: [], cities: [], types: [], managers: [], selected: [] };

export const hasCriteria = (filter: ScopeFilter) =>
  filter.states.length > 0 || filter.cities.length > 0 || filter.types.length > 0 || (filter.managers?.length ?? 0) > 0 || filter.minArea !== undefined || filter.maxArea !== undefined;

/** Whether the filter narrows anything: criteria set or properties picked. */
export const isFilterActive = (filter: ScopeFilter) => hasCriteria(filter) || filter.selected.length > 0;

const inArea = (property: ScopeProperty, filter: Pick<ScopeFilter, 'minArea' | 'maxArea'>) =>
  (filter.minArea === undefined || (property.area !== undefined && property.area >= filter.minArea)) &&
  (filter.maxArea === undefined || (property.area !== undefined && property.area <= filter.maxArea));

/** Whether a property passes the criteria. A location matches its state or its city; a missing value never matches a bound. */
export function matchesCriteria(property: ScopeProperty, filter: ScopeFilter) {
  const located = filter.states.length + filter.cities.length === 0 || (property.state !== undefined && filter.states.includes(property.state)) || (property.city !== undefined && filter.cities.includes(property.city));
  const typed = filter.types.length === 0 || (property.type !== undefined && filter.types.includes(property.type));
  const managed = !filter.managers?.length || (property.managementCompany !== undefined && filter.managers.includes(property.managementCompany));
  return located && typed && managed && inArea(property, filter);
}

/** The filter's set: the picked properties when there are any, else every property the criteria keep, in portfolio order. */
export function filterSet(properties: ScopeProperty[], filter: ScopeFilter) {
  if (filter.selected.length > 0) {
    const picked = new Set(filter.selected);
    return properties.filter((property) => picked.has(property.id));
  }
  return properties.filter((property) => matchesCriteria(property, filter));
}

const number = (value: number) => new Intl.NumberFormat().format(value);
/** An area with its unit, a non-breaking space between them (Rules › Content and layout). */
export const formatArea = (value: number) => `${number(value)} ft²`;

/**
 * What a filter holds, in words, for the chip after the scope button: each
 * criterion's values (one value by name, more as a count: "3 states"), an area bound, and properties picked by hand.
 */
export function describeFilter(filter: ScopeFilter): string[] {
  const parts: string[] = [];
  const named = (values: string[], plural: string) => {
    if (values.length === 1) parts.push(values[0]);
    else if (values.length > 1) parts.push(`${number(values.length)} ${plural}`);
  };
  if (filter.selected.length > 0) parts.push(`${number(filter.selected.length)} picked`);
  named(filter.states, 'states');
  named(filter.cities, 'cities');
  named(filter.types, 'types');
  named(filter.managers ?? [], 'management companies');
  const { minArea, maxArea } = filter;
  if (minArea !== undefined && maxArea !== undefined) parts.push(`${number(minArea)}–${formatArea(maxArea)}`);
  else if (minArea !== undefined) parts.push(`at least ${formatArea(minArea)}`);
  else if (maxArea !== undefined) parts.push(`up to ${formatArea(maxArea)}`);
  return parts;
}

/** One removable chip in the filter row: a filter kind, what it holds, and the filter without it. */
export type FilterChip = { key: string; label: string; clear: ScopeFilter };

/**
 * The filter as one chip per kind, never one per value, in the order the filter view
 * lists them: "State: TX", "Type: 2", "Area: at least 50,000 ft²", and the properties picked by hand as "Picked: 5".
 * Each chip's `clear` is the filter with that kind emptied, so its delete removes that kind alone.
 */
export function filterChips(filter: ScopeFilter): FilterChip[] {
  const chips: FilterChip[] = [];
  const kind = (key: string, label: string, values: string[], clear: Partial<ScopeFilter>) => {
    if (values.length === 0) return;
    chips.push({ key, label: `${label}: ${values.length === 1 ? values[0] : number(values.length)}`, clear: { ...filter, ...clear } });
  };
  kind('states', 'State', filter.states, { states: [] });
  kind('cities', 'City', filter.cities, { cities: [] });
  kind('types', 'Type', filter.types, { types: [] });
  kind('managers', 'Management', filter.managers ?? [], { managers: [] });
  const area = describeFilter({ ...emptyFilter, minArea: filter.minArea, maxArea: filter.maxArea })[0];
  if (area) chips.push({ key: 'area', label: `Area: ${area}`, clear: { ...filter, minArea: undefined, maxArea: undefined } });
  if (filter.selected.length > 0) chips.push({ key: 'selected', label: `Picked: ${number(filter.selected.length)}`, clear: { ...filter, selected: [] } });
  return chips;
}
