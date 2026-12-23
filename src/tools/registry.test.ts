import { describe, expect, it } from 'vitest';
import {
  FEATURE_FOLDERS,
  TOOL_CATEGORIES,
  TOOL_COMPONENTS,
  TOOLS,
  findTool,
  searchTools,
  toolPath,
  toolsInCategory,
} from './registry';

describe('tool registry', () => {
  it('has unique category/slug pairs and a lazy component for every tool', () => {
    const keys = TOOLS.map(tool => `${tool.category}/${tool.slug}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const tool of TOOLS) {
      expect(TOOL_COMPONENTS[`${tool.category}/${tool.slug}`]).toBeDefined();
      expect(toolPath(tool)).toBe(`/tools/${tool.category}/${tool.slug}`);
      expect(tool.notes.length).toBeGreaterThan(0);
    }
    expect(TOOLS.length).toBeGreaterThanOrEqual(3);
  });

  it('finds tools by category and slug and lists categories', () => {
    expect(findTool('pdf', 'merge')?.title).toBe('Merge PDF');
    expect(findTool('pdf', 'missing')).toBeUndefined();
    expect(findTool('nope', 'merge')).toBeUndefined();
    expect(toolsInCategory('pdf').map(t => t.slug)).toContain('split');
    expect(TOOL_CATEGORIES.map(c => c.id)).toEqual(['pdf']);
  });

  it('searches titles, descriptions, and keywords case-insensitively', () => {
    expect(searchTools('').length).toBe(TOOLS.length);
    expect(searchTools('  MERGE ').map(t => t.slug)).toContain('merge');
    expect(searchTools('jpg').map(t => t.slug)).toContain('images-to-pdf');
    expect(searchTools('no-such-tool')).toEqual([]);
  });

  it('builds landing folders with only real routes', () => {
    const routes = new Set(['/', '/tasks', '/tools', ...TOOLS.map(toolPath)]);
    for (const folder of FEATURE_FOLDERS) {
      expect(folder.items.length).toBeGreaterThan(0);
      for (const item of folder.items) expect(routes.has(item.path)).toBe(true);
    }
    expect(FEATURE_FOLDERS.find(f => f.id === 'tasks')?.items[0]?.path).toBe('/tasks');
    const pdfFolder = FEATURE_FOLDERS.find(f => f.id === 'pdf');
    expect(pdfFolder?.items.map(item => item.path)).toEqual([
      '/tools/pdf/merge',
      '/tools/pdf/split',
      '/tools/pdf/images-to-pdf',
    ]);
  });
});
