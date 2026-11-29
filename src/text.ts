/**
 * Text is stored as vector outlines (a CompoundPath) plus the spec that made it,
 * so it exports exactly, works with Union/Subtract, and stays editable.
 */
import type * as opentype from 'opentype.js';
import type { Font } from 'opentype.js';

export type TextAlign = 'left' | 'center' | 'right';

export interface TextSpec {
  content: string;
  font: string;
  weight: number;
  size: number;
  align: TextAlign;
  /** Letter spacing in thousandths of an em. */
  spacing: number;
  /** Line height as a multiple of the font size. */
  lineHeight: number;
}

export type FontCategory = 'sade' | 'baslik' | 'yuvarlak' | 'el' | 'tirnakli' | 'teknik' | 'yuklenen';

export interface FontInfo {
  id: string;
  name: string;
  weights: number[];
  category: FontCategory;
  /** Listede gösterilmez; yalnızca eski projeleri açmak için yüklenebilir. */
  hidden?: boolean;
}

export const FONT_CATEGORIES: { id: FontCategory; name: string }[] = [
  { id: 'sade', name: 'Sade' },
  { id: 'baslik', name: 'Başlık' },
  { id: 'yuvarlak', name: 'Yuvarlak' },
  { id: 'el', name: 'El yazısı' },
  { id: 'tirnakli', name: 'Tırnaklı' },
  { id: 'teknik', name: 'Teknik ve retro' },
  { id: 'yuklenen', name: 'Yüklediklerim' },
];

/** Yerleşik yazı tipleri. Hepsi Google Fonts'tan, OFL lisanslı ve Türkçe harflerin tümünü içerir. */
export const FONTS: FontInfo[] = [
  { id: 'inter', name: 'Inter', category: 'sade', weights: [400, 600, 800] },
  { id: 'poppins', name: 'Poppins', category: 'sade', weights: [400, 600, 800] },
  { id: 'montserrat', name: 'Montserrat', category: 'sade', weights: [400, 700, 900] },
  { id: 'space-grotesk', name: 'Space Grotesk', category: 'sade', weights: [400, 700] },
  { id: 'outfit', name: 'Outfit', category: 'sade', weights: [400, 700, 900] },
  { id: 'rubik', name: 'Rubik', category: 'sade', weights: [400, 700, 900] },
  { id: 'archivo-black', name: 'Archivo Black', category: 'baslik', weights: [400] },
  { id: 'anton', name: 'Anton', category: 'baslik', weights: [400] },
  { id: 'bebas-neue', name: 'Bebas Neue', category: 'baslik', weights: [400] },
  { id: 'righteous', name: 'Righteous', category: 'baslik', weights: [400] },
  { id: 'bungee', name: 'Bungee', category: 'baslik', weights: [400] },
  { id: 'russo-one', name: 'Russo One', category: 'baslik', weights: [400] },
  { id: 'black-ops-one', name: 'Black Ops One', category: 'baslik', weights: [400] },
  { id: 'bangers', name: 'Bangers', category: 'baslik', weights: [400] },
  { id: 'baloo-2', name: 'Baloo 2', category: 'yuvarlak', weights: [400, 600, 800] },
  { id: 'nunito', name: 'Nunito', category: 'yuvarlak', weights: [400, 700, 900] },
  { id: 'comfortaa', name: 'Comfortaa', category: 'yuvarlak', weights: [400, 700] },
  { id: 'pacifico', name: 'Pacifico', category: 'el', weights: [400] },
  { id: 'lobster', name: 'Lobster', category: 'el', weights: [400] },
  { id: 'dancing-script', name: 'Dancing Script', category: 'el', weights: [400, 700] },
  { id: 'kaushan-script', name: 'Kaushan Script', category: 'el', weights: [400] },
  { id: 'caveat', name: 'Caveat', category: 'el', weights: [400, 700] },
  { id: 'playfair-display', name: 'Playfair Display', category: 'tirnakli', weights: [400, 700, 900] },
  { id: 'dm-serif-display', name: 'DM Serif Display', category: 'tirnakli', weights: [400] },
  { id: 'abril-fatface', name: 'Abril Fatface', category: 'tirnakli', weights: [400] },
  { id: 'lora', name: 'Lora', category: 'tirnakli', weights: [400, 700] },
  { id: 'jetbrains-mono', name: 'JetBrains Mono', category: 'teknik', weights: [400, 800] },
  { id: 'space-mono', name: 'Space Mono', category: 'teknik', weights: [400, 700] },
  { id: 'press-start-2p', name: 'Press Start 2P', category: 'teknik', weights: [400] },
  { id: 'audiowide', name: 'Audiowide', category: 'teknik', weights: [400] },
  { id: 'monoton', name: 'Monoton', category: 'teknik', weights: [400] },
  { id: 'fredoka', name: 'Fredoka', category: 'yuvarlak', weights: [400, 600], hidden: true },
];

