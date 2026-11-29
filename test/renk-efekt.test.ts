// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { effectsFilter, isGradient } from '../src/editor';
import { activePalette, addColor, allPalettes, copyPalette, generatePalette, isPreset, PRESETS, setActivePalette, BG_GRADIENTS } from '../src/palettes';

const HEX = /^#[0-9a-f]{6}$/;

describe('palet üretici', () => {
  it('istenen sayıda geçerli ve farklı renk üretir, ilk renk ana renktir', () => {
    for (const h of ['mono', 'analog', 'complement', 'split', 'triad', 'tetrad'] as const) {
      for (const n of [2, 5, 12]) {
        const p = generatePalette('#387497', h, n);
        expect(p).toHaveLength(n);
        expect(new Set(p).size).toBe(n);
        p.forEach((c) => expect(c).toMatch(HEX));
        if (h !== 'mono') expect(p[0]).toBe('#387497');
      }
    }
  });
  it('tek ton paleti açıktan koyuya sıralar', () => {
    const p = generatePalette('#ff0000', 'mono', 5);
    const lum = (c: string) => parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) + parseInt(c.slice(5, 7), 16);
    for (let i = 1; i < p.length; i++) expect(lum(p[i - 1])).toBeGreaterThanOrEqual(lum(p[i]));
  });
  it('sayıyı 2–12 arasında tutar', () => {
    expect(generatePalette('#123456', 'triad', 1)).toHaveLength(2);
    expect(generatePalette('#123456', 'triad', 40)).toHaveLength(12);
  });
});

describe('hazır paletler', () => {
  beforeEach(() => localStorage.clear());
  it('hazır paletler listede, salt okunur ve kopyalanabilir', () => {
    expect(PRESETS.length).toBeGreaterThanOrEqual(10);
    expect(allPalettes().some((p) => p.id === 'preset:pastel')).toBe(true);
    setActivePalette('preset:pastel');
    expect(activePalette().name).toBe('Pastel');
    expect(isPreset(activePalette().id)).toBe(true);
    expect(addColor('preset:pastel', '#123456')).toBe(false);
    const copy = copyPalette('preset:pastel')!;
    expect(copy.name).toBe('Pastel (kopya)');
    expect(activePalette().id).toBe(copy.id);
    expect(addColor(copy.id, '#123456')).toBe(true);
  });
  it('hazır geçişler geçerli renk çiftleri', () => {
    expect(BG_GRADIENTS.length).toBeGreaterThanOrEqual(12);
    for (const g of BG_GRADIENTS) g.colors.forEach((c) => expect(c).toMatch(HEX));
  });
});

describe('efekt filtresi', () => {
  it('gölge, parlama ve iç gölgeyi doğru sırada birleştirir', () => {
    const f = effectsFilter('fx1', {
      shadow: { color: '#000000', opacity: 0.35, blur: 40, distance: 24, angle: 90 },
      glow: { color: '#ffffff', opacity: 0.7, blur: 60 },
      inner: { color: '#000000', opacity: 0.3, blur: 20, distance: 10, angle: 90 },
    });
    expect(f).toMatch(/^<filter id="fx1"/);
    expect(f).toContain('dx="0" dy="24"');
    expect(f).toContain('stdDeviation="20"');
    const order = [...f.matchAll(/<feMergeNode in="([^"]+)"\/>/g)].map((m) => m[1]);
    expect(order).toEqual(['shadow', 'glow', 'SourceGraphic', 'inner']);
  });
  it('yalnız gölgede iç gölge ve parlama yok', () => {
    const f = effectsFilter('a', { shadow: { color: '#112233', opacity: 0.5, blur: 10, distance: 0, angle: 0 } });
    expect(f).not.toContain('result="inner"');
    expect(f).not.toContain('result="glow"');
    expect(f).toContain('flood-color="#112233"');
  });
});

describe('geçiş türleri', () => {
  it('doğrusal ve dairesel geçiştir, düz değildir', () => {
    expect(isGradient('linear')).toBe(true);
    expect(isGradient('radial')).toBe(true);
    expect(isGradient('solid')).toBe(false);
    expect(isGradient(undefined)).toBe(false);
  });
});
