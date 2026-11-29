// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { colorsInSvg, hexToHsv, hsvToHex, normHex, PRESET_COLORS, pushRecent } from '../src/colorpicker';

describe('Renk seçici', () => {
  it('renk kodunu düzgünleştirir', () => {
    expect(normHex('F2B33D')).toBe('#f2b33d');
    expect(normHex('#abc')).toBe('#aabbcc');
    expect(normHex('kırmızı')).toBeNull();
  });
  it('HSV ile renk kodu arasında kayıpsız gidip gelir', () => {
    for (const c of ['#000000', '#ffffff', '#ff0000', '#5a8f29', '#134e5e', '#f7d35a', ...PRESET_COLORS]) expect(hsvToHex(hexToHsv(c))).toBe(c);
  });
  it('tonu doğru hesaplar', () => {
    expect(Math.round(hexToHsv('#00ff00').h)).toBe(120);
    expect(hexToHsv('#ffffff').s).toBe(0);
  });
  it('ikondaki renkleri en çok kullanılandan başlayarak bulur', () => {
    const svg = '<path fill="#FF0000"/><path fill="#00ff00"/><stop stop-color="#ff0000"/><g fill="url(#bg-color-1)"/>';
    expect(colorsInSvg(svg)).toEqual(['#ff0000', '#00ff00']);
  });
  it('son kullanılanlar tekrarsız ve en yeni başta', () => {
    expect(pushRecent(['#111111', '#222222'], '#222222')).toEqual(['#222222', '#111111']);
    expect(pushRecent(Array.from({ length: 12 }, (_, i) => `#0000${String(i).padStart(2, '0')}`), '#ffffff')).toHaveLength(12);
  });
  it('hazır renkler geçerli ve tekrarsız', () => {
    expect(new Set(PRESET_COLORS).size).toBe(PRESET_COLORS.length);
    for (const c of PRESET_COLORS) expect(normHex(c)).toBe(c);
  });
});
