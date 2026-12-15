import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { DEFAULT_ASCII_SETTINGS } from '../../lib/asciiStorage';
import type { AsciiSettings, ImportedAsciiItem } from '../../types/ascii';
import { AsciiGalleryDialog } from './AsciiGalleryDialog';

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

afterEach(() => {
  cleanup();
});

describe('AsciiGalleryDialog', () => {
  it('switches presets, customizes color/background, and imports/deletes items', async () => {
    let currentSettings: AsciiSettings = { ...DEFAULT_ASCII_SETTINGS };
    const onChangeSettings = vi.fn((next: AsciiSettings) => {
      currentSettings = next;
    });
    const onImportItem = vi.fn(async () => {});
    const onDeleteItem = vi.fn(async () => {});

    const imported: ImportedAsciiItem = {
      id: 'import:cat',
      name: 'Bongo',
      sourceType: 'gif',
      cols: 4,
      rows: 2,
      fps: 8,
      frames: ['########'],
      frameColors: ['ff5500'.repeat(8)],
      suggestedInk: '#ff5500',
      suggestedBg: '#120804',
      createdAt: 1,
    };

    const { container, rerender } = render(
      <AsciiGalleryDialog
        open
        onClose={vi.fn()}
        settings={currentSettings}
        onChangeSettings={onChangeSettings}
        importedItems={[imported]}
        onImportItem={onImportItem}
        onDeleteItem={onDeleteItem}
      />
    );

    // Select a built-in preset
    fireEvent.click(screen.getByRole('button', { name: /3D Donut/i }));
    expect(onChangeSettings).toHaveBeenLastCalledWith(
      expect.objectContaining({ activeId: 'donut' })
    );

    // Switch background to Adapt to art
    fireEvent.click(screen.getByRole('button', { name: 'Adapt to art' }));
    expect(onChangeSettings).toHaveBeenLastCalledWith(
      expect.objectContaining({ bgMode: 'adapt' })
    );

    // Select imported item and enable GIF colors
    rerender(
      <AsciiGalleryDialog
        open
        onClose={vi.fn()}
        settings={currentSettings}
        onChangeSettings={onChangeSettings}
        importedItems={[imported]}
        onImportItem={onImportItem}
        onDeleteItem={onDeleteItem}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Bongo 1 frame/i }));
    rerender(
      <AsciiGalleryDialog
        open
        onClose={vi.fn()}
        settings={currentSettings}
        onChangeSettings={onChangeSettings}
        importedItems={[imported]}
        onImportItem={onImportItem}
        onDeleteItem={onDeleteItem}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'GIF colors' }));
    expect(onChangeSettings).toHaveBeenLastCalledWith(
      expect.objectContaining({ colorMode: 'original' })
    );

    // Import an ASCII .txt file
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['* *\n * '], 'spark.txt', { type: 'text/plain' });
    Object.defineProperty(file, 'text', { value: async () => '* *\n * ' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(onImportItem).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'spark', sourceType: 'text' })
      );
    });

    // Delete imported item
    fireEvent.click(screen.getByRole('button', { name: 'Delete Bongo' }));
    expect(onDeleteItem).toHaveBeenCalledWith('import:cat');
  });
});
