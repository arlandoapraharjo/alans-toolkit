import { useCallback, useEffect, useRef, useState } from 'react';
import type { CollectionIcon, CollectionItem } from '../types/todo';
import { DEFAULT_COLLECTIONS } from '../lib/tasks';
import { COLLECTION_ICON_ORDER, suggestCollectionIcon } from '../lib/collectionIcons';

const COLLECTIONS_KEY = 'oc.collections.v1';

function parseCollections(raw: string | null): CollectionItem[] | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const list = parsed
      .slice(0, 100)
      .map(item => {
        if (!item || typeof item !== 'object') return null;
        const obj = item as Record<string, unknown>;
        const name = typeof obj.name === 'string' ? obj.name.slice(0, 32).trim() : '';
        if (!name) return null;
        const icon = COLLECTION_ICON_ORDER.find(i => i === obj.icon) ?? 'folder';
        return { name, icon };
      })
      .filter((c): c is CollectionItem => c !== null);

    const seen = new Set<string>();
    const unique = list.filter(c => {
      const key = c.name.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (!unique.length) return null;
    if (!unique.some(c => c.name.toLowerCase() === 'general')) {
      unique.push({ name: 'General', icon: 'folder' });
    }
    return unique;
  } catch {
    return null;
  }
}

function loadCollections(): CollectionItem[] {
  try {
    return parseCollections(localStorage.getItem(COLLECTIONS_KEY)) ?? DEFAULT_COLLECTIONS;
  } catch {
    return DEFAULT_COLLECTIONS;
  }
}

export function useCollections() {
  const [collections, setCollections] = useState<CollectionItem[]>(loadCollections);
  const [storageError, setStorageError] = useState<string | null>(null);
  const collectionsRef = useRef(collections);

  useEffect(() => {
    collectionsRef.current = collections;
  }, [collections]);

  const persist = useCallback((next: CollectionItem[]) => {
    collectionsRef.current = next;
    setCollections(next);
    try {
      localStorage.setItem(COLLECTIONS_KEY, JSON.stringify(next));
      setStorageError(null);
    } catch {
      setStorageError('Could not save collections to this browser.');
    }
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== COLLECTIONS_KEY || event.newValue === null) return;
      const next = parseCollections(event.newValue);
      if (!next) return;
      collectionsRef.current = next;
      setCollections(prev => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addCollection = useCallback(
    (rawName: string, icon: CollectionIcon = 'folder') => {
      const name = rawName.slice(0, 32).trim();
      if (!name) return false;
      const current = collectionsRef.current;
      if (current.some(c => c.name.toLowerCase() === name.toLowerCase())) return false;
      persist([...current, { name, icon }]);
      return true;
    },
    [persist]
  );

  const renameCollection = useCallback(
    (oldName: string, rawNewName: string) => {
      if (oldName.toLowerCase() === 'general') return false;
      const newName = rawNewName.slice(0, 32).trim();
      if (!newName) return false;
      const current = collectionsRef.current;
      if (!current.some(c => c.name === oldName)) return false;
      if (
        oldName.toLowerCase() !== newName.toLowerCase() &&
        current.some(c => c.name.toLowerCase() === newName.toLowerCase())
      ) {
        return false;
      }
      persist(
        current.map(c => {
          if (c.name !== oldName) return c;
          const keepCustomIcon = c.icon !== 'folder' && c.icon !== suggestCollectionIcon(c.name);
          return {
            name: newName,
            icon: keepCustomIcon ? c.icon : suggestCollectionIcon(newName),
          };
        })
      );
      return true;
    },
    [persist]
  );

  const deleteCollection = useCallback(
    (name: string) => {
      if (name.toLowerCase() === 'general') return;
      persist(collectionsRef.current.filter(c => c.name !== name));
    },
    [persist]
  );

  const reorderCollections = useCallback(
    (next: CollectionItem[]) => {
      const current = collectionsRef.current;
      if (next.length !== current.length) return;
      const byName = new Map(current.map(c => [c.name, c]));
      const ordered = next.map(c => byName.get(c.name));
      if (ordered.some(c => !c)) return;
      persist(ordered as CollectionItem[]);
    },
    [persist]
  );

  return {
    collections,
    storageError,
    addCollection,
    renameCollection,
    deleteCollection,
    reorderCollections,
    setCollections: persist,
  };
}