export const WEIGHT_NAMES: Record<number, string> = {
  100: 'İnce', 200: 'Çok Hafif', 300: 'Hafif', 400: 'Normal', 500: 'Orta',
  600: 'Yarı Kalın', 700: 'Kalın', 800: 'Çok Kalın', 900: 'Ağır',
};

export const DEFAULT_TEXT: TextSpec = {
  content: '',
  font: 'inter',
  weight: 800,
  size: 320,
  align: 'center',
  spacing: 0,
  lineHeight: 1.1,
};

// Only the weights listed above ship with the site; each loads on first use.
// Her ağırlık iki dosyadır: "latin" (İngilizce harfler) ve "latin-ext" (ş, ğ, İ gibi Türkçe harfler).
const FILES = import.meta.glob(
  [
    '/node_modules/@fontsource/{inter,poppins,baloo-2}/files/*-{latin,latin-ext}-{400,600,800}-normal.woff',
    '/node_modules/@fontsource/{montserrat,outfit,rubik,nunito,playfair-display}/files/*-{latin,latin-ext}-{400,700,900}-normal.woff',
    '/node_modules/@fontsource/{space-grotesk,comfortaa,dancing-script,caveat,lora,space-mono}/files/*-{latin,latin-ext}-{400,700}-normal.woff',
    '/node_modules/@fontsource/{archivo-black,anton,bebas-neue,righteous,bungee,russo-one,black-ops-one,bangers,pacifico,lobster,kaushan-script,dm-serif-display,abril-fatface,press-start-2p,audiowide,monoton}/files/*-{latin,latin-ext}-400-normal.woff',
    '/node_modules/@fontsource/jetbrains-mono/files/*-{latin,latin-ext}-{400,800}-normal.woff',
    // Eski projeler için: Fredoka Türkçe harf içermediğinden listede yok ama açılabilir.
    '/node_modules/@fontsource/fredoka/files/*-latin-{400,600}-normal.woff',
  ],
  { query: '?url', import: 'default' },
) as Record<string, () => Promise<string>>;

/** Fontsource'un alt küme sınırları: tarayıcı her harfi doğru dosyadan çizsin. */
const RANGES = {
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
} as const;

export interface LoadedFont {
  /** Ana dosya (ölçüler bundan alınır). */
  font: Font;
  /** Ana dosya ve yedekleri: bir harf ilkinde yoksa sıradakinde aranır. */
  fonts: Font[];
  /** CSS family registered for the on-canvas editor. */
  family: string;
}

const cache = new Map<string, Promise<LoadedFont>>();
const custom = new Map<string, FontInfo>();
let customCount = 0;

export function fontInfo(id: string): FontInfo | undefined {
  return FONTS.find((f) => f.id === id) ?? custom.get(id);
}

/** Seçicide gösterilen yazı tipleri (eski projeler için gizlenenler hariç). */
export function allFonts(): FontInfo[] {
  return [...FONTS.filter((f) => !f.hidden), ...custom.values()];
}

export function nearestWeight(id: string, weight: number): number {
  const ws = fontInfo(id)?.weights ?? [400];
  return ws.reduce((a, b) => (Math.abs(b - weight) < Math.abs(a - weight) ? b : a));
}

async function parse(buffer: ArrayBuffer): Promise<Font> {
  const { parse } = await import('opentype.js');
  return parse(buffer);
}

