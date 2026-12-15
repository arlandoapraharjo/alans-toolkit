import { useCallback, useEffect, useRef, useState } from 'react';
import type { CollectionIcon, CollectionItem } from '../types/todo';
import { DEFAULT_COLLECTIONS } from '../lib/tasks';

const COLLECTIONS_KEY = 'oc.collections.v1';

const VALID_ICONS: CollectionIcon[] = [
  'folder',
  'briefcase',
  'user',
  'palette',
  'flame',
  'code',
  'book',
  'star',
];

function loadCollections(): CollectionItem[] {
  try {
    const raw = localStorage.getItem(COLLECTIONS_KEY);
    if (!raw) return DEFAULT_COLLECTIONS;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_COLLECTIONS;
    const list = parsed
      .map(item => {
        if (!item || typeof item !== 'object') return null;
        const obj = item as Record<string, unknown>;
        const name = typeof obj.name === 'string' ? obj.name.slice(0, 32).trim() : '';
        if (!name) return null;
        const icon = VALID_ICONS.find(i => i === obj.icon) ?? 'folder';
        return { name, icon };
      })
      .filter((c): c is CollectionItem => c !== null);

    if (!list.length) return DEFAULT_COLLECTIONS;
    if (!list.some(c => c.name.toLowerCase() === 'general')) {
      list.push({ name: 'General', icon: 'folder' });
    }
    return list;
  } catch {
    return DEFAULT_COLLECTIONS;
  }
}

export function useCollections() {
  const [collections, setCollections] = useState<CollectionItem[]>(loadCollections);
  const collectionsRef = useRef(collections);

  useEffect(() => {
    collectionsRef.current = collections;
  }, [collections]);

  useEffect(() => {
    try {
      localStorage.setItem(COLLECTIONS_KEY, JSON.stringify(collections));
    } catch {
      /* ignore storage quota/private mode errors */
    }
  }, [collections]);

  const addCollection = useCallback((rawName: string, icon: CollectionIcon = 'folder') => {
    const name = rawName.slice(0, 32).trim();
    if (!name) return false;
    const current = collectionsRef.current;
    if (current.some(c => c.name.toLowerCase() === name.toLowerCase())) return false;
    const next = [...current, { name, icon }];
    collectionsRef.current = next;
    setCollections(next);
    return true;
  }, []);

  const renameCollection = useCallback((oldName: string, rawNewName: string) => {
    if (oldName.toLowerCase() === 'general') return false;
    const newName = rawNewName.slice(0, 32).trim();
    if (!newName) return false;
    const current = collectionsRef.current;
    if (
      oldName.toLowerCase() !== newName.toLowerCase() &&
      current.some(c => c.name.toLowerCase() === newName.toLowerCase())
    ) {
      return false;
    }
    const next = current.map(c => (c.name === oldName ? { ...c, name: newName } : c));
    collectionsRef.current = next;
    setCollections(next);
    return true;
  }, []);

  const deleteCollection = useCallback((name: string) => {
    if (name.toLowerCase() === 'general') return;
    const next = collectionsRef.current.filter(c => c.name !== name);
    collectionsRef.current = next;
    setCollections(next);
  }, []);

  return {
    collections,
    addCollection,
    renameCollection,
    deleteCollection,
    setCollections,
  };
}
