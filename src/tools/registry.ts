import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { CheckCircle2, FileText, ListTodo } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ToolCategory, ToolCategoryId, ToolMeta } from './types';
import { mergePdfMeta } from './pdf/merge/meta';
import { splitPdfMeta } from './pdf/split/meta';
import { imagesToPdfMeta } from './pdf/images/meta';

export const TOOL_CATEGORIES: readonly ToolCategory[] = [
  {
    id: 'pdf',
    title: 'PDF',
    description: 'Merge, split, and assemble PDFs without uploading them.',
    icon: FileText,
  },
];

export const TOOLS: readonly ToolMeta[] = [mergePdfMeta, splitPdfMeta, imagesToPdfMeta];

export function toolPath(tool: Pick<ToolMeta, 'category' | 'slug'>): string {
  return `/tools/${tool.category}/${tool.slug}`;
}

export function findTool(
  category: string | undefined,
  slug: string | undefined
): ToolMeta | undefined {
  return TOOLS.find(tool => tool.category === category && tool.slug === slug);
}

export function toolsInCategory(category: ToolCategoryId): ToolMeta[] {
  return TOOLS.filter(tool => tool.category === category);
}

export function searchTools(query: string): ToolMeta[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...TOOLS];
  return TOOLS.filter(tool =>
    [tool.title, tool.description, ...tool.keywords].some(text =>
      text.toLowerCase().includes(q)
    )
  );
}

// Loaders stay dynamic so heavy tool libraries never enter the entry or landing chunks.
const toolLoaders: Record<string, () => Promise<{ default: ComponentType }>> = {
  'pdf/merge': () => import('./pdf/merge/MergePdf'),
  'pdf/split': () => import('./pdf/split/SplitPdf'),
  'pdf/images-to-pdf': () => import('./pdf/images/ImagesToPdf'),
};

export const TOOL_COMPONENTS: Readonly<Record<string, LazyExoticComponent<ComponentType>>> = {
  'pdf/merge': lazy(toolLoaders['pdf/merge']!),
  'pdf/split': lazy(toolLoaders['pdf/split']!),
  'pdf/images-to-pdf': lazy(toolLoaders['pdf/images-to-pdf']!),
};

export interface FolderItem {
  title: string;
  description: string;
  path: string;
  icon: LucideIcon;
  meta?: string;
}

export interface FeatureFolder {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  items: FolderItem[];
}

export const FEATURE_FOLDERS: readonly FeatureFolder[] = [
  {
    id: 'tasks',
    title: 'Tasks',
    description: 'A quiet task workspace with collections, subtasks, due dates, and optional AI capture.',
    icon: ListTodo,
    items: [
      {
        title: 'Task workspace',
        description: 'Capture, focus, and finish. Tasks stay on this device.',
        path: '/tasks',
        icon: CheckCircle2,
        meta: 'Local',
      },
    ],
  },
  ...TOOL_CATEGORIES.map(category => ({
    id: category.id,
    title: category.title,
    description: category.description,
    icon: category.icon,
    items: toolsInCategory(category.id).map(tool => ({
      title: tool.title,
      description: tool.description,
      path: toolPath(tool),
      icon: tool.icon,
      meta: category.title,
    })),
  })).filter(folder => folder.items.length > 0),
];
