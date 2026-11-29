import { describe, expect, it } from 'vitest';
import { readUnder } from './drawerTrail';
import { monthInStack, steppedMonthSearch, type MonthIds } from './monthStack';

const months: MonthIds = {
  monthOf: (id) => {
    const match = /^month-.*-(\d{4})-(\d{2})$/.exec(id);
    return match ? { year: Number(match[1]), monthIndex: Number(match[2]) - 1 } : undefined;
  },
  atMonth: (id, { year, monthIndex }) => id.replace(/\d{4}-\d{2}$/, `${year}-${String(monthIndex + 1).padStart(2, '0')}`),
};

describe('the month bar', () => {
  it('finds the deepest month in the drawer’s stack, and none without one', () => {
    expect(monthInStack('?item=issue-1&under=month-a-2026-03', months)?.month).toEqual({ year: 2026, monthIndex: 2 });
    expect(monthInStack('?item=issue-1', months)).toBeUndefined();
  });

  it('steps every month in the stack together and returns to the deepest month', () => {
    const stepped = steppedMonthSearch('?item=issue-1&under=month-all-2026-03,month-a-2026-03&edit=g', 1, months)!;
    expect(new URLSearchParams(stepped).get('item')).toBe('month-a-2026-04');
    expect(readUnder(stepped)).toEqual(['month-all-2026-04']);
    expect(new URLSearchParams(stepped).has('edit')).toBe(false);
  });

  it('crosses the year', () => {
    expect(new URLSearchParams(steppedMonthSearch('?item=month-a-2026-01', -1, months)).get('item')).toBe('month-a-2025-12');
  });
});
