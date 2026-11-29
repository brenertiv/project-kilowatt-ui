import { describe, expect, it } from 'vitest';
import type { ScopeProperty } from './ScopePicker';
import { describeFilter, emptyFilter, filterChips, filterSet, formatArea, isFilterActive, matchesCriteria } from './scopeFilterModel';

const all: ScopeProperty[] = [
  { id: 'a', name: 'Harbor Tower', city: 'Austin, TX', state: 'TX', type: 'Office', area: 120_000, managementCompany: 'Crestline' },
  { id: 'b', name: 'Elm Plaza', city: 'Austin, TX', state: 'TX', type: 'Office', area: 40_000, managementCompany: 'Oakmont' },
  { id: 'c', name: 'Dallas Yard', city: 'Dallas, TX', state: 'TX', type: 'Industrial', area: 300_000 },
  { id: 'd', name: 'Lake Works', city: 'Columbus, OH', state: 'OH', type: 'Retail', area: 60_000 },
  { id: 'e', name: 'Pine Court', city: 'Denver, CO', state: 'CO', type: 'Industrial' },
  { id: 'f', name: 'Bay Point', city: 'Miami, FL', state: 'FL', type: 'Retail', area: 50_000 },
];

describe('the scope filter', () => {
  it('matches a location by state or city, and never matches a missing area against a bound', () => {
    expect(matchesCriteria(all[0], { ...emptyFilter, states: ['TX'] })).toBe(true);
    expect(matchesCriteria(all[3], { ...emptyFilter, cities: ['Austin, TX'] })).toBe(false);
    expect(matchesCriteria(all[4], { ...emptyFilter, minArea: 1 })).toBe(false);
  });
  it('keeps the picked properties when there are any, otherwise what the criteria keep', () => {
    expect(filterSet(all, { ...emptyFilter, types: ['Office'] }).map((p) => p.id)).toEqual(['a', 'b']);
    expect(filterSet(all, { ...emptyFilter, types: ['Office'], selected: ['d', 'a'] }).map((p) => p.id)).toEqual(['a', 'd']);
    expect(isFilterActive(emptyFilter)).toBe(false);
  });
});

describe('the management company criterion and the filter in words', () => {
  it('keeps only properties managed by a chosen company, and never one with none on record', () => {
    expect(filterSet(all, { ...emptyFilter, managers: ['Crestline'] }).map((p) => p.id)).toEqual(['a']);
    expect(isFilterActive({ ...emptyFilter, managers: ['Oakmont'] })).toBe(true);
  });
  it('still reads a filter stored before the criterion existed', () => {
    const old = { ...emptyFilter, managers: undefined };
    expect(filterSet(all, { ...old, states: ['TX'] }).map((p) => p.id)).toEqual(['a', 'b', 'c']);
  });
  it('names one value, counts several, and words an area bound', () => {
    expect(describeFilter({ ...emptyFilter, states: ['TX'], types: ['Office', 'Retail'], managers: ['Crestline'], minArea: 50_000 })).toEqual(['TX', '2 types', 'Crestline', `at least ${formatArea(50_000)}`]);
    expect(describeFilter({ ...emptyFilter, selected: ['a', 'b'] })).toEqual(['2 picked']);
  });
});

describe('the filter row’s chips', () => {
  const filter = { ...emptyFilter, states: ['TX'], types: ['Office', 'Retail'], minArea: 50_000, selected: ['a'] };
  it('gives one chip per kind, naming one value and counting several', () => {
    expect(filterChips(filter).map((c) => c.label)).toEqual(['State: TX', 'Type: 2', `Area: at least ${formatArea(50_000)}`, 'Picked: 1']);
  });
  it('clears only its own kind', () => {
    const [state, , area] = filterChips(filter);
    expect(state.clear).toEqual({ ...filter, states: [] });
    expect(area.clear).toEqual({ ...filter, minArea: undefined, maxArea: undefined });
    expect(filterChips(emptyFilter)).toEqual([]);
  });
});
