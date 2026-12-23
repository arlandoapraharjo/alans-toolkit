import { Images } from 'lucide-react';
import type { ToolMeta } from '../../types';

export const imagesToPdfMeta: ToolMeta = {
  category: 'pdf',
  slug: 'images-to-pdf',
  title: 'Images to PDF',
  description: 'Turn JPG and PNG images into a single PDF, one image per page.',
  icon: Images,
  keywords: ['jpg', 'jpeg', 'png', 'photo', 'convert', 'pdf'],
  notes: [
    'Accepts JPG and PNG images: up to 20 images, 15 MB each, 40 MB total.',
    'Each image gets its own A4 page, centered and scaled to fit.',
    'Images over 40 megapixels or 10,000 px on a side are rejected.',
    'Everything runs in this tab. Files are not uploaded or saved.',
  ],
};
