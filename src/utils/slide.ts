import type { SlideTheme } from '../data/themes';

const CANVAS_PADDING = 48;
const TITLE_HEADER_HEIGHT = 72;
const TITLE_FONT_SIZE = 28;
const MAX_TITLE_LENGTH = 120;

export interface Slide {
  svg: string;
  width: number;
  height: number;
}

/**
 * Places the Mermaid SVG in a content-sized canvas. The preview and every
 * download use this same composed document.
 */
export function composeSlide(diagramSvg: string, theme: SlideTheme, title?: string): Slide {
  const parsed = new DOMParser().parseFromString(diagramSvg, 'text/html');
  const diagram = parsed.querySelector('svg');
  if (!diagram) throw new Error('Renderer returned no SVG.');

  const box = diagram.getAttribute('viewBox')?.split(/[\s,]+/).map(Number);
  if (!box || box.length !== 4
    || !box.every((value) => Number.isFinite(value))
    || !(box[2] > 0 && box[3] > 0)) {
    throw new Error('Diagram is empty.');
  }
  const boxWidth = box[2];
  const boxHeight = box[3];

  const cleanTitle = title?.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE_LENGTH) ?? '';
  const titleHeight = cleanTitle ? TITLE_HEADER_HEIGHT : 0;
  const titleWidth = cleanTitle.length * TITLE_FONT_SIZE * 0.65;
  const width = Math.ceil(Math.max(boxWidth, titleWidth) + CANVAS_PADDING * 2);
  const height = Math.ceil(boxHeight + CANVAS_PADDING * 2 + titleHeight);
  const diagramX = (width - boxWidth) / 2;
  const diagramY = CANVAS_PADDING + titleHeight;

  diagram.setAttribute('x', String(diagramX));
  diagram.setAttribute('y', String(diagramY));
  diagram.setAttribute('width', String(boxWidth));
  diagram.setAttribute('height', String(boxHeight));
  diagram.removeAttribute('style');

  const titleMarkup = cleanTitle
    ? (() => {
      const titleNode = parsed.createElementNS('http://www.w3.org/2000/svg', 'text');
      titleNode.setAttribute('x', String(CANVAS_PADDING));
      titleNode.setAttribute('y', String(CANVAS_PADDING + TITLE_FONT_SIZE));
      titleNode.setAttribute('fill', theme.text);
      titleNode.setAttribute('font-family', 'Arial, Helvetica, sans-serif');
      titleNode.setAttribute('font-size', String(TITLE_FONT_SIZE));
      titleNode.setAttribute('font-weight', '600');
      titleNode.textContent = cleanTitle;
      return new XMLSerializer().serializeToString(titleNode);
    })()
    : '';

  const inner = new XMLSerializer().serializeToString(diagram);
  const svg = (
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
    `width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<rect width="100%" height="100%" fill="${theme.background}"/>${titleMarkup}${inner}</svg>`
  );
  return { svg, width, height };
}
