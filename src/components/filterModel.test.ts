import { describe, expect, it } from 'vitest';
import { countBy, groupToggled, isEmptyOption, listSummary, toggled, withCounts } from './filterModel';

const all = ['a', 'b', 'c'] as const;
const options = all.map((v) => ({ value: v, label: v.toUpperCase() }));

describe('a filter’s selection', () => {
  it('stores every option chosen as none, and keeps the options in order', () => {
    expect(toggled([], 'b', all)).toEqual(['b']);
    expect(toggled(['c'], 'a', all)).toEqual(['a', 'c']);
    expect(toggled(['a', 'b'], 'c', all)).toEqual([]);
    expect(toggled(['a'], 'a', all)).toEqual([]);
  });
  it('chooses a group’s options together, and unchooses them when they’re all on', () => {
    const group = { id: 'ab', label: 'A and B', values: ['a', 'b'] as const };
    expect(groupToggled(['a'], group, all)).toEqual(['a', 'b']);
    expect(groupToggled(['a', 'b'], group, all)).toEqual([]);
    expect(groupToggled(['c'], group, all)).toEqual([]);
  });
  it('reads as the “all” name, one or two names, or the first and how many more', () => {
    expect(listSummary([], options, 'All')).toBe('All');
    expect(listSummary(['b'], options, 'All')).toBe('B');
    expect(listSummary(['a', 'c'], options, 'All')).toBe('A, C');
    expect(listSummary(['a', 'b', 'c'], options, 'All')).toBe('A +2');
  });
  it('counts rows per value, a row holding one or several, and disables an empty option unless it’s chosen', () => {
    const counts = countBy([{ v: 'a' }, { v: 'a' }, { v: ['a', 'b'] }, { v: null }], (r) => r.v as string | string[] | null);
    expect(withCounts(options, counts as Map<'a' | 'b' | 'c', number>).map((o) => o.count)).toEqual([3, 1, 0]);
    expect(isEmptyOption({ value: 'c', label: 'C', count: 0 }, false)).toBe(true);
    expect(isEmptyOption({ value: 'c', label: 'C', count: 0 }, true)).toBe(false);
  });
});
