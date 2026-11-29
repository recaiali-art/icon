import { existsSync, readFileSync } from 'node:fs';
import { parse, type Font } from 'opentype.js';
import { describe, expect, it } from 'vitest';
import { allFonts, DEFAULT_TEXT, FONT_CATEGORIES, FONTS, textPathData } from '../src/text';

const TURKCE = [...'şŞğĞıİçÇöÖüÜ'];

function load(id: string, sub: string, w: number): Font {
  const buf = readFileSync(`node_modules/@fontsource/${id}/files/${id}-${sub}-${w}-normal.woff`);
  return parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
}

describe('yerleşik yazı tipi paketi', () => {
  const visible = FONTS.filter((f) => !f.hidden);

  it('31 yazı tipi, hepsi bir türde', () => {
    expect(visible).toHaveLength(31);
    const cats = new Set(FONT_CATEGORIES.map((c) => c.id));
    for (const f of visible) expect(cats.has(f.category)).toBe(true);
  });

  it('Fredoka seçicide yok ama eski projeler için tanımlı', () => {
    expect(allFonts().some((f) => f.id === 'fredoka')).toBe(false);
    expect(FONTS.some((f) => f.id === 'fredoka')).toBe(true);
  });

  it('her ağırlığın iki dosyası var ve Türkçe harflerin hepsi çiziliyor', () => {
    for (const f of visible) {
      for (const w of f.weights) {
        for (const sub of ['latin', 'latin-ext']) {
          expect(existsSync(`node_modules/@fontsource/${f.id}/files/${f.id}-${sub}-${w}-normal.woff`), `${f.id} ${sub} ${w}`).toBe(true);
        }
        const fonts = [load(f.id, 'latin', w), load(f.id, 'latin-ext', w)];
        const eksik = TURKCE.filter((ch) => fonts.every((ft) => ft.charToGlyph(ch).index === 0));
        expect(eksik, `${f.name} ${w}`).toEqual([]);
      }
    }
  });

  it('ş, ğ ve İ yedek dosyadan çizilir (boş kalmaz)', () => {
    const latin = load('inter', 'latin', 800);
    const ext = load('inter', 'latin-ext', 800);
    const spec = { ...DEFAULT_TEXT, content: 'ŞğİŞğİ' };
    // Yalnız İngilizce dosyayla bu harfler boş kutu (.notdef) olur; iki dosyayla Türkçe dosyadaki gerçek harfler çizilir.
    expect(textPathData([latin, ext], spec)).toBe(textPathData(ext, spec));
    expect(textPathData([latin, ext], spec)).not.toBe(textPathData(latin, spec));
  });

  it('hiçbir yazı tipinde yol verisine NaN sızmaz', () => {
    for (const f of visible) {
      for (const w of f.weights) {
        const fonts = [load(f.id, 'latin', w), load(f.id, 'latin-ext', w)];
        for (const content of ['Ab', 'Şığ İz', 'Şekil İğne Çığ']) {
          expect(textPathData(fonts, { ...DEFAULT_TEXT, content }), `${f.name} ${w} ${content}`).not.toContain('NaN');
        }
      }
    }
  });
});
