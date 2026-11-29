import { describe, expect, it } from 'vitest';
import { fitTabs } from './fitTabs';

const widths = [90, 110, 120, 100, 100];

describe('fitTabs', () => {
  it('shows every tab, with no room kept for the menu, where they fit', () => {
    expect(fitTabs({ widths, available: 520, moreWidth: 70, current: 0 })).toEqual([0, 1, 2, 3, 4]);
  });
  it('folds from the end beside the menu where they don’t', () => {
    expect(fitTabs({ widths, available: 519, moreWidth: 70, current: 0 })).toEqual([0, 1, 2, 3]);
    expect(fitTabs({ widths, available: 280, moreWidth: 70, current: 0 })).toEqual([0, 1]);
  });
  it('keeps the open tab on the strip, in its place', () => {
    expect(fitTabs({ widths, available: 280, moreWidth: 70, current: 4 })).toEqual([0, 4]);
    expect(fitTabs({ widths, available: 120, moreWidth: 70, current: 3 })).toEqual([3]);
  });
  it('never folds a tab that fits past one that doesn’t', () => {
    expect(fitTabs({ widths: [50, 200, 20], available: 200, moreWidth: 60, current: 0 })).toEqual([0]);
  });
});
