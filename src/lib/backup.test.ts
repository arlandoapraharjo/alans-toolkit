import { describe, expect, it, vi } from 'vitest';
import { MAX_BACKUP_BYTES, exportTodos, parseBackup } from './backup';

describe('parseBackup', () => {
  it('rejects invalid JSON', () => {
    expect(() => parseBackup('not json')).toThrow('not valid JSON');
  });

  it('rejects data without a task array', () => {
    expect(() => parseBackup('{}')).toThrow('Expected an array of tasks');
    expect(() => parseBackup('{"todos":"nope"}')).toThrow('Expected an array of tasks');
  });

  it('rejects a file with no valid tasks', () => {
    expect(() => parseBackup('[{"title":""},{"nope":true}]')).toThrow(
      'No valid tasks found in that file'
    );
  });

  it('accepts an empty backup', () => {
    expect(parseBackup('[]')).toEqual([]);
  });

  it('normalizes a bare array and a todos wrapper', () => {
    const task = { title: 'Buy milk', priority: 'high', category: 'Personal' };
    expect(parseBackup(JSON.stringify([task]))[0]).toMatchObject(task);
    expect(parseBackup(JSON.stringify({ todos: [task] }))[0]).toMatchObject(task);
  });

  it('ignores malformed entries but keeps valid ones', () => {
    const result = parseBackup(JSON.stringify([{ title: 'Keep me' }, { title: '' }, null]));
    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe('Keep me');
  });

  it('caps imports at 5000 tasks', () => {
    const many = Array.from({ length: 5100 }, (_, i) => ({ title: `Task ${i}` }));
    expect(parseBackup(JSON.stringify(many))).toHaveLength(5000);
  });

  it('rejects oversized backups before parsing JSON', () => {
    expect(() => parseBackup('x'.repeat(MAX_BACKUP_BYTES + 1))).toThrow(
      'That backup is too large. The limit is 5 MB.'
    );
    const multibyte = 'é'.repeat(Math.ceil(MAX_BACKUP_BYTES / 2) + 1);
    expect(() => parseBackup(multibyte)).toThrow('too large');
  });

  it('rebuilds tasks as fresh objects and ignores prototype-pollution keys', () => {
    const payload =
      '[{"title":"Safe","__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}}}]';
    const result = parseBackup(payload);
    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe('Safe');
    expect(Object.getPrototypeOf(result[0])).toBe(Object.prototype);
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
    expect(Object.prototype).not.toHaveProperty('polluted');
  });
});

describe('exportTodos', () => {
  it('creates and revokes a download URL', async () => {
    const createObjectURL = vi.fn(() => 'blob:mock');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    vi.useFakeTimers();
    const click = vi.fn();
    const anchor = { href: '', download: '', click };
    vi.spyOn(document, 'createElement').mockReturnValue(anchor as unknown as HTMLElement);

    exportTodos([]);
    vi.advanceTimersByTime(1000);

    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(anchor.download).toMatch(/^oc-tasks-\d{4}-\d{2}-\d{2}\.json$/);
    expect(click).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock');
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
});
