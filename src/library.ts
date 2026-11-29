/**
 * Kitaplığım: kullanıcının yüklediği ikonlar ve ikon setleri.
 * Bu cihazın IndexedDB'sinde saklanır (localStorage'dan çok daha büyük setler sığar).
 * SVG'ler düzenlenebilir şekil olarak eklenir; PNG/JPG gibi resimler referans resim olarak kullanılır.
 */
import JSZip from 'jszip';
import { fold } from './tr-search';

export interface IconSet {
  id: string;
  name: string;
  created: number;
}

export interface LibItem {
  id: string;
  setId: string;
  name: string;
  kind: 'svg' | 'image';
  /** SVG metni ya da resmin data URL'i. */
  data: string;
  /** SVG'de birden fazla renk var: eklerken renkleri korunur. */
  multi: boolean;
  added: number;
}

const DB = 'icon-library';
const MAX_IMAGE = 4 * 1024 * 1024;
const MAX_SVG = 2 * 1024 * 1024;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

let dbp: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  dbp ??= new Promise((res, rej) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const d = req.result;
      d.createObjectStore('sets', { keyPath: 'id' });
      d.createObjectStore('items', { keyPath: 'id' }).createIndex('setId', 'setId');
    };
    req.onsuccess = () => res(req.result);
    req.onerror = () => {
      dbp = null;
      rej(req.error ?? new Error('Kitaplık açılamadı.'));
    };
  });
  return dbp;
}

