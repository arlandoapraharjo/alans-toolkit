import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Plus, Repeat, X } from 'lucide-react';
import type { Category, Priority, RecurrenceRule, Subtask, Todo } from '../../types/todo';
import { CATEGORIES, RECURRENCES, uid } from '../../lib/tasks';
import { ChipSelect, type ChipOption } from '../ui/ChipSelect';
import { DatePicker } from '../ui/DatePicker';
import { EstimateCombobox } from '../ui/EstimateCombobox';

interface TaskDetailProps {
  todo: Todo;
  categories?: Category[];
  saved: boolean;
  onChange: (patch: Partial<Todo>) => void;
  onEdit: () => void;
}

const PRIORITY_OPTIONS: ChipOption<Priority>[] = [
  { value: 'low', label: 'Low', dotClass: 'bg-subtle' },
  { value: 'medium', label: 'Medium', dotClass: 'bg-warning' },
  { value: 'high', label: 'High', dotClass: 'bg-danger' },
];
const RECURRENCE_OPTIONS: ChipOption<'' | RecurrenceRule>[] = [
  { value: '', label: 'No repeat' },
  ...RECURRENCES.map(r => ({ value: r, label: r.charAt(0).toUpperCase() + r.slice(1) })),
];
// Same quiet chip language as the composer: no border or fill until hover.
const CHIP_CLASS =
  'h-6 rounded-full border-transparent bg-transparent px-2 hover:border-transparent hover:bg-surface-hover';

