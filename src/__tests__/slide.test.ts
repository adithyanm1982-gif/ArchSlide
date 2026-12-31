// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { THEMES } from '../data/themes';
import { composeSlide } from '../utils/slide';

const svg = (width: number, height: number) => `<svg viewBox="0 0 ${width} ${height}"><g/></svg>`;
const root = (markup: string) => new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;

describe('composeSlide', () => {
  it('uses the diagram viewBox with balanced padding instead of a fixed 16:9 canvas', () => {
    const slide = composeSlide(svg(800, 400), THEMES.electric);
    const parsed = root(slide.svg);
    const diagram = parsed.querySelector('svg');

    expect([slide.width, slide.height]).toEqual([896, 496]);
    expect([parsed.getAttribute('width'), parsed.getAttribute('height'), parsed.getAttribute('viewBox')])
      .toEqual(['896', '496', '0 0 896 496']);
    expect(parsed.querySelector('rect')?.getAttribute('fill')).toBe(THEMES.electric.background);
    expect([diagram?.getAttribute('x'), diagram?.getAttribute('y')]).toEqual(['48', '48']);
    expect([diagram?.getAttribute('width'), diagram?.getAttribute('height')]).toEqual(['800', '400']);
    expect(parsed.querySelector('text')).toBeNull();
  });

  it('keeps very wide diagrams at their natural proportions with export padding', () => {
    const slide = composeSlide(svg(3000, 500), THEMES.minimal);
    expect([slide.width, slide.height]).toEqual([3096, 596]);
    expect(slide.width / slide.height).toBeCloseTo(3096 / 596);
  });

  it('renders an optional title as escaped SVG text above the diagram', () => {
    const slide = composeSlide(svg(800, 400), THEMES.slate, 'RAG <Search> & AES-256');
    const parsed = root(slide.svg);
    const title = parsed.querySelector('text');
    const diagram = parsed.querySelector('svg');

    expect([slide.width, slide.height]).toEqual([896, 568]);
    expect(title?.textContent).toBe('RAG <Search> & AES-256');
    expect(title?.getAttribute('y')).toBe('76');
    expect(title?.getAttribute('fill')).toBe(THEMES.slate.text);
    expect(parsed.querySelector('script')).toBeNull();
    expect(diagram?.getAttribute('y')).toBe('120');
  });

  it('rejects missing or empty diagrams', () => {
    expect(() => composeSlide('<p/>', THEMES.minimal)).toThrow('no SVG');
    expect(() => composeSlide(svg(0, 0), THEMES.minimal)).toThrow('empty');
  });
});
