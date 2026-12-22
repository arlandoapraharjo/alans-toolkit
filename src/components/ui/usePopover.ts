import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

interface UsePopoverOptions {
  menuWidth: number;
  menuHeight: number;
}

/** Shared positioning, outside-click, and scroll-close state for fixed popovers. */
export function usePopover<TMenu extends HTMLElement = HTMLDivElement>({
  menuWidth,
  menuHeight,
}: UsePopoverOptions) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<TMenu>(null);

  const place = useCallback((width: number, height: number) => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const margin = 8;
    const gap = 4;
    const maxTop = Math.max(margin, window.innerHeight - height - margin);
    const below = rect.bottom + gap;
    const above = rect.top - gap - height;
    const top =
      below + height <= window.innerHeight - margin
        ? below
        : Math.min(maxTop, Math.max(margin, above));
    const maxLeft = Math.max(margin, window.innerWidth - width - margin);
    const left = Math.min(Math.max(margin, rect.left), maxLeft);
    setPos({ top, left });
  }, []);

  function openMenu() {
    place(menuWidth, menuHeight);
    setOpen(true);
  }

  function closeMenu(restoreFocus = false) {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }

  useLayoutEffect(() => {
    if (!open) return;
    const menu = menuRef.current;
    place(menu?.offsetWidth || menuWidth, menu?.offsetHeight || menuHeight);
  }, [open, menuWidth, menuHeight, place]);

  useEffect(() => {
    if (!open) return;

    const onDocPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!menuRef.current?.contains(target) && !triggerRef.current?.contains(target)) {
        setOpen(false);
      }
    };

    const onScroll = (e: Event) => {
      const target = e.target as Node | null;
      if (target && menuRef.current?.contains(target)) return;
      setOpen(false);
    };

    const onResize = () => {
      const menu = menuRef.current;
      if (menu) place(menu.offsetWidth || menuWidth, menu.offsetHeight || menuHeight);
    };

    document.addEventListener('pointerdown', onDocPointer);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('pointerdown', onDocPointer);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
  }, [open, menuWidth, menuHeight, place]);

  return { open, pos, triggerRef, menuRef, openMenu, closeMenu };
}
