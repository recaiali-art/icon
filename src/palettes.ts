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

export function activePaletteId(): string {
  const list = listPalettes();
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
  return listPalettes().find((p) => p.id === id)!;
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
