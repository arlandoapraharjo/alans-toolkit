import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useCollections } from './useCollections';

beforeEach(() => {
  localStorage.clear();
});

describe('useCollections', () => {
  it('seeds default collections and persists custom additions, renames, and deletions', () => {
    const { result } = renderHook(() => useCollections());
    expect(result.current.collections.map(c => c.name)).toContain('General');

    act(() => {
      expect(result.current.addCollection('Roadmap', 'star')).toBe(true);
    });
    expect(result.current.collections.some(c => c.name === 'Roadmap' && c.icon === 'star')).toBe(
      true
    );

    // Duplicate (case-insensitive) is rejected
    act(() => {
      expect(result.current.addCollection('roadmap')).toBe(false);
    });

    act(() => {
      expect(result.current.renameCollection('Roadmap', 'Goals')).toBe(true);
    });
    expect(result.current.collections.some(c => c.name === 'Goals')).toBe(true);

    // General is protected from rename and deletion
    act(() => {
      expect(result.current.renameCollection('General', 'Other')).toBe(false);
      result.current.deleteCollection('General');
    });
    expect(result.current.collections.some(c => c.name === 'General')).toBe(true);

    act(() => {
      result.current.deleteCollection('Goals');
    });
    expect(result.current.collections.some(c => c.name === 'Goals')).toBe(false);
  });

  it('handles two queued collection updates in the same tick accurately', () => {
    const { result } = renderHook(() => useCollections());

    act(() => {
      expect(result.current.addCollection('Alpha')).toBe(true);
      expect(result.current.addCollection('Alpha')).toBe(false);
      expect(result.current.addCollection('Beta')).toBe(true);
      expect(result.current.renameCollection('Alpha', 'Gamma')).toBe(true);
    });

    const names = result.current.collections.map(c => c.name);
    expect(names).toContain('Gamma');
    expect(names).toContain('Beta');
    expect(names).not.toContain('Alpha');
  });

  it('deduplicates corrupted stored collections case-insensitively', () => {
    localStorage.setItem(
      'oc.collections.v1',
      JSON.stringify([
        { name: 'Work', icon: 'briefcase' },
        { name: 'work', icon: 'star' },
        { name: 'General', icon: 'folder' },
      ])
    );
    const { result } = renderHook(() => useCollections());
    expect(result.current.collections.map(c => c.name)).toEqual(['Work', 'General']);
  });

  it('syncs collections across tabs via storage event', () => {
    const { result } = renderHook(() => useCollections());

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'oc.collections.v1',
          newValue: JSON.stringify([{ name: 'Synced', icon: 'star' }]),
        })
      );
    });

    expect(result.current.collections.map(c => c.name)).toEqual(['Synced', 'General']);
  });

  it('updates auto-matched icons on rename while keeping custom icons', () => {
    const { result } = renderHook(() => useCollections());

    act(() => {
      result.current.addCollection('Misc', 'folder');
      result.current.addCollection('Custom', 'star');
      result.current.renameCollection('Misc', 'Bucket list');
      result.current.renameCollection('Custom', 'Ideas');
    });

    expect(result.current.collections.find(c => c.name === 'Bucket list')?.icon).toBe('bucket');
    expect(result.current.collections.find(c => c.name === 'Ideas')?.icon).toBe('star');
  });

  it('reorders collections and rejects lists that are not a permutation', () => {
    const { result } = renderHook(() => useCollections());

    act(() => {
      result.current.reorderCollections([...result.current.collections].reverse());
    });
    expect(result.current.collections.map(c => c.name)).toEqual([
      'General',
      'Urgent',
      'Design',
      'Personal',
      'Work',
    ]);

    const before = result.current.collections;
    act(() => {
      result.current.reorderCollections(before.slice(0, 2));
      result.current.reorderCollections([{ name: 'Ghost', icon: 'folder' }, ...before.slice(1)]);
    });
    expect(result.current.collections).toBe(before);
  });
});
