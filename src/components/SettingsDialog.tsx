import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { Check, Download, Eye, EyeOff, Monitor, MoonStar, SunMedium, Upload, X } from 'lucide-react';
import { Dialog } from './ui/Dialog';
import {
  clearAllAISettings,
  DEFAULT_MODELS,
  getAISettings,
  saveAISettings,
  type AIProvider,
  type AISettings,
  type StorageMode,
} from '../services/aiSettings';
import { exportTodos, parseBackup } from '../lib/backup';
import { getTransitionOrigin, runThemeTransition } from '../lib/themeTransition';
import type { Todo } from '../types/todo';
import { cn } from '../lib/utils';

export type ThemeMode = 'system' | 'light' | 'dark';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  theme: ThemeMode;
  onThemeChange: (mode: ThemeMode) => void;
  pixelEffects?: boolean;
  onTogglePixelEffects?: (enabled: boolean) => void;
  todos: Todo[];
  onImport: (todos: Todo[]) => void;
  onClearAll: () => void;
}

type SettingsTab = 'workspace' | 'ai';

const PROVIDERS: { id: AIProvider; label: string; placeholder: string; docUrl: string }[] = [
  { id: 'gemini', label: 'Gemini', placeholder: 'AIzaSy…', docUrl: 'https://aistudio.google.com/app/apikey' },
  { id: 'openai', label: 'OpenAI', placeholder: 'sk-proj-…', docUrl: 'https://platform.openai.com/api-keys' },
  { id: 'claude', label: 'Claude', placeholder: 'sk-ant-…', docUrl: 'https://console.anthropic.com/settings/keys' },
];

const STORAGE_MODES: { id: StorageMode; label: string }[] = [
  { id: 'session', label: 'Session' },
  { id: 'local', label: 'Device' },
];

const inputCls =
  'h-8 w-full rounded-md border border-border-strong bg-bg px-2.5 text-xs text-fg placeholder:text-subtle transition-colors focus:border-accent';
const secondaryBtn =
  'inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-bg px-2.5 text-xs font-medium text-fg transition-colors hover:bg-surface-hover disabled:opacity-50';

