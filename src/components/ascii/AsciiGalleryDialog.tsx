import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Ban, Check, Loader2, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { ASCII_PRESETS, getPresetSuggestedColors } from '../../lib/asciiGallery';
import { importAsciiFile } from '../../lib/asciiImport';
import { defaultAsciiSettings } from '../../lib/asciiStorage';
import { DEFAULT_THEME, getTheme, type ThemeId } from '../../lib/themes';
import type { AsciiBgMode, AsciiColorMode, AsciiSettings, ImportedAsciiItem } from '../../types/ascii';
import { cn } from '../../lib/utils';
import { Dialog } from '../ui/Dialog';
import { Segmented, type SegmentedOption } from '../ui/Segmented';
import { AsciiCanvas } from './AsciiCanvas';

interface AsciiGalleryDialogProps {
  open: boolean;
  onClose: () => void;
  settings: AsciiSettings;
  onChangeSettings: (next: AsciiSettings) => void;
  importedItems: ImportedAsciiItem[];
  onImportItem: (item: ImportedAsciiItem) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  theme?: ThemeId;
}

const COLOR_MODE_OPTIONS: readonly SegmentedOption<AsciiColorMode>[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'custom', label: 'Custom' },
  { id: 'original', label: 'GIF colors' },
];

const BG_MODE_OPTIONS: readonly SegmentedOption<AsciiBgMode>[] = [
  { id: 'theme', label: 'Theme' },
  { id: 'adapt', label: 'Adapt to art' },
  { id: 'custom', label: 'Custom' },
];

const CUSTOM_ROW_MOTION = {
  initial: { height: 0, opacity: 0 },
  animate: { height: 'auto', opacity: 1 },
  exit: { height: 0, opacity: 0 },
  transition: { duration: 0.16, ease: [0.2, 0, 0, 1] as const },
};

