import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Loader2, Plus, Repeat, Settings, Sparkles, X } from 'lucide-react';
import { parseTasksFromText, type ParsedTask } from '../../services/aiParser';
import { formatDue } from '../../lib/date';
import { parseQuickAdd, stripQuickAddToken } from '../../lib/quickAdd';
import { emitElementPixelBurst } from '../../lib/pixelBurst';
import { CATEGORIES, RECURRENCES } from '../../lib/tasks';
import { ChipSelect, type ChipOption } from '../ui/ChipSelect';
import { DatePicker } from '../ui/DatePicker';
import { EstimateCombobox } from '../ui/EstimateCombobox';
import type { NewTodo } from '../../hooks/useTodos';
import type { Category, Priority, RecurrenceRule } from '../../types/todo';

interface PreviewRow {
  id: number;
  checked: boolean;
  task: ParsedTask;
}

const PRIORITIES: Priority[] = ['low', 'medium', 'high'];

const PRIORITY_DOT: Record<Priority, string> = {
  high: 'bg-danger',
  medium: 'bg-warning',
  low: 'bg-subtle',
};

const PRIORITY_OPTIONS: ChipOption<Priority>[] = [
  { value: 'low', label: 'Low', dotClass: 'bg-subtle' },
  { value: 'medium', label: 'Medium', dotClass: 'bg-warning' },
  { value: 'high', label: 'High', dotClass: 'bg-danger' },
];
const RECURRENCE_OPTIONS: ChipOption<'' | RecurrenceRule>[] = [
  { value: '', label: 'No repeat' },
  ...RECURRENCES.map(r => ({ value: r, label: r.charAt(0).toUpperCase() + r.slice(1) })),
];

interface ComposerProps {
  categories?: Category[];
  defaultCategory?: Category;
  defaultDueDate?: string;
  onAdd: (todo: NewTodo) => void;
  onAddBatch: (todos: NewTodo[]) => void;
  onOpenSettings: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
}

