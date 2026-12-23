import { X } from 'lucide-react';
import { Dialog } from './ui/Dialog';

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

const GROUPS: { title: string; items: { keys: string[]; label: string }[] }[] = [
  {
    title: 'Global',
    items: [
      { keys: ['Ctrl', 'K'], label: 'Open command palette' },
      { keys: ['n'], label: 'New task' },
      { keys: ['/'], label: 'Focus search' },
      { keys: ['Ctrl', 'Z'], label: 'Undo last change' },
      { keys: ['?'], label: 'Show keyboard shortcuts' },
      { keys: ['Esc'], label: 'Close dialog, search, or detail' },
    ],
  },
  {
    title: 'Task list',
    items: [
      { keys: ['j', '↓'], label: 'Select next task' },
      { keys: ['k', '↑'], label: 'Select previous task' },
      { keys: ['x', 'Space'], label: 'Toggle selected task' },
      { keys: ['Enter'], label: 'Open or close task details' },
      { keys: ['e'], label: 'Edit selected task title' },
      { keys: ['p'], label: 'Cycle task priority' },
      { keys: ['d'], label: 'Toggle due date for Today' },
      { keys: ['Alt', '↑/↓'], label: 'Reorder selected task' },
      { keys: ['Delete'], label: 'Delete selected task' },
    ],
  },
  {
    title: 'Composer',
    items: [
      { keys: ['#work'], label: 'Assign collection' },
      { keys: ['!high'], label: 'Set priority (!low, !med, !high)' },
      { keys: ['tomorrow'], label: 'Set due date (today, fri, …)' },
      { keys: ['30m'], label: 'Set time estimate (15m, 1h, …)' },
      { keys: ['!daily'], label: 'Set repeat (daily, weekly, weekdays, monthly)' },
      { keys: ['Ctrl', 'Enter'], label: 'Extract tasks from pasted notes' },
    ],
  },
];

export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} labelledBy="shortcuts-title" className="max-w-lg">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <h2 id="shortcuts-title" className="text-sm font-semibold text-fg">
            Keyboard shortcuts
          </h2>
          <p className="text-xs text-muted">Navigate and triage without leaving the keyboard.</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close keyboard shortcuts"
          className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover hover:text-fg"
        >
          <X className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>

      <div className="max-h-[65vh] space-y-5 overflow-y-auto p-4">
        {GROUPS.map(group => (
          <section key={group.title} className="space-y-2">
            <h3 className="text-xs font-medium text-muted">{group.title}</h3>
            <ul className="divide-y divide-border rounded-lg border border-border bg-panel">
              {group.items.map(item => (
                <li
                  key={item.label}
                  className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                >
                  <span className="text-fg">{item.label}</span>
                  <span className="flex shrink-0 items-center gap-1">
                    {item.keys.map(key => (
                      <kbd
                        key={key}
                        className="rounded-xs border border-border bg-surface px-1.5 py-0.5 font-mono text-[11px] text-muted"
                      >
                        {key}
                      </kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-border px-4 py-2 font-mono text-[11px] text-muted">
        <span>Use ⌘ in place of Ctrl on macOS</span>
        <span>esc close</span>
      </div>
    </Dialog>
  );
}
