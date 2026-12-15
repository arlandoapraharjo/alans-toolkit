// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
  it('joins truthy classes', () => {
    expect(cn('a', false, undefined, 'b')).toBe('a b');
  });

  it('lets later Tailwind utilities win', () => {
    expect(cn('px-2 text-muted', 'px-4')).toBe('text-muted px-4');
  });
});
