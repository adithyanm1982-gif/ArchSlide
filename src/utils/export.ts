import type { SlideTheme } from '../data/themes';

const PNG_SCALE = 2;
const MAX_CANVAS_DIMENSION = 16_384;
const MAX_CANVAS_PIXELS = 16_000_000;
const SVG_MIME = 'image/svg+xml;charset=utf-8';
const JPEG_QUALITY = 0.92;

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoke later so slower browsers can start the download first.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportSvg(slideSvg: string): void {
  const file = withXmlHeader(slideSvg);
  downloadBlob(new Blob([file], { type: SVG_MIME }), 'archslide-diagram.svg');
}

function withXmlHeader(slideSvg: string): string {
  return /^\s*<\?xml\b/.test(slideSvg)
    ? slideSvg
    : `<?xml version="1.0" encoding="UTF-8"?>\n${slideSvg}`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The browser could not rasterise this diagram.'));
    image.src = src;
  });
}

export function getRasterCanvasSize(width: number, height: number): { width: number; height: number } {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('Diagram dimensions must be positive finite numbers.');
  }
  const scale = Math.min(
    PNG_SCALE,
    MAX_CANVAS_DIMENSION / width,
    MAX_CANVAS_DIMENSION / height,
    Math.sqrt(MAX_CANVAS_PIXELS / (width * height)),
  );
  return {
    width: Math.max(1, Math.floor(width * scale)),
    height: Math.max(1, Math.floor(height * scale)),
  };
}

/** Raster outputs all originate from the same composed SVG shown in the preview. */
async function rasterise(slideSvg: string, background: string): Promise<HTMLCanvasElement> {
  const parsed = new DOMParser().parseFromString(slideSvg, 'image/svg+xml');
  const root = parsed.documentElement;
  if (root.localName !== 'svg' || parsed.querySelector('parsererror')) {
    throw new Error('The composed diagram SVG is invalid.');
  }
  const dimensions = getRasterCanvasSize(Number(root.getAttribute('width')), Number(root.getAttribute('height')));
  root.setAttribute('width', String(dimensions.width));
  root.setAttribute('height', String(dimensions.height));
  const sized = new XMLSerializer().serializeToString(root);
  const { width, height } = dimensions;
  // A data URL (not a blob URL) keeps the canvas untainted in more browsers.
  const image = await loadImage(`data:${SVG_MIME},${encodeURIComponent(sized)}`);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available in this browser.');
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return canvas;
}

function encodeCanvas(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error(`${mimeType.slice(6).toUpperCase()} encoding failed.`));
      } else if (blob.type !== mimeType) {
        reject(new Error(`This browser does not support ${mimeType.slice(6).toUpperCase()} export.`));
      } else {
        resolve(blob);
      }
    }, mimeType, quality);
  });
}

async function rasterBlob(slideSvg: string, background: string, mimeType: string, quality?: number): Promise<Blob> {
  const canvas = await rasterise(slideSvg, background);
  try {
    return await encodeCanvas(canvas, mimeType, quality);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function exportPng(slideSvg: string, background = '#ffffff'): Promise<void> {
  downloadBlob(await rasterBlob(slideSvg, background, 'image/png'), 'diagram.png');
}

export async function exportJpeg(slideSvg: string, background = '#ffffff'): Promise<void> {
  downloadBlob(await rasterBlob(slideSvg, background, 'image/jpeg', JPEG_QUALITY), 'diagram.jpg');
}

export async function exportWebp(slideSvg: string, background = '#ffffff'): Promise<void> {
  downloadBlob(await rasterBlob(slideSvg, background, 'image/webp', JPEG_QUALITY), 'diagram.webp');
}

export async function exportZip(slideSvg: string, sourceCode: string, background = '#ffffff'): Promise<void> {
  const canvas = await rasterise(slideSvg, background);
  try {
    const [png, jpeg, webp] = await Promise.all([
      encodeCanvas(canvas, 'image/png'),
      encodeCanvas(canvas, 'image/jpeg', JPEG_QUALITY),
      encodeCanvas(canvas, 'image/webp', JPEG_QUALITY),
    ]);
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    zip.file('diagram.png', png);
    zip.file('diagram.jpg', jpeg);
    zip.file('diagram.webp', webp);
    zip.file('diagram.svg', withXmlHeader(slideSvg));
    zip.file('diagram.mmd', sourceCode);
    const blob = await zip.generateAsync({
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });
    downloadBlob(blob, 'archslide-diagram.zip');
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

const PPTX_WIDTH = 13.333;

export async function exportPptx(slideSvg: string, theme: SlideTheme): Promise<void> {
  const canvas = await rasterise(slideSvg, theme.background);
  const png = canvas.toDataURL('image/png');
  // Loaded on first use so it does not weigh down the initial page.
  const { default: PptxGenJS } = await import('pptxgenjs');
  const pptx = new PptxGenJS();
  const pptxHeight = PPTX_WIDTH * canvas.height / canvas.width;
  canvas.width = 0;
  canvas.height = 0;
  pptx.defineLayout({ name: 'ARCHSLIDE_CONTENT', width: PPTX_WIDTH, height: pptxHeight });
  pptx.layout = 'ARCHSLIDE_CONTENT';
  const slide = pptx.addSlide();
  slide.background = { color: theme.background.slice(1) };
  slide.addImage({ data: png, x: 0, y: 0, w: PPTX_WIDTH, h: pptxHeight, altText: 'ArchSlide diagram' });
  await pptx.writeFile({ fileName: 'archslide-slide.pptx', compression: true });
}
