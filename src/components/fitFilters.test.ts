import { describe, expect, it } from 'vitest';
import { fitFilters } from './fitFilters';

const fit = (available: number, widths = [200, 200, 200, 200]) => fitFilters({ widths, available, fieldWidth: 140, gap: 16 });

describe('fitFilters', () => {
  it('puts every filter on the row when they all fit, with no Filters field', () => {
    expect(fit(864)).toBe(4);
  });
  it('keeps room for the Filters field once anything folds', () => {
    // Four need 864; one short, three go on the row only if the field fits beside them (648 + 156 = 804).
    expect(fit(863)).toBe(3);
    expect(fit(804)).toBe(3);
    expect(fit(803)).toBe(2);
  });
  it('folds from the end, in priority order', () => {
    expect(fit(400)).toBe(1);
    expect(fit(300)).toBe(0);
  });
  it('never skips a wide filter to fit a narrow one after it', () => {
    expect(fitFilters({ widths: [500, 100], available: 400, fieldWidth: 140, gap: 16 })).toBe(0);
  });
  it('fits nothing into nothing', () => {
    expect(fit(0, [])).toBe(0);
    expect(fit(1000, [])).toBe(0);
  });
});
