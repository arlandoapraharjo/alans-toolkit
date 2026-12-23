import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_ASCII_SETTINGS,
  defaultAsciiSettings,
  loadAsciiSettings,
  loadImportedAsciiItems,
  normalizeImportedAsciiItem,
  saveImportedAsciiItem,
} from './asciiStorage';
import type { ImportedAsciiItem } from '../types/ascii';

const FALLBACK_KEY = 'oc.ascii.imports.v1';

function validItem(overrides: Partial<ImportedAsciiItem> = {}): ImportedAsciiItem {
  return {
    id: 'import:wave-1',
    name: 'Wave',
    sourceType: 'text',
    cols: 2,
    rows: 2,
    fps: 10,
    frames: ['~~  ', '--  '],
    frameColors: ['ff0000'.repeat(4), '00ff00'.repeat(4)],
    suggestedInk: '#e89b4a',
    suggestedBg: '#1a130d',
    createdAt: 100,
    ...overrides,
  };
}

describe('loadAsciiSettings', () => {
  afterEach(() => localStorage.clear());

  it('migrates legacy accent ink defaults to the yellow accent', () => {
    localStorage.setItem('oc.ascii.v1', JSON.stringify({ customInk: '#8b87ff' }));
    expect(loadAsciiSettings().customInk).toBe('#f5d547');

    localStorage.setItem('oc.ascii.v1', JSON.stringify({ customInk: '#7AA2F7' }));
    expect(loadAsciiSettings().customInk).toBe(DEFAULT_ASCII_SETTINGS.customInk);
  });

  it('uses theme defaults when no ASCII settings are stored', () => {
    expect(loadAsciiSettings('dune').customInk).toBe('#e89b4a');
    expect(loadAsciiSettings('dune').customBg).toBe('#1a130d');
    expect(loadAsciiSettings('graphite').customInk).toBe('#2dd4bf');
    expect(loadAsciiSettings('graphite').customBg).toBe('#101315');
  });

  it('keeps a user-chosen custom ink color', () => {
    localStorage.setItem('oc.ascii.v1', JSON.stringify({ customInk: '#00ff88' }));
    expect(loadAsciiSettings().customInk).toBe('#00ff88');
  });

  it('migrates the old default and retired background swatches to the blue set', () => {
    localStorage.setItem('oc.ascii.v1', JSON.stringify({ customBg: '#0b1020' }));
    expect(loadAsciiSettings().customBg).toBe('#0b1320');

    localStorage.setItem('oc.ascii.v1', JSON.stringify({ customBg: '#160b07' }));
    expect(loadAsciiSettings().customBg).toBe('#1e3a5f');

    localStorage.setItem('oc.ascii.v1', JSON.stringify({ customBg: '#081018' }));
    expect(loadAsciiSettings().customBg).toBe('#081018');
  });

  it('sanitizes corrupt or out-of-range settings', () => {
    const defaults = defaultAsciiSettings();
    localStorage.setItem('oc.ascii.v1', 'not json');
    expect(loadAsciiSettings()).toEqual(defaults);

    localStorage.setItem(
      'oc.ascii.v1',
      JSON.stringify({
        activeId: 5,
        opacity: 99,
        speed: -1,
        colorMode: 'neon',
        customInk: 'red',
        bgMode: 'nope',
        customBg: 'url(x)',
      })
    );
    expect(loadAsciiSettings()).toEqual({
      ...defaults,
      opacity: 0.9,
      speed: 0.25,
      colorMode: 'auto',
      customInk: defaults.customInk,
      bgMode: 'theme',
      customBg: defaults.customBg,
    });
  });
});

describe('normalizeImportedAsciiItem', () => {
  it('accepts a valid item and clamps fps', () => {
    expect(normalizeImportedAsciiItem(validItem())).toEqual(validItem());
    expect(normalizeImportedAsciiItem(validItem({ fps: 999 }))?.fps).toBe(60);
  });

  it('rejects malformed items and unsafe shapes', () => {
    expect(normalizeImportedAsciiItem(null)).toBeNull();
    expect(normalizeImportedAsciiItem({ ...validItem(), id: '' })).toBeNull();
    expect(normalizeImportedAsciiItem({ ...validItem(), name: '' })).toBeNull();
    expect(normalizeImportedAsciiItem({ ...validItem(), sourceType: 'exe' })).toBeNull();
    expect(normalizeImportedAsciiItem({ ...validItem(), cols: 0 })).toBeNull();
    expect(normalizeImportedAsciiItem({ ...validItem(), cols: 81 })).toBeNull();
    expect(normalizeImportedAsciiItem({ ...validItem(), rows: 41 })).toBeNull();
    expect(normalizeImportedAsciiItem({ ...validItem(), cols: 1.5 })).toBeNull();
    expect(normalizeImportedAsciiItem({ ...validItem(), frames: [] })).toBeNull();
    expect(normalizeImportedAsciiItem({ ...validItem(), frames: ['short'] })).toBeNull();
    expect(
      normalizeImportedAsciiItem({
        ...validItem(),
        frames: Array.from({ length: 91 }, () => '~~  '),
      })
    ).toBeNull();
  });

  it('drops invalid colors and falls back to defaults', () => {
    const item = normalizeImportedAsciiItem({
      ...validItem(),
      frameColors: ['bad', 'bad'],
      suggestedInk: 'red',
      suggestedBg: 'url(x)',
      createdAt: 'now',
      fps: 'fast',
    });
    expect(item).toEqual({
      id: 'import:wave-1',
      name: 'Wave',
      sourceType: 'text',
      cols: 2,
      rows: 2,
      fps: 10,
      frames: ['~~  ', '--  '],
      suggestedInk: DEFAULT_ASCII_SETTINGS.customInk,
      suggestedBg: DEFAULT_ASCII_SETTINGS.customBg,
      createdAt: 0,
    });
  });
});

describe('fallback imported ASCII storage', () => {
  afterEach(() => localStorage.clear());

  it('normalizes stored fallback arrays, drops bad rows, and sorts newest first', async () => {
    localStorage.setItem(
      FALLBACK_KEY,
      JSON.stringify([
        validItem({ id: 'old', createdAt: 10 }),
        validItem({ id: 'bad', frames: ['x'] }),
        null,
        validItem({ id: 'new', createdAt: 50 }),
      ])
    );
    const items = await loadImportedAsciiItems();
    expect(items.map(item => item.id)).toEqual(['new', 'old']);
  });

  it('ignores non-array and invalid JSON fallback data', async () => {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify({ nope: true }));
    expect(await loadImportedAsciiItems()).toEqual([]);
    localStorage.setItem(FALLBACK_KEY, 'not json');
    expect(await loadImportedAsciiItems()).toEqual([]);
  });

  it('saves normalized items, replaces by id, caps the list, and rejects invalid items', async () => {
    await saveImportedAsciiItem(validItem({ id: 'a', createdAt: 1 }));
    await saveImportedAsciiItem(validItem({ id: 'b', createdAt: 2 }));
    await saveImportedAsciiItem(validItem({ id: 'a', name: 'Updated', createdAt: 3 }));

    const stored = await loadImportedAsciiItems();
    expect(stored.map(item => item.id)).toEqual(['a', 'b']);
    expect(stored[0]?.name).toBe('Updated');

    await expect(
      saveImportedAsciiItem(validItem({ id: 'bad', frames: ['x'] }))
    ).rejects.toThrow('Could not save ASCII art.');
  });
});
