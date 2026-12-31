import { describe, expect, it } from 'vitest';
import { getRasterCanvasSize } from '../utils/export';

describe('raster export sizing', () => {
  it('rasterizes normal diagrams at 2x', () => {
    expect(getRasterCanvasSize(896, 496)).toEqual({ width: 1792, height: 992 });
  });

  it('clamps extra-wide diagrams to safe canvas limits without changing their orientation', () => {
    const size = getRasterCanvasSize(20_000, 500);
    expect(size.width).toBeLessThanOrEqual(16_384);
    expect(size.height).toBeLessThanOrEqual(16_384);
    expect(size.width / size.height).toBeCloseTo(40, 0);
  });

  it('clamps total raster area for large diagrams', () => {
    const size = getRasterCanvasSize(5_000, 5_000);
    expect(size).toEqual({ width: 4_000, height: 4_000 });
    expect(size.width * size.height).toBeLessThanOrEqual(16_000_000);
  });

  it('rejects invalid SVG dimensions', () => {
    expect(() => getRasterCanvasSize(0, 20)).toThrow('positive finite numbers');
  });
});
