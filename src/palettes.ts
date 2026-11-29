/** Kayıtlı renk paletleri: marka renklerini bir kez kaydet, her ikonda tek dokunuşla kullan. */

export interface Palette {
  id: string;
  name: string;
  colors: string[];
}

const KEY = 'icon:palettes';
const ACTIVE = 'icon:palette';
export const MAX_COLORS = 16;

const DEFAULTS: Palette[] = [
  { id: 'minik-sofra', name: 'Minik Sofra', colors: ['#88d2c5', '#fefefe', '#387497', '#d2e8e7', '#aee4e1'] },
  { id: 'temel', name: 'Temel', colors: ['#ffffff', '#0d0d0d', '#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#007aff', '#af52de'] },
];

const listeners = new Set<() => void>();
/** Paletler değişince (başka bir renk kutusundan bile) haber verir. */
export function onPalettesChange(fn: () => void) {
  listeners.add(fn);
}
const changed = () => listeners.forEach((fn) => fn());

export function listPalettes(): Palette[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as Palette[]) : null;
    return Array.isArray(list) && list.length ? list : DEFAULTS.map((p) => ({ ...p, colors: [...p.colors] }));
  } catch {
    return DEFAULTS.map((p) => ({ ...p, colors: [...p.colors] }));
  }
}

function save(list: Palette[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* depolama kapalı: bu oturum için geçerli */
  }
  changed();
}

