import { useCallback, useRef, type MouseEvent as ReactMouseEvent } from 'react';

/**
 * Browser click events fire after a drag release. Swallow the first one so
 * reordering a row does not also activate the row's button underneath.
 */
export function useDragClickGuard() {
  const swallowClick = useRef(false);

  const onPointerDownCapture = useCallback(() => {
    swallowClick.current = false;
  }, []);

  const onDragStart = useCallback(() => {
    swallowClick.current = true;
  }, []);

  const onClickCapture = useCallback((e: ReactMouseEvent<HTMLElement>) => {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    e.preventDefault();
    e.stopPropagation();
  }, []);

  return { onPointerDownCapture, onDragStart, onClickCapture };
}
