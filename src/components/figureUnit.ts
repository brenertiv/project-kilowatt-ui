/**
 * A headline figure's unit: USD for a dollar value, before any unit it already has ("USD per sq ft"). Any other value
 * keeps its own. Every figure card takes it from here (`SourceFigure`, `ExplainedFigure`, `PlainFigure`, the assistant's
 * chart card); tables, sentences, chart labels and chips don't.
 */
const dollarValue = /^[^\d$]*\$\s?\d/;

export function figureUnit(value: string, unit?: string): string | undefined {
  if (!dollarValue.test(value) || /\bUSD\b/.test(`${value} ${unit ?? ''}`)) return unit;
  return unit ? `USD ${unit}` : 'USD';
}
