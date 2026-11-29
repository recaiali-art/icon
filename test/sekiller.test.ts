import paper from 'paper/dist/paper-core';
import { offsetStroke } from 'paperjs-offset';
import { beforeAll, describe, expect, it } from 'vitest';
import { arrowHead, dashArray, isOpenShape, PRESETS, presetPath, resizeShape, roundedPolygon, shapePath, type LiveShape } from '../src/shapes';

beforeAll(() => {
  paper.setup(new paper.Size(1024, 1024));
});

const bounds = (d: string) => new paper.CompoundPath({ pathData: d, insert: false }).bounds;
const area = (d: string) => Math.abs((new paper.CompoundPath({ pathData: d, insert: false }) as paper.CompoundPath).area);

describe('canlı şekiller', () => {
  it('dikdörtgen merkeze göre ve ölçüsünde çizilir', () => {
    const b = bounds(shapePath({ kind: 'rect', w: 300, h: 200, radii: [0, 0, 0, 0] }));
    expect(b.x).toBeCloseTo(-150, 1);
    expect(b.width).toBeCloseTo(300, 1);
    expect(b.height).toBeCloseTo(200, 1);
  });

  it('köşe yuvarlatmak alanı küçültür; köşeler ayrı ayrı yuvarlanır', () => {
    const sharp = area(shapePath({ kind: 'rect', w: 200, h: 200, radii: [0, 0, 0, 0] }));
    const one = area(shapePath({ kind: 'rect', w: 200, h: 200, radii: [60, 0, 0, 0] }));
    const all = area(shapePath({ kind: 'rect', w: 200, h: 200, radii: [60, 60, 60, 60] }));
    expect(one).toBeLessThan(sharp);
    expect(all).toBeLessThan(one);
    // Tam yuvarlak köşe: kesilen alan (4 − π)·r² olmalı.
    expect(sharp - all).toBeCloseTo((4 - Math.PI) * 3600, -1);
  });

  it('köşe yarıçapı kenara sığacak kadar küçültülür (bozuk şekil çıkmaz)', () => {
    const d = shapePath({ kind: 'rect', w: 100, h: 40, radii: [500, 500, 500, 500] });
    const b = bounds(d);
    expect(b.width).toBeCloseTo(100, 0);
    expect(b.height).toBeCloseTo(40, 0);
    expect(d).not.toContain('NaN');
  });

  it('yıldız sivriliği iç yarıçapı değiştirir; yuvarlak uçlar NaN üretmez', () => {
    const thin = area(shapePath({ kind: 'star', r: 100, points: 5, inner: 0.2, round: 0 }));
    const fat = area(shapePath({ kind: 'star', r: 100, points: 5, inner: 0.8, round: 0 }));
    expect(fat).toBeGreaterThan(thin * 2);
    expect(shapePath({ kind: 'star', r: 100, points: 7, inner: 0.45, round: 12 })).not.toContain('NaN');
  });

  it('çokgen köşe yuvarlatma', () => {
    const a = area(shapePath({ kind: 'polygon', r: 100, sides: 6, round: 0 }));
    const b = area(shapePath({ kind: 'polygon', r: 100, sides: 6, round: 30 }));
    expect(b).toBeLessThan(a);
    expect(b).toBeGreaterThan(a * 0.8);
  });

  it('elips: tam, dilim, halka ve yay', () => {
    const base = { kind: 'ellipse' as const, w: 200, h: 200, angle: 270, ring: 0.5 };
    const full = area(shapePath({ ...base, mode: 'full' }));
    expect(full).toBeCloseTo(Math.PI * 100 * 100, -2);
    const slice = area(shapePath({ ...base, mode: 'slice' }));
    expect(slice / full).toBeCloseTo(0.75, 1);
    const ring = area(shapePath({ ...base, mode: 'ring', angle: 360 }));
    expect(ring / full).toBeCloseTo(0.75, 1);
    const arc: LiveShape = { ...base, mode: 'arc' };
    expect(isOpenShape(arc)).toBe(true);
    expect(shapePath(arc)).not.toMatch(/Z\s*$/);
  });

  it('ölçekleme sonrası ölçüler şekle işlenir; çokgen yalnız orantılı ölçekte', () => {
    expect(resizeShape({ kind: 'rect', w: 100, h: 50, radii: [10, 10, 10, 10] }, 2, -3)).toMatchObject({ w: 200, h: 150, radii: [10, 10, 10, 10] });
    expect(resizeShape({ kind: 'polygon', r: 50, sides: 6, round: 4 }, 2, 2)).toMatchObject({ r: 100, round: 8 });
    expect(resizeShape({ kind: 'star', r: 50, points: 5, inner: 0.4, round: 0 }, 2, 1)).toBeNull();
  });
});

describe('hazır şekiller', () => {
  it('8 hazır şekil istenen kutuya oturur', () => {
    expect(PRESETS).toHaveLength(8);
    for (const p of PRESETS) {
      const b = bounds(presetPath(p.id, 400, 200));
      expect(Math.max(b.width / 400, b.height / 200), p.name).toBeGreaterThan(0.85);
      expect(b.width, p.name).toBeLessThanOrEqual(400.5);
      expect(b.height, p.name).toBeLessThanOrEqual(200.5);
      expect(Math.abs(b.center.x), p.name).toBeLessThan(40);
    }
  });
});

describe('çizgi stili', () => {
  it('kesik ve noktalı aralıklar kalınlıkla büyür', () => {
    expect(dashArray('solid', 10)).toEqual([]);
    expect(dashArray('dash', 20)[0]).toBeCloseTo(32);
    expect(dashArray('dot', 10)[1]).toBeCloseTo(18);
  });

  it('ok başı çizginin ucunda, çizgi yönüne bakar', () => {
    const b = bounds(arrowHead([100, 0], [1, 0], 10));
    expect(b.right).toBeGreaterThan(100);
    expect(b.left).toBeLessThan(100);
    expect(b.height).toBeGreaterThan(20);
  });

  it('çizgiyi şekle çevirmek kapalı, kalınlık kadar geniş bir şekil verir', () => {
    const line = new paper.Path({ segments: [[0, 0], [200, 0]], insert: false });
    const out = offsetStroke(line, 10, { cap: 'butt', join: 'round', insert: false }) as paper.PathItem;
    expect(out.bounds.height).toBeCloseTo(20, 0);
    expect(out.bounds.width).toBeCloseTo(200, 0);
    expect(Math.abs(out.area)).toBeCloseTo(4000, -2);
  });
});

describe('yuvarlatılmış çokgen', () => {
  it('yarıçap 0 iken düz çokgen', () => {
    expect(roundedPolygon([[0, 0], [10, 0], [10, 10]], 0)).toBe('M0 0L10 0L10 10Z');
  });
});
