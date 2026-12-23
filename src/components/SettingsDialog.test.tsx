import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsDialog } from './SettingsDialog';
import * as aiSettings from '../services/aiSettings';
import * as backup from '../lib/backup';
import type { Todo } from '../types/todo';

const sampleTodos: Todo[] = [
  {
    id: '1',
    title: 'Sample task',
    completed: false,
    priority: 'medium',
    category: 'Work',
    createdAt: 1000,
  },
];

beforeAll(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute('open', '');
    };
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute('open');
    };
  }
});

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
});

describe('SettingsDialog', () => {
  it('switches between Workspace and AI tabs via click and arrow keys', () => {
    render(
      <SettingsDialog
        open
        onClose={vi.fn()}
        theme="dark"
        onThemeChange={vi.fn()}
        themePreset="blueprint"
        onThemePresetChange={vi.fn()}
        todos={sampleTodos}
        onImport={vi.fn()}
        onClearAll={vi.fn()}
      />
    );

    const workspaceTab = screen.getByRole('tab', { name: 'Workspace' });
    const aiTab = screen.getByRole('tab', { name: 'AI' });

    expect(workspaceTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Backup & storage')).toBeTruthy();

    fireEvent.keyDown(workspaceTab, { key: 'ArrowRight' });
    expect(aiTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByLabelText('API key')).toBeTruthy();

    fireEvent.click(workspaceTab);
    expect(workspaceTab.getAttribute('aria-selected')).toBe('true');
  });

  it('toggles theme, exports backup, and requires confirmation to clear all tasks', () => {
    const onThemeChange = vi.fn();
    const onThemePresetChange = vi.fn();
    const onTogglePixelEffects = vi.fn();
    const onClearAll = vi.fn();
    const exportSpy = vi.spyOn(backup, 'exportTodos').mockImplementation(() => {});

    render(
      <SettingsDialog
        open
        onClose={vi.fn()}
        theme="dark"
        onThemeChange={onThemeChange}
        themePreset="blueprint"
        onThemePresetChange={onThemePresetChange}
        pixelEffects={true}
        onTogglePixelEffects={onTogglePixelEffects}
        todos={sampleTodos}
        onImport={vi.fn()}
        onClearAll={onClearAll}
      />
    );

    const themeList = screen.getByRole('listbox', { name: 'Theme' });
    expect(screen.getByRole('option', { name: /Blueprint/ }).getAttribute('aria-selected')).toBe(
      'true'
    );
    fireEvent.keyDown(themeList, { key: 'ArrowDown' });
    fireEvent.keyDown(themeList, { key: 'Enter' });
    expect(onThemePresetChange).toHaveBeenCalledWith('dune');
    fireEvent.click(screen.getByRole('option', { name: /Graphite/ }));
    expect(onThemePresetChange).toHaveBeenCalledWith('graphite');

    fireEvent.click(screen.getByRole('button', { name: 'Light' }));
    expect(onThemeChange).toHaveBeenCalledWith('light');

    fireEvent.click(screen.getByRole('switch', { name: 'Toggle pixel sparks' }));
    expect(onTogglePixelEffects).toHaveBeenCalledWith(false);

    fireEvent.click(screen.getByRole('button', { name: /export json/i }));
    expect(exportSpy).toHaveBeenCalledWith(sampleTodos);

    fireEvent.click(screen.getByRole('button', { name: 'Clear all tasks' }));
    expect(onClearAll).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: 'Clear all tasks' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear all tasks' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
    expect(onClearAll).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status').textContent).toContain('All tasks cleared.');
  });

  it('updates provider model, toggles API key visibility, and saves/clears AI settings', () => {
    const saveSpy = vi.spyOn(aiSettings, 'saveAISettings');
    const clearSpy = vi.spyOn(aiSettings, 'clearAllAISettings');

    render(
      <SettingsDialog
        open
        onClose={vi.fn()}
        theme="light"
        onThemeChange={vi.fn()}
        themePreset="dune"
        onThemePresetChange={vi.fn()}
        todos={sampleTodos}
        onImport={vi.fn()}
        onClearAll={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('tab', { name: 'AI' }));

    fireEvent.click(screen.getByRole('button', { name: 'OpenAI' }));
    const modelInput = screen.getByLabelText('Model') as HTMLInputElement;
    expect(modelInput.value).toBe(aiSettings.DEFAULT_MODELS.openai);

    const keyInput = screen.getByLabelText('API key') as HTMLInputElement;
    expect(keyInput.type).toBe('password');
    fireEvent.change(keyInput, { target: { value: 'sk-test-123456' } });

    fireEvent.click(screen.getByRole('button', { name: 'Show API key' }));
    expect(keyInput.type).toBe('text');

    fireEvent.click(screen.getByRole('button', { name: 'Device' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save AI settings' }));

    expect(saveSpy).toHaveBeenCalledWith({
      provider: 'openai',
      apiKey: 'sk-test-123456',
      model: aiSettings.DEFAULT_MODELS.openai,
      storageMode: 'local',
    });
    expect(screen.getByRole('button', { name: 'Saved' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear key' }));
    expect(clearSpy).toHaveBeenCalledTimes(1);
    expect(keyInput.value).toBe('');
  });
});
