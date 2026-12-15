import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { RollingNumber } from './RollingNumber';

afterEach(() => {
  cleanup();
});

describe('RollingNumber', () => {
  it('exposes the numeric value to assistive tech and updates it', () => {
    const { rerender } = render(<RollingNumber value={3} />);
    expect(screen.getByText('3', { selector: '.sr-only' })).toBeTruthy();

    rerender(<RollingNumber value={12} />);
    expect(screen.getByText('12', { selector: '.sr-only' })).toBeTruthy();
  });
});