export function TaskDetail({
  todo,
  categories = CATEGORIES,
  saved,
  onChange,
  onEdit,
}: TaskDetailProps) {
  const categoryOptions: ChipOption<Category>[] = categories.map(c => ({ value: c, label: c }));
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [addingSubtask, setAddingSubtask] = useState(false);
  const subtaskInputRef = useRef<HTMLInputElement>(null);
  const notesRef = useRef<HTMLTextAreaElement>(null);
  const subtasks = todo.subtasks ?? [];

  useEffect(() => {
    if (addingSubtask) subtaskInputRef.current?.focus();
  }, [addingSubtask]);

  useEffect(() => {
    const el = notesRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }, [todo.notes]);

  function updateSubtasks(next: Subtask[]) {
    onChange({ subtasks: next.length ? next : undefined });
    onEdit();
  }

  function addSubtask() {
    const title = subtaskDraft.trim().slice(0, 150);
    if (!title) return;
    updateSubtasks([...subtasks, { id: uid(), title, completed: false }]);
    setSubtaskDraft('');
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -8, scaleY: 0.94 }}
      animate={{ opacity: 1, y: 0, scaleY: 1 }}
      exit={{ opacity: 0, y: -4, scaleY: 0.97, transition: { duration: 0.14, ease: 'easeOut' } }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      style={{ transformOrigin: 'top' }}
      className="space-y-1.5 rounded-b-lg border border-t-0 border-border bg-surface px-3 pb-3 pt-0.5"
    >
      <div className="space-y-0.5" aria-label="Subtasks">
        {subtasks.length > 0 && (
          <ul className="space-y-0.5">
            {subtasks.map(sub => (
              <li key={sub.id} className="group/sub flex items-center gap-2 rounded-full px-1.5 py-0.5 hover:bg-surface-hover">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={sub.completed}
                  aria-label={`Toggle subtask ${sub.title}`}
                  onClick={() =>
                    updateSubtasks(
                      subtasks.map(s => (s.id === sub.id ? { ...s, completed: !s.completed } : s))
                    )
                  }
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-xs border transition-colors ${
                    sub.completed
                      ? 'border-accent bg-accent text-accent-fg'
                      : 'border-border-strong bg-transparent hover:border-muted'
                  }`}
                >
                  {sub.completed && <Check className="h-3 w-3" strokeWidth={2.5} />}
                </button>
                <input
                  type="text"
                  value={sub.title}
                  maxLength={150}
                  aria-label="Subtask title"
                  onChange={e =>
                    updateSubtasks(
                      subtasks.map(s => (s.id === sub.id ? { ...s, title: e.target.value } : s))
                    )
                  }
                  onBlur={() => {
                    if (!sub.title.trim()) {
                      updateSubtasks(subtasks.filter(s => s.id !== sub.id));
                    }
                  }}
                  className={`min-w-0 flex-1 rounded-sm bg-transparent px-1 text-[13px] ${
                    sub.completed ? 'text-muted line-through' : 'text-fg'
                  }`}
                />
                <button
                  type="button"
                  aria-label={`Remove subtask ${sub.title}`}
                  onClick={() => updateSubtasks(subtasks.filter(s => s.id !== sub.id))}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-subtle opacity-0 transition-opacity hover:text-danger focus-visible:opacity-100 group-hover/sub:opacity-100"
                >
                  <X className="h-3 w-3" strokeWidth={2} />
                </button>
              </li>
            ))}
          </ul>
        )}

        {addingSubtask ? (
          <div className="flex items-center gap-2 px-1 py-0.5">
            <span aria-hidden className="h-4 w-4 shrink-0" />
            <input
              ref={subtaskInputRef}
              type="text"
              value={subtaskDraft}
              maxLength={150}
              onChange={e => setSubtaskDraft(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSubtask();
                }
                if (e.key === 'Escape') {
                  e.preventDefault();
                  e.stopPropagation();
                  setSubtaskDraft('');
                  setAddingSubtask(false);
                }
              }}
              onBlur={() => {
                addSubtask();
                setAddingSubtask(false);
              }}
              placeholder="Add a subtask…"
              aria-label="New subtask title"
              className="min-w-0 flex-1 bg-transparent px-1 text-[13px] text-fg placeholder:text-subtle"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAddingSubtask(true)}
            className="flex items-center gap-2 rounded-full px-2 py-1 text-[13px] text-muted transition-colors hover:bg-surface-hover hover:text-fg"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            Add a subtask
          </button>
        )}
      </div>

      <textarea
        ref={notesRef}
        value={todo.notes ?? ''}
        maxLength={5000}
        rows={1}
        placeholder="Add a note…"
        aria-label="Note"
        onChange={e => {
          onChange({ notes: e.target.value });
          onEdit();
        }}
        className="block max-h-60 w-full resize-none overflow-y-auto rounded-md border border-transparent bg-transparent px-1 py-1 font-reading text-xs leading-5 placeholder:text-subtle focus:border-border"
      />

      <div className="flex flex-wrap items-center gap-0.5">
        <DatePicker
          value={todo.dueDate}
          onChange={d => onChange({ dueDate: d })}
          ariaLabel="Due date"
          className={CHIP_CLASS}
        />

        <EstimateCombobox
          value={todo.estimatedTime}
          onChange={e => onChange({ estimatedTime: e })}
          ariaLabel="Estimate"
          className={CHIP_CLASS}
        />

        <ChipSelect
          value={todo.priority}
          options={PRIORITY_OPTIONS}
          onChange={p => onChange({ priority: p })}
          ariaLabel="Priority"
          className={CHIP_CLASS}
        />

        <ChipSelect
          value={todo.category}
          options={categoryOptions}
          onChange={c => onChange({ category: c })}
          ariaLabel="Collection"
          className={CHIP_CLASS}
        />

        <ChipSelect
          value={todo.recurrence ?? ''}
          options={RECURRENCE_OPTIONS}
          onChange={r => onChange({ recurrence: r || undefined })}
          ariaLabel="Repeat"
          icon={<Repeat className="h-3 w-3 text-muted" strokeWidth={1.75} />}
          className={CHIP_CLASS}
        />

        <span
          className="ml-auto pl-2 text-[11px] text-muted transition-opacity"
          style={{ opacity: saved ? 1 : 0 }}
          aria-live="polite"
        >
          Saved
        </span>
      </div>
    </motion.div>
  );
}