/** Hazır paletler: salt okunur; kopyalanıp düzenlenebilir. */
export const PRESETS: Palette[] = [
  { id: 'preset:pastel', name: 'Pastel', colors: ['#ffd6e0', '#ffefb5', '#c9f2d9', '#bfe3ff', '#d9c8ff', '#ffd8be'] },
  { id: 'preset:canli', name: 'Canlı', colors: ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#007aff', '#af52de'] },
  { id: 'preset:seker', name: 'Şeker (çocuk)', colors: ['#ff5c8a', '#ffb703', '#8ac926', '#1982c4', '#6a4c93', '#ffffff'] },
  { id: 'preset:doga', name: 'Doğa', colors: ['#2d6a4f', '#40916c', '#95d5b2', '#d8f3dc', '#b08968', '#7f5539'] },
  { id: 'preset:okyanus', name: 'Okyanus', colors: ['#03045e', '#0077b6', '#00b4d8', '#90e0ef', '#caf0f8'] },
  { id: 'preset:gunbatimi', name: 'Gün batımı', colors: ['#ff6b6b', '#ff8e53', '#ffc75f', '#f9f871', '#c34a36', '#845ec2'] },
  { id: 'preset:gece', name: 'Gece', colors: ['#0d1b2a', '#1b263b', '#415a77', '#778da9', '#e0e1dd'] },
  { id: 'preset:toprak', name: 'Toprak', colors: ['#6f4e37', '#a47148', '#d4a373', '#e9edc9', '#ccd5ae'] },
  { id: 'preset:kahve', name: 'Kahve', colors: ['#3e2723', '#6d4c41', '#a1887f', '#d7ccc8', '#fff8e1'] },
  { id: 'preset:kurumsal', name: 'Kurumsal', colors: ['#0b2545', '#13315c', '#134074', '#8da9c4', '#eef4ed'] },
  { id: 'preset:gri', name: 'Minimal gri', colors: ['#111111', '#3a3a3a', '#6b6b6b', '#a3a3a3', '#e5e5e5', '#ffffff'] },
  { id: 'preset:neon', name: 'Neon', colors: ['#39ff14', '#ff2079', '#00f0ff', '#ffe600', '#9d00ff', '#0d0d0d'] },
];

/** Arka plan için hazır iki renkli geçişler. */
export const BG_GRADIENTS: { name: string; colors: [string, string] }[] = [
  { name: 'Minik Sofra', colors: ['#aee4e1', '#387497'] },
  { name: 'Mor gece', colors: ['#667eea', '#764ba2'] },
  { name: 'Şeftali', colors: ['#ff9a9e', '#fad0c4'] },
  { name: 'Gökyüzü', colors: ['#a1c4fd', '#c2e9fb'] },
  { name: 'Nane', colors: ['#84fab0', '#8fd3f4'] },
  { name: 'Güneş', colors: ['#f6d365', '#fda085'] },
  { name: 'Lila', colors: ['#fbc2eb', '#a6c1ee'] },
  { name: 'Taze', colors: ['#43e97b', '#38f9d7'] },
  { name: 'Mango', colors: ['#fa709a', '#fee140'] },
  { name: 'Derin deniz', colors: ['#30cfd0', '#330867'] },
  { name: 'Gece mavisi', colors: ['#2c5364', '#0f2027'] },
  { name: 'Krem', colors: ['#ffecd2', '#fcb69f'] },
  { name: 'Grafit', colors: ['#414345', '#232526'] },
  { name: 'Ateş', colors: ['#f83600', '#f9d423'] },
  { name: 'Orman', colors: ['#5a8f29', '#134e5e'] },
  { name: 'Gül', colors: ['#ee9ca7', '#ffdde1'] },
];

export const isPreset = (id: string) => id.startsWith('preset:');

/** Kullanıcının paletleri ve hazır paletler birlikte. */
export function allPalettes(): Palette[] {
  return [...listPalettes(), ...PRESETS];
}

/** Hazır bir paleti düzenlenebilir bir kopya olarak Paletlerim'e ekler. */
export function copyPalette(id: string): Palette | null {
  const src = allPalettes().find((p) => p.id === id);
  if (!src) return null;
  const list = listPalettes();
  const p: Palette = { id: Date.now().toString(36), name: `${src.name} (kopya)`.slice(0, 40), colors: [...src.colors] };
  list.push(p);
  save(list);
  setActivePalette(p.id);
  return p;
}

// ---------------------------------------------------------------- palet üretici

export type Harmony = 'mono' | 'analog' | 'complement' | 'triad' | 'split' | 'tetrad';
export const HARMONIES: { id: Harmony; label: string }[] = [
  { id: 'mono', label: 'Tek ton (açıktan koyuya)' },
  { id: 'analog', label: 'Benzer renkler' },
  { id: 'complement', label: 'Tamamlayıcı (karşıt)' },
  { id: 'split', label: 'Ayrık tamamlayıcı' },
  { id: 'triad', label: 'Üçlü' },
  { id: 'tetrad', label: 'Dörtlü' },
];

function hexToHsl(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}

function hslToHex(h: number, s: number, l: number) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + [r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
}

const HUES: Record<Exclude<Harmony, 'mono'>, number[]> = {
  analog: [0, 25, -25, 50, -50],
  complement: [0, 180],
  split: [0, 150, 210],
  triad: [0, 120, 240],
  tetrad: [0, 90, 180, 270],
};

/** Ana renkten, seçilen uyuma göre `count` (2–12) renklik bir palet üretir. İlk renk ana renktir. */
export function generatePalette(base: string, harmony: Harmony, count: number): string[] {
  const n = Math.max(2, Math.min(12, Math.round(count)));
  const { h, s, l } = hexToHsl(base);
  const out: string[] = [base.toLowerCase()];
  if (harmony === 'mono') {
    // Ana rengin tonu ve doygunluğu, açıklık açıktan koyuya eşit aralıklarla.
    for (let i = 0; out.length < n && i < n * 3; i++) {
      const li = 0.92 - (0.8 * i) / Math.max(1, n - 1);
      const c = hslToHex(h, Math.max(0.12, s), li);
      if (!out.includes(c)) out.push(c);
    }
    return out.slice(0, n).sort((a, b) => hexToHsl(b).l - hexToHsl(a).l);
  }
  const hues = HUES[harmony];
  for (let i = 1; out.length < n && i < n * 4; i++) {
    const hue = h + hues[i % hues.length];
    const round = Math.floor(i / hues.length);
    // Her turda bir açık, bir koyu sürüm: renkler birbirinden ayırt edilsin.
    const shift = round === 0 ? 0 : (round % 2 ? 1 : -1) * 0.16 * Math.ceil(round / 2);
    const c = hslToHex(hue, Math.max(0.25, s), Math.max(0.12, Math.min(0.9, l + shift)));
    if (!out.includes(c)) out.push(c);
  }
  return out.slice(0, n);
}

/** Üretilen paleti Paletlerim'e kaydeder ve etkin yapar. */
export function savePalette(name: string, colors: string[]): Palette {
  const list = listPalettes();
  const p: Palette = { id: Date.now().toString(36), name: name.trim().slice(0, 40) || 'Yeni palet', colors: colors.slice(0, MAX_COLORS) };
  list.push(p);
  save(list);
  setActivePalette(p.id);
  return p;
}

export function activePaletteId(): string {
  const list = allPalettes();
  let id: string | null = null;
  try {
    id = localStorage.getItem(ACTIVE);
  } catch {
    /* yok say */
  }
  return list.some((p) => p.id === id) ? id! : list[0].id;
}

export function setActivePalette(id: string) {
  try {
    localStorage.setItem(ACTIVE, id);
  } catch {
    /* yok say */
  }
  changed();
}

export function activePalette(): Palette {
  const id = activePaletteId();
  return allPalettes().find((p) => p.id === id)!;
}

const norm = (c: string) => c.trim().toLowerCase();

/** Rengi palete ekler; zaten varsa ya da palet doluysa false döner. */
export function addColor(id: string, color: string): boolean {
  const list = listPalettes();
  const p = list.find((x) => x.id === id);
  if (!p || !/^#[0-9a-f]{6}$/i.test(color)) return false;
  if (p.colors.includes(norm(color)) || p.colors.length >= MAX_COLORS) return false;
  p.colors.push(norm(color));
  save(list);
  return true;
}

export function removeColor(id: string, color: string) {
  const list = listPalettes();
  const p = list.find((x) => x.id === id);
  if (!p) return;
  p.colors = p.colors.filter((c) => c !== norm(color));
  save(list);
}

export function createPalette(name: string): Palette {
  const list = listPalettes();
  const p: Palette = { id: Date.now().toString(36), name: name.trim() || 'Yeni palet', colors: [] };
  list.push(p);
  save(list);
  setActivePalette(p.id);
  return p;
}

export function renamePalette(id: string, name: string) {
  const list = listPalettes();
  const p = list.find((x) => x.id === id);
  if (!p || !name.trim()) return;
  p.name = name.trim().slice(0, 40);
  save(list);
}

/** Son palet silinemez. */
export function deletePalette(id: string) {
  const list = listPalettes();
  if (list.length <= 1) return;
  save(list.filter((p) => p.id !== id));
}
