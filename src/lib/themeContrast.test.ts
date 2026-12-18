// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');

function readTokens(selector: string) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const block = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map(m => [m[1]!, m[2]!])
  );
}

function luminance(hex: string) {
  const channels = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const themes = { light: readTokens(':root'), dark: readTokens('.dark') };

describe.each(Object.entries(themes))('%s theme contrast', (_name, t) => {
  it('keeps text, accent, and status colors readable on every surface', () => {
    for (const surface of ['bg', 'panel', 'surface', 'surface-hover']) {
      for (const fg of ['fg', 'muted', 'subtle', 'accent', 'success', 'warning', 'danger']) {
        expect(contrast(t[fg]!, t[surface]!), `${fg} on ${surface}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    expect(contrast(t['accent-fg']!, t.accent!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t['accent-hover']!, t.bg!)).toBeGreaterThanOrEqual(4.5);
  });
});

it('keeps light mode control borders distinguishable', () => {
  expect(contrast(themes.light['border-strong']!, themes.light.bg!)).toBeGreaterThanOrEqual(3);
});
