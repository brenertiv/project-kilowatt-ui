import { describe, expect, it } from 'vitest';
import { backSearch, closedSearch, openedSearch, readUnder, steppedSearch, writeUnder } from './drawerTrail';

describe('the drawer’s stack in the URL', () => {
  it('reads and writes the items under the one showing', () => {
    const params = new URLSearchParams('view=table&item=meter-1');
    writeUnder(params, ['month-2026-03', 'issues']);
    expect(readUnder(`?${params}`)).toEqual(['month-2026-03', 'issues']);
    writeUnder(params, []);
    expect(params.has('under')).toBe(false);
  });

  it('opens an item over the one showing', () => {
    expect(new URLSearchParams(openedSearch('?view=table', 'a')).get('under')).toBeNull();
    const params = new URLSearchParams(openedSearch('?item=b&under=a&edit=g', 'c'));
    expect([params.get('item'), params.get('under'), params.get('edit')]).toEqual(['c', 'a,b', null]);
  });

  it('steps back one item, keeping the page’s own parameters', () => {
    const params = new URLSearchParams(backSearch('?view=table&item=c&edit=g&under=a,b'));
    expect([params.get('item'), params.get('under'), params.get('edit'), params.get('view')]).toEqual(['b', 'a', null, 'table']);
    expect(backSearch('?item=c')).toBeUndefined();
  });

  it('closes the drawer and its stack, and nothing else', () => {
    expect(closedSearch('?view=table&item=x&edit=g&under=a,b')).toBe('?view=table');
    expect(closedSearch('?item=x')).toBe('');
  });

  it('steps to another row or month without touching the stack', () => {
    const params = new URLSearchParams(steppedSearch('?item=a&edit=g&under=m', 'b'));
    expect([params.get('item'), params.get('under'), params.get('edit')]).toEqual(['b', 'm', null]);
  });
});