const done = <T>(req: IDBRequest<T>) => new Promise<T>((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
const finished = (tx: IDBTransaction) =>
  new Promise<void>((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error ?? new Error('Kaydedilemedi: depolama dolu olabilir.')); });

export async function listSets(): Promise<IconSet[]> {
  const sets = await done((await db()).transaction('sets').objectStore('sets').getAll() as IDBRequest<IconSet[]>);
  return sets.sort((a, b) => a.created - b.created);
}

export async function createSet(name: string): Promise<IconSet> {
  const set: IconSet = { id: newId(), name: name.trim().slice(0, 40) || 'Yeni set', created: Date.now() };
  const tx = (await db()).transaction('sets', 'readwrite');
  tx.objectStore('sets').put(set);
  await finished(tx);
  return set;
}

export async function renameSet(id: string, name: string) {
  if (!name.trim()) return;
  const tx = (await db()).transaction('sets', 'readwrite');
  const store = tx.objectStore('sets');
  const set = await done(store.get(id) as IDBRequest<IconSet | undefined>);
  if (set) store.put({ ...set, name: name.trim().slice(0, 40) });
  await finished(tx);
}

/** Seti ve içindeki tüm ikonları siler. */
export async function deleteSet(id: string) {
  const tx = (await db()).transaction(['sets', 'items'], 'readwrite');
  tx.objectStore('sets').delete(id);
  const items = tx.objectStore('items');
  const keys = await done(items.index('setId').getAllKeys(id));
  for (const k of keys) items.delete(k);
  await finished(tx);
}

/** Bir setin ya da (setId yoksa) tüm kitaplığın ikonları, ada göre sıralı. */
export async function listItems(setId?: string | null): Promise<LibItem[]> {
  const store = (await db()).transaction('items').objectStore('items');
  const items = await done((setId ? store.index('setId').getAll(setId) : store.getAll()) as IDBRequest<LibItem[]>);
  return items.sort((a, b) => a.name.localeCompare(b.name, 'tr', { numeric: true }));
}

export async function deleteItems(ids: string[]) {
  const tx = (await db()).transaction('items', 'readwrite');
  for (const id of ids) tx.objectStore('items').delete(id);
  await finished(tx);
}

export async function moveItems(ids: string[], setId: string) {
  const tx = (await db()).transaction('items', 'readwrite');
  const store = tx.objectStore('items');
  for (const id of ids) {
    const item = await done(store.get(id) as IDBRequest<LibItem | undefined>);
    if (item) store.put({ ...item, setId });
  }
  await finished(tx);
}

async function putItems(items: LibItem[]) {
  const tx = (await db()).transaction('items', 'readwrite');
  for (const it of items) tx.objectStore('items').put(it);
  await finished(tx);
}

// ---------------------------------------------------------------- SVG

/** Dosya adından okunur bir ikon adı: "arrow_left-02.svg" -> "arrow left 02". */
export function nameFromFile(file: string) {
  return file.replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim() || 'ikon';
}

/** SVG'deki renkler (none, currentColor ve url(...) hariç), küçük harfli. */
export function svgColors(svg: string): string[] {
  const found = new Set<string>();
  const re = /(?:fill|stroke|stop-color)\s*[:=]\s*["']?\s*(#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|[a-z]+)/gi;
  for (const m of svg.matchAll(re)) {
    const c = m[1].toLowerCase();
    if (c === 'none' || c === 'currentcolor' || c === 'transparent' || c === 'url' || c === 'inherit') continue;
    found.add(c.length === 4 && c.startsWith('#') ? `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}` : c);
  }
  return [...found];
}

/** Zararlı olabilecek kısımları (betik, olay işleyicileri, dış bağlantılar) atar; çizime dokunmaz. */
export function cleanSvg(text: string): string {
  // xmlns'siz SVG'ler (bazı dışa aktarımlar) tarayıcıda çizilmez: ekle.
  if (!/<svg\b[^>]*\sxmlns\s*=/i.test(text)) text = text.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  if (/\sxlink:/i.test(text) && !/xmlns:xlink\s*=/i.test(text)) text = text.replace(/<svg\b/i, '<svg xmlns:xlink="http://www.w3.org/1999/xlink"');
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  const root = doc.documentElement;
  if (root.localName !== 'svg' || doc.getElementsByTagName('parsererror').length) throw new Error('Geçerli bir SVG değil.');
  for (const el of [root, ...root.querySelectorAll('*')]) {
    const tag = el.localName.toLowerCase();
    if (['script', 'foreignobject', 'iframe', 'object', 'embed', 'animate', 'set'].includes(tag)) { el.remove(); continue; }
    for (const attr of [...el.attributes]) {
      const n = attr.localName.toLowerCase();
      const v = attr.value.trim();
      if (n.startsWith('on')) el.removeAttributeNode(attr);
      else if (n === 'href' && !v.startsWith('#') && !v.startsWith('data:image/')) el.removeAttributeNode(attr);
    }
  }
  if (!root.getAttribute('viewBox')) {
    const w = parseFloat(root.getAttribute('width') ?? '');
    const h = parseFloat(root.getAttribute('height') ?? '');
    if (w > 0 && h > 0) root.setAttribute('viewBox', `0 0 ${w} ${h}`);
  }
  return new XMLSerializer().serializeToString(root);
}

/**
 * Tek renkli bir ikonu istenen renge boyar: currentColor ve ikonun tek rengi değişir;
 * hiç renk yoksa (varsayılan siyah) kök öğeye dolgu eklenir.
 */
export function recolor(svg: string, color: string): string {
  let out = svg.replace(/currentColor/gi, color);
  const colors = svgColors(svg);
  if (colors.length === 1) {
    const c = colors[0];
    const short = /^#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3$/i.exec(c);
    const variants = [c, ...(short ? [`#${short[1]}${short[2]}${short[3]}`] : [])];
    for (const v of variants) out = out.replace(new RegExp(`(fill|stroke|stop-color)(\\s*[:=]\\s*["']?\\s*)${v.replace(/[()]/g, '\\$&')}(?![0-9a-f])`, 'gi'), `$1$2${color}`);
  } else if (colors.length === 0 && !/currentColor/i.test(svg)) {
    out = out.replace(/<svg\b/i, `<svg fill="${color}"`);
  }
  return out;
}

// ---------------------------------------------------------------- yükleme

export interface AddResult {
  added: number;
  skipped: string[];
  /** .iconset dosyalarından gelen setler. */
  newSets: IconSet[];
}

const readDataUrl = (blob: Blob) =>
  new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });

const IMAGE = /\.(png|jpe?g|webp|gif)$/i;

async function makeItem(setId: string, file: string, blob: Blob): Promise<LibItem | null> {
  if (/\.svg$/i.test(file)) {
    if (blob.size > MAX_SVG) return null;
    const svg = cleanSvg(await blob.text());
    return { id: newId(), setId, name: nameFromFile(file), kind: 'svg', data: svg, multi: svgColors(svg).length > 1, added: Date.now() };
  }
  if (IMAGE.test(file)) {
    if (blob.size > MAX_IMAGE) return null;
    const type = /\.png$/i.test(file) ? 'image/png' : /\.webp$/i.test(file) ? 'image/webp' : /\.gif$/i.test(file) ? 'image/gif' : 'image/jpeg';
    const data = await readDataUrl(blob.type ? blob : new Blob([blob], { type }));
    return { id: newId(), setId, name: nameFromFile(file), kind: 'image', data, multi: true, added: Date.now() };
  }
  return null;
}

