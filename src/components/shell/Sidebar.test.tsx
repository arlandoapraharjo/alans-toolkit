import { MemoryRouter } from 'react-router';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Sidebar } from './Sidebar';

function renderWithRouter(ui: ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

afterEach(() => {
  cleanup();
});

const emptyCounts = {
  inbox: 0,
  today: 0,
  upcoming: 0,
  all: 0,
  completed: 0,
  categories: {},
};

describe('Sidebar collection icons', () => {
  it('live-suggests collection icons as you type and respects manual icon overrides', () => {
    const onAddCollection = vi.fn(() => true);
    renderWithRouter(
      <Sidebar
        view="inbox"
        counts={emptyCounts}
        open={true}
        onNavigate={vi.fn()}
        onAddCollection={onAddCollection}
        theme="dark"
        onToggleTheme={vi.fn()}
        themePreset="blueprint"
        onThemePresetChange={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'New collection' }));

    const input = screen.getByLabelText('New collection name');
    expect(screen.getByRole('button', { name: 'Collection icon: folder' })).toBeTruthy();

    fireEvent.change(input, { target: { value: 'Bucket list' } });
    expect(screen.getByRole('button', { name: 'Collection icon: bucket' })).toBeTruthy();

    fireEvent.change(input, { target: { value: 'Ideas' } });
    expect(screen.getByRole('button', { name: 'Collection icon: lightbulb' })).toBeTruthy();

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onAddCollection).toHaveBeenCalledWith('Ideas', 'lightbulb');

    // Manual override should stick even if the name changes afterwards
    fireEvent.click(screen.getByRole('button', { name: 'New collection' }));
    const nextInput = screen.getByLabelText('New collection name');
    const iconBtn = screen.getByRole('button', { name: 'Collection icon: folder' });
    fireEvent.click(iconBtn);
    expect(screen.getByRole('button', { name: 'Collection icon: briefcase' })).toBeTruthy();

    fireEvent.change(nextInput, { target: { value: 'Ideas 2' } });
    expect(screen.getByRole('button', { name: 'Collection icon: briefcase' })).toBeTruthy();
  });

  it('keeps the rename editor open when the rename is rejected', () => {
    const onRenameCollection = vi.fn(() => false);
    renderWithRouter(
      <Sidebar
        view="inbox"
        counts={emptyCounts}
        open={true}
        onNavigate={vi.fn()}
        onRenameCollection={onRenameCollection}
        theme="dark"
        onToggleTheme={vi.fn()}
        themePreset="blueprint"
        onThemePresetChange={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Rename Work' }));
    const input = screen.getByRole('textbox', { name: 'Rename Work' });
    fireEvent.change(input, { target: { value: 'Personal' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onRenameCollection).toHaveBeenCalledWith('Work', 'Personal');
    expect(screen.getByRole('textbox', { name: 'Rename Work' })).toBeTruthy();
  });

  it('opens the current theme swatch menu, selects a preset with the keyboard, and closes on Escape', () => {
    const onThemePresetChange = vi.fn();
    renderWithRouter(
      <Sidebar
        view="inbox"
        counts={emptyCounts}
        open={true}
        onNavigate={vi.fn()}
        theme="dark"
        onToggleTheme={vi.fn()}
        themePreset="blueprint"
        onThemePresetChange={onThemePresetChange}
        onOpenSettings={vi.fn()}
      />
    );

    const trigger = screen.getByRole('button', { name: 'Theme: Blueprint' });
    expect(screen.queryByRole('listbox', { name: 'Theme' })).toBeNull();

    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const listbox = screen.getByRole('listbox', { name: 'Theme' });
    expect(document.activeElement).toBe(listbox);
    expect(screen.getByRole('option', { name: /Blueprint/ }).getAttribute('aria-selected')).toBe(
      'true'
    );

    fireEvent.keyDown(listbox, { key: 'ArrowDown' });
    expect(listbox.getAttribute('aria-activedescendant')).toBe(
      screen.getByRole('option', { name: /Dune/ }).id
    );
    fireEvent.keyDown(listbox, { key: 'Enter' });
    expect(onThemePresetChange).toHaveBeenCalledWith('dune');
    expect(screen.queryByRole('listbox', { name: 'Theme' })).toBeNull();
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole('listbox', { name: 'Theme' }), { key: 'Escape' });
    expect(screen.queryByRole('listbox', { name: 'Theme' })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('reorders collections with Alt+Arrow keys', () => {
    const onReorderCollections = vi.fn();
    renderWithRouter(
      <Sidebar
        view="inbox"
        counts={emptyCounts}
        open={true}
        onNavigate={vi.fn()}
        onReorderCollections={onReorderCollections}
        theme="dark"
        onToggleTheme={vi.fn()}
        themePreset="blueprint"
        onThemePresetChange={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    fireEvent.keyDown(screen.getByRole('button', { name: 'Personal' }), {
      key: 'ArrowUp',
      altKey: true,
    });
    expect(onReorderCollections).toHaveBeenCalledTimes(1);
    expect(onReorderCollections.mock.calls[0]?.[0].map((c: { name: string }) => c.name)).toEqual([
      'Personal',
      'Work',
      'Design',
      'Urgent',
      'General',
    ]);
  });

  it('links the brand mark and Home item back to the landing page and highlights overdue Today count', () => {
    renderWithRouter(
      <Sidebar
        view="inbox"
        counts={{ ...emptyCounts, today: 3 }}
        overdueCount={2}
        open={true}
        onNavigate={vi.fn()}
        theme="dark"
        onToggleTheme={vi.fn()}
        themePreset="blueprint"
        onThemePresetChange={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    expect(screen.getByRole('link', { name: 'Back to home' }).getAttribute('href')).toBe('/');
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('href')).toBe('/');
    expect(screen.getByRole('button', { name: /Today/ }).innerHTML).toContain('text-danger');
  });
});
