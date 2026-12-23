import { Scissors } from 'lucide-react';
import type { ToolMeta } from '../../types';

export const splitPdfMeta: ToolMeta = {
  category: 'pdf',
  slug: 'split',
  title: 'Split PDF',
  description: 'Keep only the pages you choose and save them as a new PDF.',
  icon: Scissors,
  keywords: ['extract', 'pages', 'range', 'split', 'pdf'],
  notes: [
    'Accepts one PDF up to 25 MB and 500 pages.',
    'Enter pages and ranges like 1-3, 5, 8-10. Use 8- to keep through the last page.',
    'Pages are copied in the order you list them. Password-protected PDFs are rejected.',
    'Everything runs in this tab. Files are not uploaded or saved.',
  ],
};