export function AsciiGalleryDialog({
  open,
  onClose,
  settings,
  onChangeSettings,
  importedItems,
  onImportItem,
  onDeleteItem,
  theme = DEFAULT_THEME,
}: AsciiGalleryDialogProps) {
  const titleId = useId();
  const themePreset = getTheme(theme);
  const fileRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const activeImported = importedItems.find(i => i.id === settings.activeId);
  const hasOriginalColors = Boolean(activeImported?.frameColors?.length);
  const colorModeOptions = useMemo(
    () =>
      COLOR_MODE_OPTIONS.map(o => (o.id === 'original' ? { ...o, disabled: !hasOriginalColors } : o)),
    [hasOriginalColors]
  );

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setError(null);
    setNotice(null);
    try {
      const item = await importAsciiFile(file, theme);
      await onImportItem(item);
      onChangeSettings({
        ...settingsRef.current,
        activeId: item.id,
        colorMode: item.frameColors?.length ? 'original' : 'auto',
      });
      setNotice(`Imported "${item.name}" (${item.frames.length} ${item.frames.length === 1 ? 'frame' : 'frames'}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not import that file.');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  }

  function selectPreset(id: string) {
    const nextColorMode =
      settings.colorMode === 'original' ? 'auto' : settings.colorMode;
    onChangeSettings({ ...settings, activeId: id, colorMode: nextColorMode });
  }

  function selectImported(item: ImportedAsciiItem) {
    onChangeSettings({
      ...settings,
      activeId: item.id,
      colorMode:
        settings.colorMode === 'original' && !item.frameColors?.length
          ? 'auto'
          : settings.colorMode,
    });
  }

  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} className="max-w-2xl">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div>
          <h2 id={titleId} className="text-sm font-semibold text-fg">
            ASCII Gallery
          </h2>
          <p className="text-[11px] text-muted">
            Pick an ambient ASCII backdrop or import a GIF, video, or text animation locally.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <input
            ref={fileRef}
            type="file"
            accept=".gif,.mp4,.webm,.mov,.m4v,.png,.jpg,.jpeg,.webp,.txt,.json,.cast"
            onChange={e => void handleFileChange(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-7 items-center gap-1.5 rounded-full bg-accent px-3 text-xs font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            {importing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
            ) : (
              <Upload className="h-3.5 w-3.5" strokeWidth={2} />
            )}
            {importing ? 'Converting…' : 'Import GIF / Video'}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ASCII gallery"
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-hover hover:text-fg"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div className="max-h-[44vh] space-y-3 overflow-y-auto p-4">
        {error && (
          <p role="alert" className="fade-in rounded-md border border-danger/30 bg-danger/10 px-2.5 py-1.5 text-xs text-danger">
            {error}
          </p>
        )}
        {notice && (
          <p className="fade-in rounded-md border border-success/30 bg-success/10 px-2.5 py-1.5 text-xs text-success">
            {notice}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => selectPreset('off')}
            aria-pressed={settings.activeId === 'off'}
            className={cn(
              'group relative flex flex-col overflow-hidden rounded-md border text-left transition-[border-color,box-shadow]',
              settings.activeId === 'off'
                ? 'border-accent-strong ring-1 ring-accent-strong'
                : 'border-border hover:border-border-strong'
            )}
          >
            <div className="flex h-20 w-full items-center justify-center bg-panel text-subtle">
              <Ban className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <div className="flex items-center justify-between gap-1 bg-surface px-2.5 py-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-fg">Off</p>
                <p className="truncate text-[10px] text-muted">Clean workspace</p>
              </div>
              {settings.activeId === 'off' && <Check className="dot-pop h-3.5 w-3.5 shrink-0 text-accent-strong" />}
            </div>
          </button>

          {importedItems.map(item => {
            const active = settings.activeId === item.id;
            return (
              <div
                key={item.id}
                className={cn(
                  'group relative flex flex-col overflow-hidden rounded-md border transition-[border-color,box-shadow]',
                  active
                    ? 'border-accent-strong ring-1 ring-accent-strong'
                    : 'border-border hover:border-border-strong'
                )}
              >
                <button
                  type="button"
                  onClick={() => selectImported(item)}
                  aria-pressed={active}
                  className="flex flex-1 flex-col text-left"
                >
                  <div
                    className="relative h-20 w-full overflow-hidden"
                    style={{ backgroundColor: item.suggestedBg }}
                  >
                    <AsciiCanvas
                      imported={item}
                      inkColor={item.suggestedInk}
                      useOriginalColors={Boolean(item.frameColors?.length)}
                      fontSize={5}
                      paused={!open}
                      className="h-full w-full"
                    />
                    <span className="absolute left-1.5 top-1.5 rounded-full bg-black/55 px-2 py-0.5 font-mono text-[9px] uppercase text-white">
                      {item.sourceType}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1 bg-surface px-2.5 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-fg">{item.name}</p>
                      <p className="truncate text-[10px] text-muted">
                        {item.frames.length} {item.frames.length === 1 ? 'frame' : 'frames'}
                      </p>
                    </div>
                    {active && <Check className="dot-pop h-3.5 w-3.5 shrink-0 text-accent-strong" />}
                  </div>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${item.name}`}
                  onClick={() => void onDeleteItem(item.id)}
                  className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white/80 opacity-0 transition-opacity hover:text-danger group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                </button>
              </div>
            );
          })}

          {ASCII_PRESETS.map(preset => {
            const active = settings.activeId === preset.id;
            const colors = getPresetSuggestedColors(preset, theme);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectPreset(preset.id)}
                aria-pressed={active}
                className={cn(
                  'group relative flex flex-col overflow-hidden rounded-md border text-left transition-[border-color,box-shadow]',
                  active
                    ? 'border-accent-strong ring-1 ring-accent-strong'
                    : 'border-border hover:border-border-strong'
                )}
              >
                <div
                  className="relative h-20 w-full overflow-hidden"
                  style={{ backgroundColor: colors.bg }}
                >
                  <AsciiCanvas
                    presetId={preset.id}
                    inkColor={colors.ink}
                    fontSize={5}
                    paused={!open}
                    className="h-full w-full"
                  />
                </div>
                <div className="flex items-center justify-between gap-1 bg-surface px-2.5 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-fg">{preset.name}</p>
                    <p className="truncate text-[10px] text-muted">{preset.tagline}</p>
                  </div>
                  {active && <Check className="dot-pop h-3.5 w-3.5 shrink-0 text-accent-strong" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3 border-t border-border bg-panel px-4 py-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-muted">ASCII color</span>
            <Segmented
              value={settings.colorMode}
              options={colorModeOptions}
              onChange={colorMode => onChangeSettings({ ...settings, colorMode })}
              ariaLabel="ASCII color"
              active={open}
              small
            />
            <AnimatePresence initial={false}>
              {settings.colorMode === 'custom' && (
                <motion.div key="custom-ink" {...CUSTOM_ROW_MOTION} className="overflow-hidden">
                  <div className="flex items-center gap-1 pt-1.5">
                    <input
                      type="color"
                      aria-label="Custom ASCII color"
                      value={settings.customInk}
                      onChange={e => onChangeSettings({ ...settings, customInk: e.target.value })}
                      className="h-6 w-6 cursor-pointer rounded-full border border-border bg-transparent p-0"
                    />
                    {themePreset.ascii.inks.map(hex => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`ASCII color ${hex}`}
                        onClick={() => onChangeSettings({ ...settings, customInk: hex })}
                        style={{ backgroundColor: hex }}
                        className="h-4 w-4 rounded-full border border-border-strong"
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-muted">Background color</span>
            <Segmented
              value={settings.bgMode}
              options={BG_MODE_OPTIONS}
              onChange={bgMode => onChangeSettings({ ...settings, bgMode })}
              ariaLabel="Background color"
              active={open}
              small
            />
            <AnimatePresence initial={false}>
              {settings.bgMode === 'custom' && (
                <motion.div key="custom-bg" {...CUSTOM_ROW_MOTION} className="overflow-hidden">
                  <div className="flex items-center gap-1 pt-1.5">
                    <input
                      type="color"
                      aria-label="Custom background color"
                      value={settings.customBg}
                      onChange={e => onChangeSettings({ ...settings, customBg: e.target.value })}
                      className="h-6 w-6 cursor-pointer rounded-full border border-border bg-transparent p-0"
                    />
                    {themePreset.ascii.bgs.map(hex => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Background color ${hex}`}
                        onClick={() => onChangeSettings({ ...settings, customBg: hex })}
                        style={{ backgroundColor: hex }}
                        className="h-4 w-4 rounded-full border border-border-strong"
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-0.5">
          <label className="flex flex-1 items-center gap-2 text-[11px] text-muted">
            <span className="w-12 shrink-0">Opacity</span>
            <input
              type="range"
              min={8}
              max={85}
              value={Math.round(settings.opacity * 100)}
              aria-label="ASCII opacity"
              onChange={e =>
                onChangeSettings({ ...settings, opacity: Number(e.target.value) / 100 })
              }
              className="h-1.5 flex-1 accent-[var(--accent-strong)]"
            />
            <span className="w-8 text-right font-mono tabular-nums">
              {Math.round(settings.opacity * 100)}%
            </span>
          </label>

          <label className="flex flex-1 items-center gap-2 text-[11px] text-muted">
            <span className="w-10 shrink-0">Speed</span>
            <input
              type="range"
              min={25}
              max={250}
              step={25}
              value={Math.round(settings.speed * 100)}
              aria-label="ASCII speed"
              onChange={e =>
                onChangeSettings({ ...settings, speed: Number(e.target.value) / 100 })
              }
              className="h-1.5 flex-1 accent-[var(--accent-strong)]"
            />
            <span className="w-9 text-right font-mono tabular-nums">
              {settings.speed.toFixed(2).replace(/\.00$/, '')}x
            </span>
          </label>

          <button
            type="button"
            onClick={() => onChangeSettings(defaultAsciiSettings(theme))}
            className="inline-flex h-6 items-center gap-1 rounded-full border border-border bg-surface px-2.5 text-[11px] text-muted transition-colors hover:text-fg"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
            Reset
          </button>
        </div>
      </div>
    </Dialog>
  );
}