async function register(family: string, buffer: ArrayBuffer, weight: number, unicodeRange?: string) {
  const face = new FontFace(family, buffer, unicodeRange ? { weight: String(weight), unicodeRange } : { weight: String(weight) });
  await face.load();
  document.fonts.add(face);
}

export function loadFont(id: string, weight: number): Promise<LoadedFont> {
  const w = nearestWeight(id, weight);
  const key = `${id}:${w}`;
  let p = cache.get(key);
  if (!p) {
    p = (async () => {
      const base = `/node_modules/@fontsource/${id}/files/${id}`;
      const parts = (['latin', 'latin-ext'] as const).filter((sub) => FILES[`${base}-${sub}-${w}-normal.woff`]);
      if (!parts.length) throw new Error(id.startsWith('custom:') ? 'Metni düzenlemek için bu yazı tipini yeniden yükle.' : `${id} yazı tipi kullanılamıyor.`);
      const family = `ip-${id}-${w}`;
      const fonts = await Promise.all(
        parts.map(async (sub) => {
          const buffer = await (await fetch(await FILES[`${base}-${sub}-${w}-normal.woff`]())).arrayBuffer();
          const [font] = await Promise.all([parse(buffer), register(family, buffer.slice(0), w, RANGES[sub])]);
          return font;
        }),
      );
      return { font: fonts[0], fonts, family };
    })();
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return p;
}

// ---------------------------------------------------------------- yüklenen yazı tipleri
// Kullanıcının yüklediği yazı tipleri bu cihazın IndexedDB'sinde saklanır; sayfa yenilenince geri yüklenir.

const FONT_DB = 'icon-fonts';
interface StoredFont { id: string; data: ArrayBuffer; added: number }

let fontDb: Promise<IDBDatabase> | null = null;
function openFontDb(): Promise<IDBDatabase> {
  fontDb ??= new Promise((res, rej) => {
    const req = indexedDB.open(FONT_DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('fonts', { keyPath: 'id' });
    req.onsuccess = () => res(req.result);
    req.onerror = () => { fontDb = null; rej(req.error ?? new Error('Yazı tipleri açılamadı.')); };
  });
  return fontDb;
}
const idbDone = <T>(req: IDBRequest<T>) => new Promise<T>((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });

async function install(buffer: ArrayBuffer, fallbackName: string): Promise<string> {
  const font = await parse(buffer);
  // Font names are untrusted text: keep printable characters only, and keep them short.
  const raw = font.names.fontFamily?.en || fallbackName;
  const name = raw.replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 40) || 'Yüklenen yazı tipi';
  const weight = (font.tables.os2 as { usWeightClass?: number } | undefined)?.usWeightClass ?? 400;
  const id = `custom:${name}:${weight}`;
  if (custom.has(id)) return id;
  const family = `ip-custom-${customCount++}`;
  await register(family, buffer.slice(0), weight);
  custom.set(id, { id, name: `${name} (yüklendi)`, weights: [weight], category: 'yuklenen' });
  cache.set(`${id}:${weight}`, Promise.resolve({ font, fonts: [font], family }));
  return id;
}

/** Adds a user's .ttf/.otf/.woff and keeps it on this device. Returns the new font id. */
export async function addCustomFont(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const id = await install(buffer, file.name.replace(/\.[^.]+$/, ''));
  try {
    const tx = (await openFontDb()).transaction('fonts', 'readwrite');
    await idbDone(tx.objectStore('fonts').put({ id, data: buffer, added: Date.now() } satisfies StoredFont));
  } catch {
    /* depolama yoksa yazı tipi yalnızca bu oturumda kalır */
  }
  return id;
}

/** Bu cihazda saklanan yüklenmiş yazı tiplerini geri yükler. Uygulama açılırken bir kez çağrılır. */
export async function restoreCustomFonts(): Promise<number> {
  let stored: StoredFont[] = [];
  try {
    stored = await idbDone((await openFontDb()).transaction('fonts').objectStore('fonts').getAll() as IDBRequest<StoredFont[]>);
  } catch {
    return 0;
  }
  let n = 0;
  for (const f of stored.sort((a, b) => a.added - b.added)) {
    try {
      await install(f.data, f.id.split(':')[1] ?? 'Yazı tipi');
      n++;
    } catch {
      /* bozuk dosya: atla */
    }
  }
  return n;
}

/** Yüklenen bir yazı tipini bu cihazdan kaldırır. Onunla yazılmış metinler şekil olarak kalır. */
export async function removeCustomFont(id: string) {
  custom.delete(id);
  for (const key of [...cache.keys()]) if (key.startsWith(`${id}:`)) cache.delete(key);
  try {
    const tx = (await openFontDb()).transaction('fonts', 'readwrite');
    await idbDone(tx.objectStore('fonts').delete(id));
  } catch {
    /* yok say */
  }
}

/** Yol verisi. opentype.js'in toPathData'sı bazı sayılarda (ör. 2.8e-14) "NaN" yazıyor; bu yüzden kendimiz yazıyoruz. */
function pathData(path: opentype.Path): string {
  const n = (v: number) => {
    const r = Math.round(v * 100) / 100;
    return Object.is(r, -0) ? '0' : String(r);
  };
  let d = '';
  for (const c of path.commands) {
    if (c.type === 'M' || c.type === 'L') d += `${c.type}${n(c.x)} ${n(c.y)}`;
    else if (c.type === 'Q') d += `Q${n(c.x1)} ${n(c.y1)} ${n(c.x)} ${n(c.y)}`;
    else if (c.type === 'C') d += `C${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)} ${n(c.x)} ${n(c.y)}`;
    else if (c.type === 'Z') d += 'Z';
  }
  return d;
}

/**
 * Lays out the text as SVG path data. Local origin is the first baseline,
 * at the left, centre or right edge depending on alignment.
 *
 * Glyphs are placed one by one with pair kerning. opentype.js's own shaping
 * (getPath) throws on GSUB lookups it does not support, such as Inter's ccmp.
 */
export function textPathData(fontOrFonts: Font | Font[], spec: TextSpec): string {
  const fonts = Array.isArray(fontOrFonts) ? fontOrFonts : [fontOrFonts];
  const font = fonts[0];
  const gap = (spec.spacing / 1000) * spec.size;
  // Harf ana dosyada yoksa (ör. ş, ğ, İ) yedek dosyadan alınır.
  const pick = (ch: string): { glyph: opentype.Glyph; font: Font } => {
    for (const f of fonts) {
      const glyph = f.charToGlyph(ch);
      if (glyph.index !== 0) return { glyph, font: f };
    }
    return { glyph: font.charToGlyph(ch), font };
  };
  const kern = (a: { glyph: opentype.Glyph; font: Font }, b: { glyph: opentype.Glyph; font: Font }) => {
    if (a.font !== b.font) return 0;
    try {
      // Bazı yazı tiplerinde opentype.js kerning için sayı yerine undefined döner: NaN yola sızmasın.
      const k = a.font.getKerningValue(a.glyph, b.glyph) * (spec.size / a.font.unitsPerEm);
      return Number.isFinite(k) ? k : 0;
    } catch {
      return 0;
    }
  };
  return spec.content
    .split('\n')
    .map((line, i) => {
      const placed: { glyph: opentype.Glyph; x: number }[] = [];
      let x = 0;
      let prev: { glyph: opentype.Glyph; font: Font } | null = null;
      for (const ch of Array.from(line)) {
        const g = pick(ch);
        if (prev) x += kern(prev, g) + gap;
        placed.push({ glyph: g.glyph, x });
        x += (Number.isFinite(g.glyph.advanceWidth) ? g.glyph.advanceWidth! : 0) * (spec.size / g.font.unitsPerEm);
        prev = g;
      }
      const offset = spec.align === 'center' ? -x / 2 : spec.align === 'right' ? -x : 0;
      const y = i * spec.size * spec.lineHeight;
      return placed.map((p) => pathData(p.glyph.getPath(p.x + offset, y, spec.size))).join(' ');
    })
    .join(' ');
}
