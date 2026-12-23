import { Files } from 'lucide-react';
import type { ToolMeta } from '../../types';

export const mergePdfMeta: ToolMeta = {
  category: 'pdf',
  slug: 'merge',
  title: 'Merge PDF',
  description: 'Combine PDF files into one document, in the order you choose.',
  icon: Files,
  keywords: ['combine', 'join', 'pdf', 'merge'],
  notes: [
    'Accepts PDF files only: up to 20 files, 25 MB each, 60 MB total, and 500 pages.',
    'Files are combined in the order shown. Use the arrow buttons to reorder them.',
    'Password-protected PDFs are rejected. Remove the password first.',
    'Everything runs in this tab. Files are not uploaded or saved.',
  ],
};