export function Composer({
  categories = CATEGORIES,
  defaultCategory = 'General',
  defaultDueDate = '',
  onAdd,
  onAddBatch,
  onOpenSettings,
  inputRef,
}: ComposerProps) {
  const categoryOptions: ChipOption<Category>[] = categories.map(c => ({ value: c, label: c }));
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>(defaultCategory);
  const [priority, setPriority] = useState<Priority>('medium');
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [estimate, setEstimate] = useState('');
  const [recurrence, setRecurrence] = useState<'' | RecurrenceRule>('');
  const [focused, setFocused] = useState(false);

  const prevDefaultsRef = useRef({ category: defaultCategory, dueDate: defaultDueDate });
  useEffect(() => {
    const prev = prevDefaultsRef.current;
    prevDefaultsRef.current = { category: defaultCategory, dueDate: defaultDueDate };
    setCategory(curr => (curr === prev.category ? defaultCategory : curr));
    setDueDate(curr => (curr === prev.dueDate ? defaultDueDate : curr));
  }, [defaultCategory, defaultDueDate]);

  const [notesOpen, setNotesOpen] = useState(false);
  const [notes, setNotes] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parsed, setParsed] = useState<PreviewRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const addBtnRef = useRef<HTMLButtonElement>(null);
  const notesRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (notesOpen) notesRef.current?.focus();
  }, [notesOpen]);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (!focused && !notesOpen) return;
    const onDocPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setFocused(false);
        // Keep the draft notes, just collapse the panel.
        setNotesOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDocPointer);
    return () => document.removeEventListener('pointerdown', onDocPointer);
  }, [focused, notesOpen]);

  useEffect(() => {
    if (!notesOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setNotesOpen(false);
      inputRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [notesOpen, inputRef]);

  const quick = parseQuickAdd(title, categories);

  const showMeta =
    focused ||
    !!title ||
    dueDate !== defaultDueDate ||
    !!estimate ||
    !!recurrence ||
    notesOpen ||
    priority !== 'medium' ||
    category !== defaultCategory;

  function resetNotes() {
    abortRef.current?.abort();
    abortRef.current = null;
    setNotesOpen(false);
    setNotes('');
    setParsed(null);
    setParsing(false);
    setError(null);
    setWarning(null);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!quick.cleanTitle) return;
    onAdd({
      title: quick.cleanTitle,
      category: quick.category ?? category,
      priority: quick.priority ?? priority,
      dueDate: quick.dueDate ?? (dueDate || undefined),
      recurrence: quick.recurrence ?? (recurrence || undefined),
      estimatedTime: quick.estimatedTime ?? (estimate || undefined),
    });
    emitElementPixelBurst(addBtnRef.current ?? inputRef.current, 'add');
    setTitle('');
    setPriority('medium');
    setCategory(defaultCategory);
    setDueDate(defaultDueDate);
    setEstimate('');
    setRecurrence('');
    inputRef.current?.focus();
  }

  async function extract() {
    if (!notes.trim() || parsing) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setParsing(true);
    setError(null);
    setWarning(null);
    setParsed(null);
    try {
      const result = await parseTasksFromText(notes, { signal: controller.signal, categories });
      if (abortRef.current !== controller) return;
      setWarning(result.warning ?? null);
      if (!result.tasks.length) {
        setError('No tasks found. Add a little more detail and try again.');
      } else {
        setParsed(result.tasks.map((task, id) => ({ id, checked: true, task })));
      }
    } catch (err: unknown) {
      if (abortRef.current !== controller) return;
      if (err instanceof Error && err.name === 'AbortError') return;
      setError('Extraction failed. Check your AI settings or try again.');
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setParsing(false);
      }
    }
  }

  function cancelExtract() {
    abortRef.current?.abort();
    abortRef.current = null;
    setParsing(false);
  }

  function updateRow(id: number, patch: Partial<PreviewRow> | { taskPatch: Partial<ParsedTask> }) {
    setParsed(prev =>
      prev
        ? prev.map(row => {
            if (row.id !== id) return row;
            if ('taskPatch' in patch) {
              return { ...row, task: { ...row.task, ...patch.taskPatch } };
            }
            return { ...row, ...patch };
          })
        : null
    );
  }

  const selectedRows = parsed?.filter(r => r.checked && r.task.title.trim()) ?? [];

  function addParsed() {
    if (!selectedRows.length) return;
    onAddBatch(selectedRows.map(r => r.task));
    emitElementPixelBurst(rootRef.current, 'add');
    resetNotes();
  }

  return (
    <div
      ref={rootRef}
      className="group rounded-lg border border-border bg-surface transition-[border-color,box-shadow] focus-within:border-accent-strong/60 focus-within:ring-2 focus-within:ring-accent-strong/20"
      onFocus={() => setFocused(true)}
      onBlur={e => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) {
          setFocused(false);
        }
      }}
    >
      <form onSubmit={submit} className="flex items-center gap-2 px-3">
        <Plus
          className="h-4 w-4 shrink-0 text-subtle transition-[transform,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-focus-within:rotate-90 group-focus-within:text-accent-strong"
          strokeWidth={2}
        />
        <input
          ref={inputRef}
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          maxLength={150}
          placeholder="Add a task…"
          aria-label="New task title"
          className="h-11 min-w-0 flex-1 bg-transparent text-sm placeholder:text-subtle focus:outline-none focus-visible:outline-none"
        />
        <button
          ref={addBtnRef}
          type="submit"
          data-pixel-burst="own"
          disabled={!quick.cleanTitle}
          className="h-7 shrink-0 rounded-full bg-accent px-3 text-xs font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-50"
        >
          Add
        </button>
      </form>

      {quick.tokens.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-border px-3 py-1.5" aria-label="Detected quick-add tags">
          {quick.tokens.map((tok, i) => (
            <span
              key={`${tok.kind}-${tok.raw}-${i}`}
              className="inline-flex h-5 items-center gap-1 rounded-full border border-border bg-bg px-2 text-[11px] text-fg"
            >
              <span>{tok.kind === 'dueDate' ? formatDue(tok.value) : tok.label}</span>
              <button
                type="button"
                onClick={() => {
                  setTitle(prev => stripQuickAddToken(prev, tok));
                  inputRef.current?.focus();
                }}
                aria-label={`Remove ${tok.label}`}
                className="flex h-3.5 w-3.5 items-center justify-center rounded-full text-subtle hover:text-fg"
              >
                <X className="h-2.5 w-2.5" strokeWidth={2} />
              </button>
            </span>
          ))}
        </div>
      )}

      <AnimatePresence initial={false}>
        {showMeta && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{
              height: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
              opacity: { duration: 0.15 },
            }}
            className="overflow-hidden border-t border-border"
          >
            <div className="flex flex-wrap items-center gap-1.5 px-3 py-2">
          <ChipSelect
            value={category}
            options={categoryOptions}
            onChange={setCategory}
            ariaLabel="Collection"
          />

          <DatePicker
            value={dueDate || undefined}
            onChange={d => setDueDate(d ?? '')}
            ariaLabel="Due date"
          />

          <EstimateCombobox
            value={estimate || undefined}
            onChange={e => setEstimate(e ?? '')}
            ariaLabel="Estimate"
          />

          <ChipSelect
            value={priority}
            options={PRIORITY_OPTIONS}
            onChange={setPriority}
            ariaLabel="Priority"
          />

          <ChipSelect
            value={recurrence}
            options={RECURRENCE_OPTIONS}
            onChange={setRecurrence}
            ariaLabel="Repeat"
            icon={<Repeat className="h-3 w-3 text-muted" strokeWidth={1.75} />}
          />

          <button
            type="button"
            onClick={() => (notesOpen ? resetNotes() : setNotesOpen(true))}
            className="ml-auto flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] text-muted transition-colors hover:bg-surface-hover hover:text-fg"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
            Paste notes
          </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {notesOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{
              height: { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
              opacity: { duration: 0.15 },
            }}
            className="overflow-hidden border-t border-border"
          >
            <div className="space-y-2 p-3">
          <textarea
            ref={notesRef}
            value={notes}
            onChange={e => {
              setNotes(e.target.value);
              setError(null);
            }}
            onKeyDown={e => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                void extract();
              }
            }}
            rows={4}
            maxLength={4000}
            placeholder="Paste a paragraph of notes. Each line or sentence becomes a task."
            aria-label="Notes to extract tasks from"
            className="w-full resize-none rounded-md border border-border bg-bg p-2 text-xs leading-relaxed placeholder:text-subtle"
          />

          {error && <p className="text-xs text-danger">{error}</p>}

          {warning && (
            <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 px-2 py-1.5 text-[11px] text-warning">
              <span className="flex-1">{warning}</span>
              <button
                type="button"
                onClick={() => setWarning(null)}
                aria-label="Dismiss notice"
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-warning hover:bg-warning/15"
              >
                <X className="h-3 w-3" strokeWidth={2} />
              </button>
            </div>
          )}

          {parsing && (
            <div className="space-y-1.5 rounded-md border border-border bg-bg p-2" aria-live="polite">
              {[0, 1, 2].map(n => (
                <div key={n} className="flex items-center gap-2 py-1">
                  <div className="h-4 w-4 shrink-0 rounded-xs bg-surface-hover animate-pulse" />
                  <div className="h-3 flex-1 rounded-full bg-surface-hover animate-pulse" />
                  <div className="h-4 w-12 rounded-full bg-surface-hover animate-pulse" />
                </div>
              ))}
            </div>
          )}

          {parsed && (
            <ul className="divide-y divide-border rounded-md border border-border bg-bg">
              {parsed.map(row => {
                const { task } = row;
                const nextPriority = PRIORITIES[(PRIORITIES.indexOf(task.priority) + 1) % PRIORITIES.length];
                const nextCategory = categories[(categories.indexOf(task.category) + 1) % categories.length] ?? 'General';
                return (
                  <li key={row.id} className="flex flex-col gap-1 px-2.5 py-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={row.checked}
                        aria-label={`Include ${task.title || 'task'}`}
                        onClick={() => updateRow(row.id, { checked: !row.checked })}
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-xs border transition-colors ${
                          row.checked
                            ? 'border-accent bg-accent text-accent-fg'
                            : 'border-border-strong bg-transparent hover:border-muted'
                        }`}
                      >
                        {row.checked && <Check className="h-3 w-3" strokeWidth={2.5} />}
                      </button>

                      <input
                        type="text"
                        value={task.title}
                        maxLength={150}
                        onChange={e => updateRow(row.id, { taskPatch: { title: e.target.value } })}
                        aria-label="Extracted task title"
                        className={`min-w-0 flex-1 rounded-sm bg-transparent px-1 text-xs focus:text-fg ${
                          row.checked ? 'text-fg' : 'text-muted line-through'
                        }`}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pl-6">
                      <button
                        type="button"
                        onClick={() => updateRow(row.id, { taskPatch: { priority: nextPriority } })}
                        aria-label={`Priority ${task.priority}, click to cycle`}
                        className="inline-flex h-6 items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 text-xs capitalize text-muted hover:border-border-strong hover:text-fg"
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${PRIORITY_DOT[task.priority]}`} />
                        {task.priority}
                      </button>

                      <button
                        type="button"
                        onClick={() => updateRow(row.id, { taskPatch: { category: nextCategory } })}
                        aria-label={`Collection ${task.category}, click to cycle`}
                        className="inline-flex h-6 items-center rounded-full border border-border bg-surface px-2.5 text-xs text-muted hover:border-border-strong hover:text-fg"
                      >
                        {task.category}
                      </button>

                      {task.dueDate && (
                        <button
                          type="button"
                          onClick={() => updateRow(row.id, { taskPatch: { dueDate: undefined } })}
                          aria-label={`Due ${formatDue(task.dueDate)}, click to clear`}
                          className="inline-flex h-6 items-center gap-1 rounded-full border border-border bg-surface px-2.5 font-mono text-xs text-muted hover:border-border-strong hover:text-fg"
                        >
                          {formatDue(task.dueDate)}
                          <X className="h-3 w-3 text-subtle" strokeWidth={2} />
                        </button>
                      )}

                      {task.estimatedTime && (
                        <button
                          type="button"
                          onClick={() => updateRow(row.id, { taskPatch: { estimatedTime: undefined } })}
                          aria-label={`Estimate ${task.estimatedTime}, click to clear`}
                          className="inline-flex h-6 items-center gap-1 rounded-full border border-border bg-surface px-2.5 font-mono text-xs text-muted hover:border-border-strong hover:text-fg"
                        >
                          {task.estimatedTime}
                          <X className="h-3 w-3 text-subtle" strokeWidth={2} />
                        </button>
                      )}
                    </div>

                    {task.notes && (
                      <p className="truncate pl-6 text-xs text-muted">{task.notes}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void extract()}
              disabled={!notes.trim() || parsing}
              aria-label={parsing ? 'Extracting…' : 'Extract'}
              title={parsing ? 'Extracting…' : 'Extract tasks'}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-fg transition-colors hover:border-border-strong hover:bg-surface-hover disabled:opacity-50"
            >
              {parsing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
              ) : (
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </button>

            {parsing && (
              <button
                type="button"
                onClick={cancelExtract}
                className="h-7 rounded-full border border-border px-3 text-xs text-muted transition-colors hover:bg-surface-hover hover:text-fg"
              >
                Cancel
              </button>
            )}

            {parsed && (
              <button
                type="button"
                onClick={addParsed}
                disabled={selectedRows.length === 0}
                className="h-7 rounded-full bg-accent px-3 text-xs font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-50"
              >
                Add {selectedRows.length} {selectedRows.length === 1 ? 'task' : 'tasks'}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSettings}
              className="ml-auto inline-flex h-7 items-center gap-1.5 rounded-full border border-border px-2.5 text-[11px] text-muted transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong/40"
            >
              <Settings className="h-3.5 w-3.5" strokeWidth={1.75} />
              AI settings
            </button>
            <button
              type="button"
              onClick={resetNotes}
              aria-label="Close notes"
              className="flex h-6 w-6 items-center justify-center rounded-full text-subtle hover:text-fg"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
            </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
