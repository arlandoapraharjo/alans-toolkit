import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion, Reorder, useDragControls } from 'motion/react';
import { GripVertical, ListChecks, Repeat, Trash2 } from 'lucide-react';
import type { Priority, Todo } from '../../types/todo';
import { cn } from '../../lib/utils';
import { formatDue, isOverdue, todayISO } from '../../lib/date';
import { emitDissolveFromElement } from '../../lib/pixelBurst';
import { useDragClickGuard } from '../../hooks/useDragClickGuard';
import { TaskDetail } from './TaskDetail';

interface TaskRowProps {
  todo: Todo;
  open: boolean;
  selected: boolean;
  focusTitle?: boolean;
  onTitleFocused?: () => void;
  showCategory: boolean;
  categories?: string[];
  reorderable?: boolean;
  onSelect: () => void;
  onOpen: () => void;
  onClose?: () => void;
  onToggle: () => void;
  onDelete: () => void;
  onDuplicate?: () => void;
  onChange: (patch: Partial<Todo>) => void;
}

const PRIORITY_DOT: Record<Priority, string> = {
  high: 'bg-danger',
  medium: 'bg-warning',
  low: 'bg-subtle',
};

export function TaskRow({
  todo,
  open,
  selected,
  focusTitle = false,
  onTitleFocused,
  showCategory,
  categories,
  reorderable = true,
  onSelect,
  onOpen,
  onClose,
  onToggle,
  onDelete,
  onDuplicate,
  onChange,
}: TaskRowProps) {
  const dragControls = useDragControls();
  const clickGuard = useDragClickGuard();
  const today = todayISO();
  const [isTouch] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches
  );
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressOrigin = useRef<{ x: number; y: number } | null>(null);
  const titleRef = useRef<HTMLSpanElement>(null);
  const wasCompleted = useRef(todo.completed);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pulse, setPulse] = useState(0);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    return () => {
      if (longPressTimer.current) clearTimeout(longPressTimer.current);
      if (savedTimer.current) clearTimeout(savedTimer.current);
    };
  }, []);

  useEffect(() => {
    if (todo.completed && !wasCompleted.current) setPulse(p => p + 1);
    wasCompleted.current = todo.completed;
  }, [todo.completed]);

  function requestDelete() {
    emitDissolveFromElement(titleRef.current);
    onDelete();
  }

  function markSaved() {
    setSaved(true);
    if (savedTimer.current) clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(false), 1500);
  }

  function clearLongPress() {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    pressOrigin.current = null;
  }

  function handleGripPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'touch') return;
    clearLongPress();
    pressOrigin.current = { x: e.clientX, y: e.clientY };
    const nativeEvent = e.nativeEvent;
    longPressTimer.current = setTimeout(() => {
      longPressTimer.current = null;
      dragControls.start(nativeEvent);
    }, 180);
  }

  function handleGripPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!pressOrigin.current || !longPressTimer.current) return;
    const dx = Math.abs(e.clientX - pressOrigin.current.x);
    const dy = Math.abs(e.clientY - pressOrigin.current.y);
    if (dx > 6 || dy > 6) clearLongPress();
  }

  const rowBody = (
    <>
      {isTouch && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 flex items-center justify-end bg-danger/15 px-4 text-xs font-medium text-danger"
        >
          Delete
        </div>
      )}
      <motion.div
        drag={isTouch ? 'x' : false}
        dragDirectionLock
        dragConstraints={{ left: -120, right: 0 }}
        dragElastic={{ left: 0.2, right: 0 }}
        dragSnapToOrigin
        onDragEnd={(_e, info) => {
          if (info.offset.x <= -72 || info.velocity.x <= -400) {
            requestDelete();
          }
        }}
        className={cn(
          'relative flex min-h-11 items-center gap-2 border px-3 pr-2 transition-colors sm:gap-2.5',
          open ? 'rounded-t-lg rounded-b-none' : 'rounded-lg',
          selected
            ? 'border-accent-strong/45 bg-surface-hover'
            : 'border-border bg-surface hover:border-border-strong hover:bg-surface-hover'
        )}
      >
        {pulse > 0 && (
          <span
            key={`wash-${pulse}`}
            aria-hidden
            className={cn(
              'row-wash pointer-events-none absolute inset-0 bg-accent/10',
              open ? 'rounded-t-lg' : 'rounded-lg'
            )}
          />
        )}
        {selected && (
          <motion.span
            layoutId="task-selected"
            transition={{ type: 'spring', stiffness: 480, damping: 38 }}
            className="absolute inset-y-2.5 left-1 w-0.5 rounded-full bg-accent-strong"
            aria-hidden
          />
        )}

        {reorderable && (
          <div
            aria-hidden
            onPointerDown={handleGripPointerDown}
            onPointerMove={handleGripPointerMove}
            onPointerUp={clearLongPress}
            onPointerCancel={clearLongPress}
            className={cn(
              '-ml-1 flex cursor-grab touch-none items-center justify-center text-subtle transition-opacity hover:text-fg active:cursor-grabbing',
              isTouch
                ? 'h-11 w-7 opacity-75'
                : 'h-7 w-4 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
            )}
          >
            <GripVertical className="h-3.5 w-3.5" strokeWidth={1.75} />
          </div>
        )}

        <button
          type="button"
          data-pixel-burst={!todo.completed ? 'own' : undefined}
          aria-label={todo.completed ? 'Mark task active' : 'Mark task completed'}
          onClick={e => {
            e.stopPropagation();
            onToggle();
          }}
          className={cn(
            'flex shrink-0 items-center justify-center',
            isTouch ? '-mx-1.5 h-11 w-11' : '-m-1 h-6 w-6'
          )}
        >
          <motion.span
            initial={false}
            animate={todo.completed ? { scale: [1, 0.9, 1.06, 1] } : { scale: 1 }}
            transition={
              todo.completed
                ? { duration: 0.34, times: [0, 0.3, 0.7, 1], ease: 'easeOut' }
                : { duration: 0.14 }
            }
            className={cn(
              'relative flex h-4 w-4 items-center justify-center rounded-xs border transition-colors',
              todo.completed
                ? 'border-accent bg-accent text-accent-fg'
                : 'border-border-strong hover:border-muted'
            )}
          >
            {pulse > 0 && (
              <span
                key={`ring-${pulse}`}
                aria-hidden
                className="check-ring pointer-events-none absolute -inset-px rounded-xs border border-accent-strong"
              />
            )}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3 w-3"
              aria-hidden
            >
              <motion.path
                d="M5 12.5L10 17.5L19 7.5"
                initial={false}
                animate={{ pathLength: todo.completed ? 1 : 0, opacity: todo.completed ? 1 : 0 }}
                transition={{
                  pathLength: { duration: 0.2, ease: 'easeOut' },
                  opacity: { duration: 0.1 },
                }}
              />
            </svg>
          </motion.span>
        </button>

        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            onSelect();
            onOpen();
          }}
          aria-expanded={open}
          className="min-w-0 flex-1 text-left"
        >
          <span
            className={cn(
              'block truncate text-sm transition-colors duration-150',
              todo.completed ? 'text-muted' : 'text-fg'
            )}
          >
            <span ref={titleRef} data-dissolve className="strike" data-done={todo.completed}>
              {todo.title}
            </span>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2.5">
          {todo.subtasks && todo.subtasks.length > 0 && (() => {
            const doneCount = todo.subtasks.filter(s => s.completed).length;
            const totalCount = todo.subtasks.length;
            const allDone = !todo.completed && doneCount === totalCount;
            return (
              <span
                aria-label={`${doneCount} of ${totalCount} subtasks completed`}
                className={cn(
                  'inline-flex items-center gap-1 font-mono text-[11px] tabular-nums',
                  allDone ? 'text-success' : 'text-muted'
                )}
              >
                <ListChecks
                  className={cn('h-3 w-3', allDone ? 'text-success' : 'text-subtle')}
                  strokeWidth={1.75}
                />
                {doneCount}/{totalCount}
              </span>
            );
          })()}
          {showCategory && (
            <span className="hidden text-[11px] text-subtle md:inline">{todo.category}</span>
          )}
          {todo.recurrence && (
            <span
              role="img"
              aria-label={`Repeats ${todo.recurrence}`}
              title={`Repeats ${todo.recurrence}`}
              className="inline-flex items-center text-subtle"
            >
              <Repeat className="h-3 w-3" strokeWidth={1.75} />
            </span>
          )}
          {todo.dueDate && (
            <span
              className={cn(
                'text-[11px]',
                !todo.completed && isOverdue(todo.dueDate)
                  ? 'text-danger'
                  : !todo.completed && todo.dueDate === today
                    ? 'text-accent-strong'
                    : 'text-subtle'
              )}
            >
              {formatDue(todo.dueDate)}
            </span>
          )}
          {todo.estimatedTime && (
            <span className="font-mono text-[11px] tabular-nums text-subtle">
              {todo.estimatedTime}
            </span>
          )}
          <span
            key={todo.priority}
            role="img"
            aria-label={`${todo.priority} priority`}
            title={`${todo.priority} priority`}
            className={cn('dot-pop h-1.5 w-1.5 rounded-full', PRIORITY_DOT[todo.priority])}
          />
        </div>

        <button
          type="button"
          aria-label="Delete task"
          onClick={e => {
            e.stopPropagation();
            requestDelete();
          }}
          className={cn(
            'flex shrink-0 items-center justify-center rounded-full text-subtle transition-[opacity,background-color,color] duration-150 hover:bg-fg/10 hover:text-danger focus-visible:opacity-100',
            isTouch
              ? 'h-11 w-11 opacity-100'
              : 'h-7 w-7 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100',
            selected && 'opacity-100'
          )}
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </motion.div>

      <AnimatePresence initial={false}>
        {open && (
          <TaskDetail
            key="detail"
            todo={todo}
            categories={categories}
            saved={saved}
            focusTitle={focusTitle}
            onTitleFocused={onTitleFocused}
            onChange={onChange}
            onEdit={markSaved}
            onDuplicate={onDuplicate}
            onDelete={requestDelete}
            onClose={onClose}
          />
        )}
      </AnimatePresence>
    </>
  );

  const rowTransition = {
    height: { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const },
    opacity: { duration: 0.14, ease: 'easeOut' as const },
  };

  if (!reorderable) {
    return (
      <motion.li
        aria-current={selected ? 'true' : undefined}
        layout="position"
        id={`task-${todo.id}`}
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        transition={rowTransition}
        className="group relative overflow-hidden rounded-lg"
      >
        <div className="pb-1.5">{rowBody}</div>
      </motion.li>
    );
  }

  return (
    <Reorder.Item
      aria-current={selected ? 'true' : undefined}
      value={todo}
      id={`task-${todo.id}`}
      dragListener={!isTouch}
      dragControls={dragControls}
      {...clickGuard}
      layout="position"
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={rowTransition}
      whileDrag={{ zIndex: 30, boxShadow: '0 12px 32px rgb(0 0 0 / 0.24)' }}
      className="group relative overflow-hidden rounded-lg"
    >
      <div className="pb-1.5">{rowBody}</div>
    </Reorder.Item>
  );
}
