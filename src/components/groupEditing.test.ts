import { describe, expect, it } from 'vitest';
import { hasGroupErrors, validateGroup } from './groupEditing';

const groups = [
  { id: 'g-east', name: 'East Region', propertyIds: ['p1', 'p2', 'p3'] },
  { id: 'g-fund', name: 'Fund II', propertyIds: ['p4'] },
  { id: 'g-sub', name: 'Downtown', propertyIds: ['p1'], parentId: 'g-east' },
];

describe('validateGroup', () => {
  it('asks for a name and a property', () => {
    expect(validateGroup({ name: ' ', propertyIds: [] }, groups)).toEqual({ name: 'Give the group a name', properties: 'Choose at least one property' });
  });

  it('refuses a name another group has, ignoring case and spaces', () => {
    expect(validateGroup({ name: 'east  region', propertyIds: ['p1'] }, groups).name).toBe('A group with this name already exists');
    expect(validateGroup({ id: 'g-east', name: 'East Region', propertyIds: ['p1'] }, groups).name).toBeUndefined();
  });

  it('asks for a type when one is given empty', () => {
    expect(validateGroup({ name: 'West', label: ' ', propertyIds: ['p1'] }, groups).label).toBe('Choose a type');
  });

  it('keeps groups two levels deep, a sub-group within its parent', () => {
    expect(validateGroup({ name: 'A', propertyIds: ['p1'], parentId: 'g-sub' }, groups).parentId).toBe('Choose a top-level group');
    expect(validateGroup({ id: 'g-east', name: 'East Region', propertyIds: ['p1'], parentId: 'g-fund' }, groups).parentId).toBe('A group with sub-groups can’t sit under another');
    expect(validateGroup({ name: 'A', propertyIds: ['p4'], parentId: 'g-east' }, groups).properties).toBe('Choose only properties in East Region');
    expect(hasGroupErrors(validateGroup({ name: 'A', propertyIds: ['p2'], parentId: 'g-east' }, groups))).toBe(false);
  });
});
