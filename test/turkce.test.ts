// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { searchIcons, type IconMeta } from '../src/iconlib';
import { slug } from '../src/export';
import { fold, trToEn } from '../src/tr-search';
import { trLabel } from '../src/tr-names';
import { isLight } from '../src/render';
import {
  BLANK, createProject, deleteProject, duplicateProject, freeName, listProjects, parseProjectFile, projectFile, readProject, renameProject, saveProject,
} from '../src/projects';
import { activePalette, addColor, createPalette, deletePalette, listPalettes, removeColor } from '../src/palettes';

const icon = (name: string, tags: string[] = []): IconMeta => {
  const label = trLabel(name);
  return { name, label, key: fold(label.toLocaleLowerCase('tr')), tags, categories: [] };
};
const all = [
  icon('heart', ['love']), icon('heartbeat', ['pulse']), icon('money', ['cash']), icon('wallet', ['money']),
  icon('parachute', ['skydiving']), icon('cat', ['pet']), icon('certificate', ['award']), icon('cloud-rain', ['weather']),
];
const names = (q: string) => searchIcons(all, q, null).map((i) => i.name);

describe('Türkçe arama', () => {
  it('Türkçe kelimeyi İngilizce karşılığıyla bulur', () => {
    expect(names('kalp').slice(0, 2)).toEqual(['heart', 'heartbeat']);
    expect(names('kedi')).toEqual(['cat']);
  });
  it('Türkçe karakter olmadan da bulur', () => {
    expect(trToEn('cicek')).toContain('flower');
    expect(trToEn('ÇİÇEK')).toContain('flower');
  });
  it('sadece harf benzerliği olanları sona koyar', () => {
    const r = names('para');
    expect(r.indexOf('money')).toBeLessThan(r.indexOf('parachute'));
    expect(r.indexOf('wallet')).toBeLessThan(r.indexOf('parachute'));
  });
  it('ikonun Türkçe adıyla da bulur', () => {
    expect(names('yağmurlu')).toEqual(['cloud-rain']);
  });
  it('nesne özelliği adlarında çökmez', () => {
    expect(() => names('constructor')).not.toThrow();
    expect(trToEn('toString')).toEqual([]);
  });
});

describe('Türkçe ikon adları', () => {
  it('kelime kelime ve özel adlarla çevirir', () => {
    expect(trLabel('cloud-rain')).toBe('Yağmurlu Bulut');
    expect(trLabel('shopping-cart-simple')).toBe('Alışveriş Sepeti Sade');
    expect(trLabel('google-play-logo')).toBe('Google Play logosu');
    expect(trLabel('file-pdf')).toBe('Dosya PDF');
    expect(trLabel('greater-than-or-equal')).toBe('Büyük veya Eşit');
  });
});

describe('dosya adı', () => {
  it('Türkçe harfleri okunur tutar', () => {
    expect(slug('Çiçek Bahçesi')).toBe('cicek-bahcesi');
    expect(slug('İstanbul Gezi')).toBe('istanbul-gezi');
    expect(slug('IŞIK')).toBe('isik');
  });
});

describe('isLight', () => {
  it('açık ve koyu renkleri ayırır', () => {
    expect(isLight('#ffffff')).toBe(true);
    expect(isLight('#88d2c5')).toBe(true);
    expect(isLight('#0d0d0d')).toBe(false);
    expect(isLight('#387497')).toBe(false);
  });
});

describe('projelerim', () => {
  beforeEach(() => localStorage.clear());

  it('oluşturur, kaydeder, yeniden adlandırır, çoğaltır ve siler', () => {
    const a = createProject('Minik Sofra', BLANK);
    expect(listProjects().map((p) => p.name)).toEqual(['Minik Sofra']);
    saveProject(a.id, '{"v":1}', 'data:thumb');
    expect(readProject(a.id)).toBe('{"v":1}');
    expect(listProjects()[0].thumb).toBe('data:thumb');
    renameProject(a.id, 'Kese');
    expect(listProjects()[0].name).toBe('Kese');
    const b = duplicateProject(a.id)!;
    expect(b.name).toBe('Kese kopyası');
    deleteProject(a.id);
    expect(listProjects().map((p) => p.id)).toEqual([b.id]);
    expect(readProject(a.id)).toBeNull();
  });

  it('boş ad önerir', () => {
    expect(freeName()).toBe('İkonum');
    createProject('İkonum', BLANK);
    createProject('İkonum 2', BLANK);
    expect(freeName()).toBe('İkonum 3');
  });

  it('.icon dosyasını yazar ve geri okur', async () => {
    const file = projectFile('Minik Sofra', BLANK);
    const back = parseProjectFile(await file.text(), 'yedek');
    expect(back.name).toBe('Minik Sofra');
    expect(JSON.parse(back.snap)).toEqual(JSON.parse(BLANK));
    expect(() => parseProjectFile('merhaba', 'x')).toThrow('İCON proje dosyası değil');
    expect(() => parseProjectFile('{"format":"icon-project","doc":{"v":2}}', 'x')).toThrow();
  });
});

describe('paletler', () => {
  beforeEach(() => localStorage.clear());

  it('varsayılan paletlerle başlar ve renk ekleyip çıkarır', () => {
    expect(listPalettes().map((p) => p.name)).toContain('Minik Sofra');
    const id = activePalette().id;
    expect(addColor(id, '#123456')).toBe(true);
    expect(addColor(id, '#123456')).toBe(false);
    expect(addColor(id, 'kırmızı')).toBe(false);
    removeColor(id, '#123456');
    expect(activePalette().colors).not.toContain('#123456');
  });

  it('yeni palet oluşturup siler, son paleti silmez', () => {
    const p = createPalette('Kese');
    expect(activePalette().id).toBe(p.id);
    for (const x of listPalettes()) deletePalette(x.id);
    expect(listPalettes()).toHaveLength(1);
  });
});
