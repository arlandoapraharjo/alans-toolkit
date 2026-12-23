import { describe, expect, it } from 'vitest';
import { computeGridSize, parseAsciiTextFile, pixelsToAsciiFrame } from './asciiImport';

describe('asciiImport', () => {
  it('computes aspect-corrected monospace grid dimensions within bounds', () => {
    const wide = computeGridSize(1920, 1080);
    expect(wide.cols).toBeLessThanOrEqual(80);
    expect(wide.rows).toBeLessThanOrEqual(40);
    expect(wide.cols).toBeGreaterThan(wide.rows);
  });

  it('samples RGBA pixels into ASCII characters and palette hints', () => {
    // 2x2 grid: bright green center/top-left pixel, dark corner pixels
    const rgba = new Uint8ClampedArray([
      20, 240, 80, 255, 10, 15, 20, 255,
      10, 15, 20, 255, 10, 15, 20, 255,
    ]);
    const frame = pixelsToAsciiFrame(rgba, 2, 2);
    expect(frame.chars.length).toBe(4);
    expect(frame.chars[0]).not.toBe(' ');
    expect(frame.colors.length).toBe(24);
    expect(frame.inkSample[1]).toBe(240);
  });

  it('parses multi-frame .txt, .json, and .cast ASCII files', () => {
    const txt = parseAsciiTextFile('wave.txt', '~~\n--\n---\n--\n~~');
    expect(txt.frames.length).toBe(2);
    expect(txt.cols).toBe(2);
    expect(txt.rows).toBe(2);

    const duneTxt = parseAsciiTextFile('wave.txt', '~~', 'dune');
    expect(duneTxt.suggestedInk).toBe('#e89b4a');
    expect(duneTxt.suggestedBg).toBe('#1a130d');

    const json = parseAsciiTextFile('spin.json', JSON.stringify({ fps: 15, frames: ['|', '/'] }));
    expect(json.fps).toBe(15);
    expect(json.frames).toEqual(['|', '/']);

    const cast = parseAsciiTextFile(
      'term.cast',
      [
        JSON.stringify({ version: 2, width: 10, height: 2 }),
        JSON.stringify([0.1, 'o', '\x1b[2Jhello']),
        JSON.stringify([0.2, 'o', '\x1b[2Jworld']),
      ].join('\n')
    );
    expect(cast.frames.length).toBe(2);
  });
});
