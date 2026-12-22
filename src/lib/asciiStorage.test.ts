import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_ASCII_SETTINGS, loadAsciiSettings } from './asciiStorage';

describe('loadAsciiSettings', () => {
  afterEach(() => localStorage.clear());

  it('migrates legacy accent ink defaults to the yellow accent', () => {
    localStorage.setItem('oc.ascii.v1', JSON.stringify({ customInk: '#8b87ff' }));
    expect(loadAsciiSettings().customInk).toBe('#f5d547');

    localStorage.setItem('oc.ascii.v1', JSON.stringify({ customInk: '#7AA2F7' }));
    expect(loadAsciiSettings().customInk).toBe(DEFAULT_ASCII_SETTINGS.customInk);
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
});
