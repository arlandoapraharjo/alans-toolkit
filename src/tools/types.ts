import type { LucideIcon } from 'lucide-react';

export type ToolCategoryId = 'pdf' | 'text';

export interface ToolMeta {
  category: ToolCategoryId;
  slug: string;
  title: string;
  description: string;
  icon: LucideIcon;
  keywords: readonly string[];
  notes: readonly string[];
}

export interface ToolCategory {
  id: ToolCategoryId;
  title: string;
  description: string;
  icon: LucideIcon;
}
