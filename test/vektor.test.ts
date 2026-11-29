import { describe, expect, it } from 'vitest';
import { binarize, borderColor, DEFAULTS, traceToSvg, type Img } from '../src/vectorize-core';

/** w×h beyaz zemin, ortasında (x0..x1, y0..y1) renkli kare. */
function square(w: number, h: number, x0: number, x1: number, y0: number, y1: number, c: [number, number, number]): Img {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const inside = x >= x0 && x < x1 && y >= y0 && y < y1;
      data.set(inside ? [...c, 255] : [255, 255, 255, 255], i);
    }
  return { width: w, height: h, data };
}

describe('vektöre çevir', () => {
  it('ikili resim: koyu pikseller açık, açıklar saydam olur', () => {
    const img = square(4, 4, 1, 3, 1, 3, [0, 0, 0]);
    const bin = binarize(img, 128, false);
    expect(bin.data[(1 * 4 + 1) * 4 + 3]).toBe(255);
    expect(bin.data[3]).toBe(0);
    expect(binarize(img, 128, true).data[3]).toBe(255);
  });

  it('kenar rengini zemin olarak bulur', () => {
    expect(borderColor(square(20, 20, 5, 15, 5, 15, [255, 0, 0]))).toMatchObject({ r: 255, g: 255, b: 255 });
  });

  it('tek renk modunda siyah kareyi tek şekle çevirir', () => {
    const r = traceToSvg(square(64, 64, 16, 48, 16, 48, [10, 10, 10]), { ...DEFAULTS, mode: 'mono', color: '#387497' });
    expect(r.shapes).toBe(1);
    expect(r.svg).toContain('fill="#387497"');
    expect(r.svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 64 64"/);
    expect(r.svg).toMatch(/<path fill="#387497" d="M [\d.]+ [\d.]+ /);
    expect(r.svg).not.toContain('NaN');
  });

  it('çok renk modunda zemini atar, kareyi kendi rengiyle tutar', () => {
    const r = traceToSvg(square(64, 64, 16, 48, 16, 48, [220, 30, 40]), { ...DEFAULTS, mode: 'color', colors: 2, removeBg: true });
    expect(r.shapes).toBeGreaterThanOrEqual(1);
    expect(r.svg).not.toMatch(/fill="#f[a-f0-9]f[a-f0-9]f[a-f0-9]"/); // beyaz zemin yok
    expect(r.svg).toMatch(/fill="#d[a-f0-9]1[a-f0-9]2[a-f0-9]"/); // kırmızı kare
  });

  it('zemin atılmazsa beyaz zemin de şekil olur', () => {
    const img = () => square(64, 64, 16, 48, 16, 48, [220, 30, 40]);
    const keep = traceToSvg(img(), { ...DEFAULTS, mode: 'color', colors: 2, removeBg: false });
    const drop = traceToSvg(img(), { ...DEFAULTS, mode: 'color', colors: 2, removeBg: true });
    console.log('renkler:', keep.svg.match(/fill="#[0-9a-f]+"/g), '| zemin atılınca:', drop.svg.match(/fill="#[0-9a-f]+"/g));
    expect(keep.shapes).toBeGreaterThan(drop.shapes);
    expect(keep.svg).toContain('fill="#ffffff"');
    expect(keep.svg).not.toContain('NaN');
  });

  it('boş resimde şekil çıkarmaz', () => {
    const r = traceToSvg(square(32, 32, 0, 0, 0, 0, [0, 0, 0]), { ...DEFAULTS, mode: 'mono' });
    expect(r.shapes).toBe(0);
  });
});