export function SettingsDialog({
  open,
  onClose,
  theme,
  onThemeChange,
  pixelEffects = true,
  onTogglePixelEffects,
  todos,
  onImport,
  onClearAll,
}: SettingsDialogProps) {
  const [tab, setTab] = useState<SettingsTab>('workspace');
  const [ai, setAi] = useState<AISettings>(getAISettings);
  const [savedAi, setSavedAi] = useState<AISettings>(() => ai);
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const savedTimer = useRef<number | undefined>(undefined);
  const workspaceTabRef = useRef<HTMLButtonElement>(null);
  const aiTabRef = useRef<HTMLButtonElement>(null);

  const baseId = useId();
  const keyInputId = `${baseId}-api-key`;
  const modelInputId = `${baseId}-model`;

  useEffect(() => () => window.clearTimeout(savedTimer.current), []);

  const providerInfo = PROVIDERS.find(p => p.id === ai.provider) ?? PROVIDERS[0]!;
  const hasKey = ai.apiKey.trim().length > 0;
  const isDirty =
    ai.provider !== savedAi.provider ||
    ai.apiKey !== savedAi.apiKey ||
    ai.model !== savedAi.model ||
    ai.storageMode !== savedAi.storageMode;
  const sizeKb = useMemo(
    () => Math.max(1, Math.round(new Blob([JSON.stringify(todos)]).size / 1024)),
    [todos]
  );

  function saveAI() {
    saveAISettings(ai);
    setSavedAi(ai);
    setSaved(true);
    window.clearTimeout(savedTimer.current);
    savedTimer.current = window.setTimeout(() => setSaved(false), 2000);
  }

  function handleClearKey() {
    clearAllAISettings();
    const next = { ...ai, apiKey: '' };
    setAi(next);
    setSavedAi(next);
    setSaved(false);
  }

  async function importFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const next = parseBackup(await file.text());
      onImport(next);
      setNotice(`Imported ${next.length} ${next.length === 1 ? 'task' : 'tasks'}.`);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read that file.');
      setNotice(null);
    } finally {
      e.target.value = '';
    }
  }

  function onTabKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next: SettingsTab = tab === 'workspace' ? 'ai' : 'workspace';
      setTab(next);
      (next === 'workspace' ? workspaceTabRef : aiTabRef).current?.focus();
    }
  }

  return (
    <Dialog open={open} onClose={onClose} labelledBy="settings-title" className="max-w-lg">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <h2 id="settings-title" className="text-sm font-semibold text-fg">
            Settings
          </h2>
          <div
            role="tablist"
            aria-label="Settings sections"
            className="inline-flex rounded-md border border-border bg-panel p-0.5"
          >
            <button
              ref={workspaceTabRef}
              id={`${baseId}-tab-workspace`}
              type="button"
              role="tab"
              aria-selected={tab === 'workspace'}
              aria-controls={`${baseId}-panel-workspace`}
              tabIndex={tab === 'workspace' ? 0 : -1}
              onClick={() => setTab('workspace')}
              onKeyDown={onTabKeyDown}
              className={cn(
                'h-6 rounded-sm px-2.5 text-xs font-medium transition-colors',
                tab === 'workspace' ? 'bg-surface text-fg' : 'text-muted hover:text-fg'
              )}
            >
              Workspace
            </button>
            <button
              ref={aiTabRef}
              id={`${baseId}-tab-ai`}
              type="button"
              role="tab"
              aria-selected={tab === 'ai'}
              aria-controls={`${baseId}-panel-ai`}
              tabIndex={tab === 'ai' ? 0 : -1}
              onClick={() => setTab('ai')}
              onKeyDown={onTabKeyDown}
              className={cn(
                'h-6 rounded-sm px-2.5 text-xs font-medium transition-colors',
                tab === 'ai' ? 'bg-surface text-fg' : 'text-muted hover:text-fg'
              )}
            >
              AI
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-hover hover:text-fg"
        >
          <X className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>

      <div className="p-4">
        {tab === 'workspace' ? (
          <div
            id={`${baseId}-panel-workspace`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-workspace`}
            className="space-y-4"
          >
            <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-panel px-3 py-2.5">
              <div>
                <p className="text-xs font-medium text-fg">Theme</p>
                <p className="text-xs text-muted">Choose light or dark workspace surface.</p>
              </div>
              <div className="inline-flex shrink-0 rounded-md border border-border bg-bg p-0.5">
                {(['system', 'light', 'dark'] as const).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={theme === mode}
                    onClick={e =>
                      theme !== mode &&
                      runThemeTransition(getTransitionOrigin(e), () => onThemeChange(mode))
                    }
                    className={cn(
                      'inline-flex h-7 items-center gap-1.5 rounded-sm px-2.5 text-xs font-medium transition-colors',
                      theme === mode
                        ? 'bg-accent text-accent-fg'
                        : 'text-muted hover:text-fg'
                    )}
                  >
                    {mode === 'system' ? (
                      <Monitor className="h-3.5 w-3.5" strokeWidth={1.75} />
                    ) : mode === 'light' ? (
                      <SunMedium className="h-3.5 w-3.5" strokeWidth={1.75} />
                    ) : (
                      <MoonStar className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                    {mode === 'system' ? 'System' : mode === 'light' ? 'Light' : 'Dark'}
                  </button>
                ))}
              </div>
            </div>

            {onTogglePixelEffects && (
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-panel px-3 py-2.5">
                <div>
                  <p className="text-xs font-medium text-fg">Pixel sparks</p>
                  <p className="text-xs text-muted">
                    Pixel sparks on clicks and new tasks, confetti when all tasks are done.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={pixelEffects}
                  aria-label="Toggle pixel sparks"
                  onClick={() => onTogglePixelEffects(!pixelEffects)}
                  className={cn(
                    'inline-flex h-7 items-center rounded-md border px-2.5 text-xs font-medium transition-colors',
                    pixelEffects
                      ? 'border-accent bg-accent text-accent-fg'
                      : 'border-border bg-bg text-muted hover:text-fg'
                  )}
                >
                  {pixelEffects ? 'On' : 'Off'}
                </button>
              </div>
            )}

            <div className="space-y-2 rounded-lg border border-border bg-panel px-3 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-fg">Backup & storage</p>
                  <p className="text-xs text-muted">
                    <span className="font-mono tabular-nums">{todos.length}</span>{' '}
                    {todos.length === 1 ? 'task' : 'tasks'} ·{' '}
                    <span className="font-mono tabular-nums">~{sizeKb} KB</span> in browser
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => exportTodos(todos)} className={secondaryBtn}>
                    <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Export JSON
                  </button>
                  <button type="button" onClick={() => fileRef.current?.click()} className={secondaryBtn}>
                    <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Import
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={e => void importFile(e)}
                    className="sr-only"
                  />
                </div>
              </div>
              {notice && (
                <p role="status" className="text-xs text-success">
                  {notice}
                </p>
              )}
              {error && (
                <p role="alert" className="text-xs text-danger">
                  {error}
                </p>
              )}
              <p className="text-xs text-muted">
                Import replaces the current list and can be undone.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2.5">
              <div>
                <p className="text-xs font-medium text-fg">Danger zone</p>
                <p className="text-xs text-muted">Remove all tasks stored in this workspace.</p>
              </div>
              {confirmClear ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                      setNotice('All tasks cleared.');
                    }}
                    className="h-8 rounded-md bg-danger px-2.5 text-xs font-medium text-accent-fg transition-opacity hover:opacity-90"
                  >
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className={secondaryBtn}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="h-8 rounded-md border border-danger/40 bg-bg px-2.5 text-xs font-medium text-danger transition-colors hover:bg-danger/10"
                >
                  Clear all tasks
                </button>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
              <span>Overclocked To-Do</span>
              <div className="flex items-center gap-3">
                <a
                  href="https://github.com/arlandoapraharjo/overclocked-todo-lists"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-fg hover:underline"
                >
                  Repository
                </a>
                <a
                  href="https://github.com/arlandoapraharjo"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-fg hover:underline"
                >
                  @arlandoapraharjo
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div
            id={`${baseId}-panel-ai`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-ai`}
            className="space-y-3.5"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-fg">Provider</span>
                <a
                  href={providerInfo.docUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-accent hover:underline"
                >
                  Get {providerInfo.label} key ↗
                </a>
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-md border border-border bg-panel p-0.5">
                {PROVIDERS.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={ai.provider === p.id}
                    onClick={() =>
                      setAi(prev => ({ ...prev, provider: p.id, model: DEFAULT_MODELS[p.id] }))
                    }
                    className={cn(
                      'h-7 rounded-sm text-xs font-medium transition-colors',
                      ai.provider === p.id
                        ? 'bg-surface text-fg'
                        : 'text-muted hover:text-fg'
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor={keyInputId} className="text-xs font-medium text-fg">
                  API key
                </label>
                <span className={cn('text-xs', hasKey ? 'text-success' : 'text-muted')}>
                  {hasKey ? 'Using your key' : 'Offline parser'}
                </span>
              </div>
              <div className="relative flex items-center">
                <input
                  id={keyInputId}
                  type={showKey ? 'text' : 'password'}
                  value={ai.apiKey}
                  onChange={e => setAi(prev => ({ ...prev, apiKey: e.target.value }))}
                  placeholder={providerInfo.placeholder}
                  autoComplete="off"
                  className={cn(inputCls, 'pr-9 font-mono')}
                />
                <button
                  type="button"
                  onClick={() => setShowKey(v => !v)}
                  aria-label={showKey ? 'Hide API key' : 'Show API key'}
                  className="absolute right-1 flex h-6 w-6 items-center justify-center rounded text-muted transition-colors hover:bg-surface-hover hover:text-fg"
                >
                  {showKey ? (
                    <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor={modelInputId} className="block text-xs font-medium text-fg">
                  Model
                </label>
                <input
                  id={modelInputId}
                  type="text"
                  value={ai.model}
                  onChange={e => setAi(prev => ({ ...prev, model: e.target.value }))}
                  placeholder={DEFAULT_MODELS[ai.provider]}
                  className={cn(inputCls, 'font-mono')}
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-fg">Key storage</span>
                <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-panel p-0.5">
                  {STORAGE_MODES.map(mode => (
                    <button
                      key={mode.id}
                      type="button"
                      aria-pressed={ai.storageMode === mode.id}
                      onClick={() => setAi(prev => ({ ...prev, storageMode: mode.id }))}
                      className={cn(
                        'h-7 rounded-sm text-xs font-medium transition-colors',
                        ai.storageMode === mode.id
                          ? 'bg-surface text-fg'
                          : 'text-muted hover:text-fg'
                      )}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {ai.storageMode === 'local' && (
              <p className="text-xs text-warning">
                Stored on this device. Any script on this origin can read it.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
              <button
                type="button"
                onClick={saveAI}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-medium text-accent-fg transition-colors hover:bg-accent-hover"
              >
                {saved && <Check className="h-3.5 w-3.5" strokeWidth={2} />}
                {saved ? 'Saved' : 'Save AI settings'}
              </button>
              {hasKey && (
                <button
                  type="button"
                  onClick={handleClearKey}
                  className="h-8 rounded-md border border-danger/30 bg-bg px-2.5 text-xs font-medium text-danger transition-colors hover:bg-danger/10"
                >
                  Clear key
                </button>
              )}
              <span className="ml-auto text-xs text-muted">
                {isDirty ? 'Unsaved changes' : 'Sent directly from your browser.'}
              </span>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
