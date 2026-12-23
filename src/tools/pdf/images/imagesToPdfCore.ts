import { PDFDocument, type PDFImage } from 'pdf-lib';
import { imageDimensions, type ImageKind } from '../../shared/fileBytes';
import { formatBytes } from '../../shared/files';
import { verifyPdfOutput } from '../../shared/pdf';
import { IMAGES_TO_PDF_LIMITS } from './limits';

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN = 24;

export interface ImageInput {
  bytes: Uint8Array;
  kind: ImageKind;
}

export interface ImagesToPdfOutput {
  bytes: Uint8Array;
  pageCount: number;
}

function imageLabel(kind: ImageKind): string {
  return kind === 'png' ? 'PNG' : 'JPEG';
}

export async function imagesToPdfBytes(
  inputs: readonly ImageInput[]
): Promise<ImagesToPdfOutput> {
  if (inputs.length === 0) throw new Error('Choose at least one JPG or PNG image.');
  if (inputs.length > IMAGES_TO_PDF_LIMITS.maxFiles) {
    throw new Error(
      `You can add up to ${IMAGES_TO_PDF_LIMITS.maxFiles} images at once.`
    );
  }
  let total = 0;
  for (let i = 0; i < inputs.length; i++) {
    const bytes = inputs[i]!.bytes;
    if (bytes.byteLength === 0) throw new Error(`Image ${i + 1} is empty.`);
    if (bytes.byteLength > IMAGES_TO_PDF_LIMITS.maxFileBytes) {
      throw new Error(
        `Image ${i + 1} is too large. The limit is ${formatBytes(IMAGES_TO_PDF_LIMITS.maxFileBytes)}.`
      );
    }
    total += bytes.byteLength;
  }
  if (total > IMAGES_TO_PDF_LIMITS.maxTotalBytes) {
    throw new Error(
      `The selected images total ${formatBytes(total)}. The limit is ${formatBytes(IMAGES_TO_PDF_LIMITS.maxTotalBytes)}.`
    );
  }

  const out = await PDFDocument.create();
  for (let i = 0; i < inputs.length; i++) {
    const input = inputs[i]!;
    const label = `Image ${i + 1}`;
    const dims = imageDimensions(input.bytes, input.kind);
    if (!dims) {
      throw new Error(`${label} could not be read as a ${imageLabel(input.kind)} image.`);
    }
    if (
      dims.width > IMAGES_TO_PDF_LIMITS.maxDimension ||
      dims.height > IMAGES_TO_PDF_LIMITS.maxDimension ||
      dims.width * dims.height > IMAGES_TO_PDF_LIMITS.maxPixels
    ) {
      throw new Error(
        `${label} is too large (${dims.width} × ${dims.height} px). The limit is 10,000 px per side and 40 megapixels.`
      );
    }
    let embedded: PDFImage;
    try {
      embedded =
        input.kind === 'png'
          ? await out.embedPng(input.bytes)
          : await out.embedJpg(input.bytes);
    } catch {
      throw new Error(`${label} could not be read as a ${imageLabel(input.kind)} image.`);
    }
    const page = out.addPage([A4_WIDTH, A4_HEIGHT]);
    const scale = Math.min(
      (A4_WIDTH - MARGIN * 2) / embedded.width,
      (A4_HEIGHT - MARGIN * 2) / embedded.height,
      1
    );
    const width = embedded.width * scale;
    const height = embedded.height * scale;
    page.drawImage(embedded, {
      x: (A4_WIDTH - width) / 2,
      y: (A4_HEIGHT - height) / 2,
      width,
      height,
    });
  }

  const bytes = await out.save({ useObjectStreams: true });
  await verifyPdfOutput(bytes, inputs.length);
  return { bytes, pageCount: inputs.length };
}
