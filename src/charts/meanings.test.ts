// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { actionStatuses, actionTypes, utilityBillTypes } from '../fixtures/data';
import { meaningColor, scoreBands, utilitySlots, workOrderStatusIntents, workOrderTypeSlots, workspaceTypeSlots } from './meanings';

/** The six slots any chart shares, and every slot with the three utility-only ones after them. */
const shared = 6;
const total = 9;

describe.each([
  ['utilitySlots', utilitySlots, total],
  ['workOrderTypeSlots', workOrderTypeSlots, shared],
  ['workspaceTypeSlots', workspaceTypeSlots, shared],
])('%s', (_name, slots, series) => {
  it('gives each meaning its own series slot', () => {
    const taken = Object.values(slots);
    expect(new Set(taken).size).toBe(taken.length);
    for (const slot of taken) expect(slot).toBeGreaterThanOrEqual(0);
    for (const slot of taken) expect(slot).toBeLessThan(series);
  });
});

describe('meanings', () => {
  it('cover every utility type and work-order status the API serves', () => {
    for (const { name } of utilityBillTypes) expect(utilitySlots, name).toHaveProperty([name]);
    for (const { name } of actionStatuses) expect(workOrderStatusIntents, name).toHaveProperty([name]);
    // Survey, the seventh, is drawn neutral: the palette has six series slots.
    expect(actionTypes.filter(({ name }) => !(name in workOrderTypeSlots)).map(({ name }) => name)).toEqual(['Survey']);
  });

  it('give electricity, natural gas and water the utility-only slots, and nothing else', () => {
    expect([utilitySlots.Electricity, utilitySlots['Natural Gas'], utilitySlots.Water]).toEqual([6, 7, 8]);
    for (const slots of [workOrderTypeSlots, workspaceTypeSlots]) for (const slot of Object.values(slots)) expect(slot).toBeLessThan(shared);
  });

  it('draw a meaning without a slot as neutral', () => {
    expect(meaningColor(utilitySlots, 'Natural Gas')).toEqual({ slot: 7 });
    expect(meaningColor(utilitySlots, 'Gas natural')).toEqual({ neutral: true });
  });

  it('read scores in bands that cover 0 to 100 without a gap, best first', () => {
    expect(scoreBands[0].to).toBe(100);
    expect(scoreBands[scoreBands.length - 1].from).toBe(0);
    for (let i = 1; i < scoreBands.length; i++) expect(scoreBands[i].to).toBe(scoreBands[i - 1].from);
  });
});
