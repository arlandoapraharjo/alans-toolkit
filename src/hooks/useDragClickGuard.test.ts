import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useDragClickGuard } from './useDragClickGuard';

function clickEvent() {
  return { preventDefault: vi.fn(), stopPropagation: vi.fn() } as unknown as Parameters<
    ReturnType<typeof useDragClickGuard>['onClickCapture']
  >[0];
}

describe('useDragClickGuard', () => {
  it('swallows the click that follows a drag', () => {
    const { result } = renderHook(() => useDragClickGuard());
    const event = clickEvent();

    act(() => result.current.onDragStart());
    act(() => result.current.onClickCapture(event));

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(event.stopPropagation).toHaveBeenCalledTimes(1);
  });

  it('allows ordinary clicks and re-arms after a drag without a click', () => {
    const { result } = renderHook(() => useDragClickGuard());
    const plain = clickEvent();
    act(() => result.current.onClickCapture(plain));
    expect(plain.preventDefault).not.toHaveBeenCalled();

    act(() => result.current.onDragStart());
    act(() => result.current.onPointerDownCapture());
    const next = clickEvent();
    act(() => result.current.onClickCapture(next));
    expect(next.preventDefault).not.toHaveBeenCalled();
  });
});