/** Set dosyası (.iconset): bir seti başka bir cihaza taşımak için. */
export async function setFile(set: IconSet): Promise<Blob> {
  const items = await listItems(set.id);
  const body = { format: 'icon-set', v: 1, name: set.name, items: items.map(({ name, kind, data, multi }) => ({ name, kind, data, multi })) };
  return new Blob([JSON.stringify(body)], { type: 'application/json' });
}

async function importSetFile(text: string, fallback: string): Promise<{ set: IconSet; count: number }> {
  const d = JSON.parse(text) as { format?: string; name?: string; items?: { name?: string; kind?: string; data?: string; multi?: boolean }[] };
  if (d?.format !== 'icon-set' || !Array.isArray(d.items)) throw new Error('Bu bir İCON set dosyası değil.');
  const set = await createSet(typeof d.name === 'string' ? d.name : fallback);
  const items: LibItem[] = [];
  for (const it of d.items) {
    if (typeof it?.data !== 'string' || typeof it.name !== 'string') continue;
    if (it.kind === 'svg') {
      try {
        const svg = cleanSvg(it.data);
        items.push({ id: newId(), setId: set.id, name: it.name.slice(0, 80), kind: 'svg', data: svg, multi: svgColors(svg).length > 1, added: Date.now() });
      } catch { /* bozuk ikonu atla */ }
    } else if (it.kind === 'image' && /^data:image\/(png|jpeg|webp|gif);base64,/.test(it.data)) {
      items.push({ id: newId(), setId: set.id, name: it.name.slice(0, 80), kind: 'image', data: it.data, multi: true, added: Date.now() });
    }
  }
  await putItems(items);
  return { set, count: items.length };
}

/**
 * Dosyaları kitaplığa ekler: SVG, PNG/JPG/WebP/GIF, içinde bunlar olan ZIP'ler
 * ve .iconset dosyaları (kendi setlerini oluşturur).
 */
export async function addFiles(setId: string, files: File[], onProgress?: (done: number, total: number) => void): Promise<AddResult> {
  const result: AddResult = { added: 0, skipped: [], newSets: [] };
  const items: LibItem[] = [];
  let total = files.length;
  let done = 0;
  // Her 40 dosyada bir arayüze nefes aldır: büyük ZIP'lerde program donmasın.
  const tick = async () => {
    if (++done % 40 === 0) {
      onProgress?.(done, total);
      await new Promise((r) => setTimeout(r, 0));
    }
  };
  for (const file of files) {
    try {
      if (/\.iconset$/i.test(file.name)) {
        const { set, count } = await importSetFile(await file.text(), nameFromFile(file.name));
        result.newSets.push(set);
        result.added += count;
      } else if (/\.zip$/i.test(file.name)) {
        const zip = await JSZip.loadAsync(file);
        const entries = Object.values(zip.files).filter((f) => !f.dir && !/(^|\/)(__MACOSX|\.)/.test(f.name));
        total += entries.length - 1;
        for (const entry of entries) {
          await tick();
          try {
            const item = await makeItem(setId, entry.name, await entry.async('blob'));
            if (item) items.push(item);
            else result.skipped.push(entry.name);
          } catch {
            result.skipped.push(entry.name);
          }
        }
      } else {
        await tick();
        const item = await makeItem(setId, file.name, file);
        if (item) items.push(item);
        else result.skipped.push(file.name);
      }
    } catch {
      result.skipped.push(file.name);
    }
  }
  if (items.length) await putItems(items);
  result.added += items.length;
  return result;
}

/** Ada göre arama (Türkçe harfler sadeleştirilerek). */
export function filterItems(items: LibItem[], query: string): LibItem[] {
  const words = fold(query.trim().toLocaleLowerCase('tr')).split(/\s+/).filter(Boolean);
  if (!words.length) return items;
  return items.filter((it) => {
    const name = fold(it.name.toLocaleLowerCase('tr'));
    return words.every((w) => name.includes(w));
  });
}
