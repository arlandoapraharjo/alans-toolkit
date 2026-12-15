import { describe, expect, it } from 'vitest';
import { COLLECTION_ICONS, suggestCollectionIcon } from './collectionIcons';

describe('suggestCollectionIcon', () => {
  it('matches domain keywords to appropriate collection icons', () => {
    expect(suggestCollectionIcon('Bucket list')).toBe('bucket');
    expect(suggestCollectionIcon('Ideas')).toBe('lightbulb');
    expect(suggestCollectionIcon('App idea')).toBe('lightbulb');
    expect(suggestCollectionIcon('Groceries')).toBe('cart');
    expect(suggestCollectionIcon('Gym & Fitness')).toBe('dumbbell');
    expect(suggestCollectionIcon('Travel plans')).toBe('plane');
    expect(suggestCollectionIcon('Homework')).toBe('graduation');
    expect(suggestCollectionIcon('Side project')).toBe('rocket');
    expect(suggestCollectionIcon('Finance')).toBe('wallet');
    expect(suggestCollectionIcon('Movies')).toBe('film');
  });

  it('falls back to folder for unrecognized or blank names and maps every icon', () => {
    expect(suggestCollectionIcon('')).toBe('folder');
    expect(suggestCollectionIcon('   ')).toBe('folder');
    expect(suggestCollectionIcon('Miscellaneous')).toBe('folder');
    expect(Object.keys(COLLECTION_ICONS).length).toBeGreaterThan(8);
  });
});
