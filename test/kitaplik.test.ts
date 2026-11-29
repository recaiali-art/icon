// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { cleanSvg, filterItems, nameFromFile, recolor, svgColors, type LibItem } from '../src/library';

describe('kitaplığım: SVG', () => {
  it('renkleri bulur, none ve currentColor saymaz', () => {
    expect(svgColors('<svg><path fill="#000"/><path stroke="currentColor" fill="none"/></svg>')).toEqual(['#000000']);
    expect(svgColors('<svg><path style="fill:#ff0000"/><path fill="#00ff00"/></svg>')).toHaveLength(2);
    expect(svgColors('<svg><path fill="url(#g)"/></svg>')).toEqual([]);
  });

  it('tek renkli ikonu boyar, renksiz ikona dolgu ekler', () => {
    expect(recolor('<svg><path fill="#000"/></svg>', '#88d2c5')).toBe('<svg><path fill="#88d2c5"/></svg>');
    expect(recolor('<svg><path stroke="currentColor" fill="none"/></svg>', '#387497')).toContain('stroke="#387497"');
    expect(recolor('<svg viewBox="0 0 24 24"><path d="M0 0h24v24z"/></svg>', '#ffffff')).toContain('<svg fill="#ffffff"');
    // Çok renkli ikon değişmez (renkleri korunur).
    const multi = '<svg><path fill="#ff0000"/><path fill="#00ff00"/></svg>';
    expect(recolor(multi, '#000000')).toBe(multi);
  });

  it('betikleri ve olay işleyicilerini atar, xmlns ve viewBox ekler', () => {
    const out = cleanSvg('<svg width="24" height="24" onload="alert(1)"><script>alert(2)</script><a href="https://kotu.example"><path d="M0 0" onclick="x()"/></a></svg>');
    expect(out).not.toMatch(/script|onload|onclick|kotu\.example/);
    expect(out).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(out).toContain('viewBox="0 0 24 24"');
    expect(() => cleanSvg('<html></html>')).toThrow();
  });

  it('dosya adından okunur ad çıkarır', () => {
    expect(nameFromFile('ikonlar/arrow_left-02.svg')).toBe('arrow left 02');
    expect(nameFromFile('Çiçek.png')).toBe('Çiçek');
  });

  it('Türkçe harflerden bağımsız arar', () => {
    const item = (name: string): LibItem => ({ id: name, setId: 's', name, kind: 'svg', data: '', multi: false, added: 0 });
    const items = [item('Çiçek'), item('Kalp'), item('Şemsiye açık')];
    expect(filterItems(items, 'cicek').map((i) => i.name)).toEqual(['Çiçek']);
    expect(filterItems(items, 'şemsiye ACIK').map((i) => i.name)).toEqual(['Şemsiye açık']);
    expect(filterItems(items, '')).toHaveLength(3);
  });
});
