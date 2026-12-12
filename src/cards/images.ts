import type { PDFDocument, PDFImage } from 'pdf-lib';
import aplUrl from '../icons/bolt.svg';
import meleeUrl from '../icons/sword.svg';
import moveUrl from '../icons/arrows-right.svg';
import rangedUrl from '../icons/bow.svg';
import saveUrl from '../icons/shield.svg';
import woundsUrl from '../icons/heartbeat.svg';

const iconUrls = {
  apl: aplUrl, move: moveUrl, save: saveUrl, wounds: woundsUrl, ranged: rangedUrl, melee: meleeUrl,
};

export type Icons = Record<keyof typeof iconUrls, PDFImage>;

const ICON_PIXELS = 512;
const PIXELS_PER_MM = 600 / 25.4; // 600 dpi

/** Embeds the card icons, recoloured from black to `color` (any CSS color). */
export async function embedIcons(pdf: PDFDocument, color: string): Promise<Icons> {
  const embedded = await Promise.all(Object.entries(iconUrls).map(async ([name, url]) => {
    const icon = await loadSvg(url);
    const image = await embedDrawing(pdf, ICON_PIXELS, ICON_PIXELS, (context) => {
      context.drawImage(icon, 0, 0, ICON_PIXELS, ICON_PIXELS);
      context.globalCompositeOperation = 'source-in';
      context.fillStyle = color;
      context.fillRect(0, 0, ICON_PIXELS, ICON_PIXELS);
    });
    return [name, image];
  }));
  return Object.fromEntries(embedded) as Icons;
}

/**
 * Embeds a whole image, fitted into the right side of a box of the given size in mm. Redrawing it at print resolution
 * keeps the PDF small and applies the rotation stored in phone photos, which PDFs ignore.
 */
export async function embedFitted(pdf: PDFDocument, url: string, width: number, height: number): Promise<PDFImage> {
  const image = await loadBitmap(url);
  const boxWidth = Math.round(width * PIXELS_PER_MM);
  const boxHeight = Math.round(height * PIXELS_PER_MM);
  const scale = Math.min(boxWidth / image.width, boxHeight / image.height);
  const drawnWidth = image.width * scale;
  const drawnHeight = image.height * scale;

  return embedDrawing(pdf, boxWidth, boxHeight, (context) => {
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, boxWidth - drawnWidth, (boxHeight - drawnHeight) / 2, drawnWidth, drawnHeight);
  });
}

/** An image element, because `createImageBitmap` cannot read SVG files. */
async function loadSvg(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

async function loadBitmap(url: string): Promise<ImageBitmap> {
  return createImageBitmap(await (await fetch(url)).blob());
}

async function embedDrawing(
  pdf: PDFDocument,
  width: number,
  height: number,
  draw: (context: OffscreenCanvasRenderingContext2D) => void,
): Promise<PDFImage> {
  const canvas = new OffscreenCanvas(width, height);
  draw(canvas.getContext('2d')!);
  return pdf.embedPng(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer());
}
