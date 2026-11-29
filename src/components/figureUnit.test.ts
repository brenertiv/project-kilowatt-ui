import { describe, expect, it } from 'vitest';
import { figureUnit } from './figureUnit';

describe('figureUnit', () => {
  it('adds USD to a dollar value, before its own unit', () => {
    expect(figureUnit('$37,120,442')).toBe('USD');
    expect(figureUnit('$3.03', 'per sq ft')).toBe('USD per sq ft');
    expect(figureUnit('-$1,200', '/ yr')).toBe('USD / yr');
    expect(figureUnit('US$1,200')).toBe('USD');
  });
  it('leaves other values and a unit that says USD', () => {
    expect(figureUnit('1,200', 'kWh')).toBe('kWh');
    expect(figureUnit('\u2014')).toBeUndefined();
    expect(figureUnit('12 at $4')).toBeUndefined();
    expect(figureUnit('$1,200', 'USD a year')).toBe('USD a year');
  });
});
