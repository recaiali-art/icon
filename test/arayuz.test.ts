// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const html = readFileSync(resolve(__dirname, '../index.html'), 'utf8');
// Yalnızca gövde: başlıktaki yazı tipi ve betik bağlantıları testte yüklenmesin.
const doc = new DOMParser().parseFromString(html.slice(html.indexOf('<body')).replace(/<script[\s\S]*?<\/script>/g, ''), 'text/html');

describe('Üst çubuk', () => {
  it('Ekle menüsü tek yerde toplanır ve her seçenek gerçek bir düğmeye bağlıdır', () => {
    const items = [...doc.querySelectorAll('#add-menu [data-proxy]')].map((b) => b.getAttribute('data-proxy'));
    expect(items).toEqual(['icons-btn', 'import', 'vec-file', 'ref-btn']);
  });
  it('menülerdeki ve paneldeki her kısayol var olan bir öğeye gider', () => {
    for (const el of doc.querySelectorAll('[data-proxy]')) {
      const id = el.getAttribute('data-proxy')!;
      expect(doc.getElementById(id), id).not.toBeNull();
    }
  });
  it('asıl ekleme düğmeleri çubukta ayrıca görünmez', () => {
    for (const id of ['icons-btn', 'import', 'vec-file', 'ref-btn']) expect(doc.getElementById(id)!.closest('[hidden]'), id).not.toBeNull();
  });
});

describe('Bağlama duyarlı panel', () => {
  const blocks = [...doc.querySelectorAll('#design-pane > section.block')];
  it('her bölüm ne zaman görüneceğini bilir', () => {
    for (const b of blocks) expect(['none', 'sel', 'multi', 'style', 'shapetool'], b.textContent!.slice(0, 40)).toContain(b.getAttribute('data-show'));
  });
  it('seçim varken gösterilen her bölüm bir sekmeye aittir', () => {
    const tabs = [...doc.querySelectorAll('#sec-tabs [data-sec]')].map((b) => b.getAttribute('data-sec'));
    expect(tabs).toEqual(['renk', 'boyut', 'efekt', 'duzen']);
    for (const b of blocks.filter((x) => x.getAttribute('data-show') !== 'none')) expect(tabs).toContain(b.getAttribute('data-sec'));
  });
  it('Birleştir yalnızca iki veya daha fazla şekilde görünür', () => {
    const merge = blocks.find((b) => b.querySelector('[data-cmd="unite"]'))!;
    expect(merge.getAttribute('data-show')).toBe('multi');
  });
});

describe('Şeklin üstündeki araç çubuğu', () => {
  it('Çoğalt, Öne, Arkaya ve Sil komutlarını içerir', () => {
    const cmds = [...doc.querySelectorAll('#sel-bar [data-cmd]')].map((b) => b.getAttribute('data-cmd'));
    expect(cmds).toEqual(expect.arrayContaining(['duplicate', 'forward', 'backward', 'delete']));
  });
});

describe('Taslağa uyum', () => {
  it('dik tablette ☰ menüsünde Yeni ikon, Yapay zekâ, İndir ve Yapış bulunur', () => {
    const compact = [...doc.querySelectorAll('#more-menu .m-compact')].map((b) => b.getAttribute('data-proxy'));
    expect(compact).toEqual(expect.arrayContaining(['new', 'ai-btn', 'dl-svg', 'dl-png', 'snap']));
  });
  it('arka plan özel renk düzenleyicisi başta kapalı, kılavuzlar büyük düğme', () => {
    expect(doc.getElementById('bg-fill')!.hasAttribute('hidden')).toBe(true);
    expect(doc.querySelectorAll('.chip-toggle input[id^="g-"]')).toHaveLength(3);
  });
  it('önizleme düğmesinde yazı var', () => {
    expect(doc.querySelector('#mini-preview span')!.textContent).toBe('Cihazlarda gör');
  });
});

describe('Kirpi sembolü', () => {
  it('tüm logo dosyaları PNG ve doğru boyutta', () => {
    const size = (p: string) => {
      const b = readFileSync(resolve(__dirname, '..', p));
      expect(b.subarray(1, 4).toString(), p).toBe('PNG');
      return [b.readUInt32BE(16), b.readUInt32BE(20)];
    };
    expect(size('public/icons/icon-192.png')).toEqual([192, 192]);
    expect(size('public/icons/icon-512.png')).toEqual([512, 512]);
    expect(size('public/icons/maskable-512.png')).toEqual([512, 512]);
    expect(size('public/icons/apple-touch-icon.png')).toEqual([180, 180]);
    expect(size('build/icon.png')).toEqual([1024, 1024]);
    expect(size('electron/icon.png')).toEqual([512, 512]);
  });
  it('favicon.svg betik içermez', () => {
    const svg = readFileSync(resolve(__dirname, '../public/favicon.svg'), 'utf8');
    expect(svg).not.toMatch(/<script|on\w+=/i);
  });
});
