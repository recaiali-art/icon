/** The bundled icon library: Phosphor Icons (MIT), about 1,500 icons in four weights. */
import { fold, trToEn } from './tr-search';
import { trLabel } from './tr-names';

export type IconWeight = 'regular' | 'bold' | 'fill' | 'duotone';

export const WEIGHTS: { id: IconWeight; label: string }[] = [
  { id: 'regular', label: 'Çizgi' },
  { id: 'bold', label: 'Kalın' },
  { id: 'fill', label: 'Dolgulu' },
  { id: 'duotone', label: 'İki tonlu' },
];

export interface IconMeta {
  name: string;
  /** Türkçe ad. */
  label: string;
  /** Aramada kullanılan, Türkçe harfleri sadeleştirilmiş küçük harfli ad. */
  key?: string;
  categories: string[];
  tags: string[];
}

export const CATEGORIES: { id: string; label: string }[] = [
  { id: 'communications', label: 'Sohbet' },
  { id: 'media', label: 'Medya' },
  { id: 'finances', label: 'Para' },
  { id: 'commerce', label: 'Alışveriş' },
  { id: 'health & wellness', label: 'Sağlık' },
  { id: 'maps & travel', label: 'Seyahat' },
  { id: 'weather', label: 'Hava' },
  { id: 'nature', label: 'Doğa' },
  { id: 'games', label: 'Oyun' },
  { id: 'office', label: 'Ofis' },
  { id: 'objects', label: 'Nesneler' },
  { id: 'people', label: 'İnsanlar' },
  { id: 'design', label: 'Tasarım' },
  { id: 'technology & development', label: 'Teknoloji' },
  { id: 'system', label: 'Sistem' },
  { id: 'arrows', label: 'Oklar' },
];

/** Shown first when nothing is searched. */
export const POPULAR = [
  'heart', 'star', 'chat-circle-dots', 'camera', 'music-notes', 'house', 'lightning', 'rocket-launch', 'leaf', 'sun',
  'moon', 'cloud', 'fire', 'gift', 'shopping-bag', 'wallet', 'coins', 'chart-line-up', 'calendar', 'clock',
  'map-pin', 'airplane-tilt', 'car', 'bicycle', 'barbell', 'heartbeat', 'pill', 'coffee', 'pizza', 'hamburger',
  'book-open', 'graduation-cap', 'pencil-simple', 'paint-brush', 'palette', 'image', 'video-camera', 'microphone', 'headphones', 'game-controller',
  'puzzle-piece', 'trophy', 'crown', 'diamond', 'sparkle', 'magic-wand', 'robot', 'code', 'terminal-window', 'cpu',
  'shield-check', 'lock-key', 'key', 'fingerprint', 'bell', 'envelope-simple', 'paper-plane-tilt', 'phone', 'user', 'users-three',
  'smiley', 'paw-print', 'tree', 'flower', 'globe', 'compass', 'mountains', 'umbrella', 'snowflake', 'drop',
];

let catalog: Promise<IconMeta[]> | null = null;

export function loadCatalog(): Promise<IconMeta[]> {
  catalog ??= import('@phosphor-icons/core').then(({ icons }) =>
    icons.map((i) => ({
      name: i.name,
      label: trLabel(i.name),
      key: fold(trLabel(i.name).toLocaleLowerCase('tr')),
      categories: [...i.categories] as string[],
      tags: ([...i.tags] as string[]).filter((t) => !t.startsWith('*')),
    })),
  );
  return catalog;
}

const SETS: Record<IconWeight, () => Promise<{ default: Record<string, string> }>> = {
  regular: () => import('./iconsets/regular'),
  bold: () => import('./iconsets/bold'),
  fill: () => import('./iconsets/fill'),
  duotone: () => import('./iconsets/duotone'),
};

const sets = new Map<IconWeight, Promise<Map<string, string>>>();

/** All icons of one weight, keyed by icon name. */
export function loadWeight(weight: IconWeight): Promise<Map<string, string>> {
  let p = sets.get(weight);
  if (!p) {
    p = SETS[weight]().then((m) => {
      const out = new Map<string, string>();
      for (const [path, svg] of Object.entries(m.default)) {
        const file = path.slice(path.lastIndexOf('/') + 1);
        out.set(file.replace(/(-(bold|fill|duotone))?\.svg$/, ''), svg);
      }
      return out;
    });
    p.catch(() => sets.delete(weight));
    sets.set(weight, p);
  }
  return p;
}

/** One icon's SVG with its colour filled in (Phosphor uses currentColor). */
export async function iconSvg(name: string, weight: IconWeight, color = '#ffffff'): Promise<string> {
  const svg = (await loadWeight(weight)).get(name);
  if (!svg) throw new Error(`"${name}" ikonu kütüphanede yok.`);
  return withColor(svg, color);
}

export function withColor(svg: string, color: string) {
  return svg.replace(/currentColor/g, color);
}

/**
 * Icons matching a search and category, best first: exact or prefix name matches,
 * then name contains, then tag matches.
 */
const wholeWord = (key: string, w: string) => ` ${key} `.includes(` ${w} `);
const wordStart = (key: string, w: string) => ` ${key}`.includes(` ${w}`);

export function searchIcons(all: IconMeta[], query: string, category: string | null): IconMeta[] {
  const q = query.trim().toLowerCase().replace(/\s+/g, '-');
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const pool = category ? all.filter((i) => i.categories.includes(category)) : all;
  if (!q) {
    // Lead with icons people reach for most, instead of the alphabet's arrows and align tools.
    const rank = new Map(POPULAR.map((n, i) => [n, i]));
    return [...pool].sort((a, b) => (rank.get(a.name) ?? 1e6) - (rank.get(b.name) ?? 1e6));
  }
  // Türkçe kelimeler İngilizce karşılıklarıyla ve ikonların Türkçe adlarıyla da aranır: "kalp" -> heart.
  // Sözlükte olan bir Türkçe kelimede, sadece harfleri tutan İngilizce adlar ("para" -> parachute) sona iner.
  const phrase = trToEn(query.trim().replace(/\s+/g, ''));
  const trWords = words.map((w) => trToEn(w));
  const known = phrase.length > 0 || trWords.some((t) => t.length > 0);
  const fq = fold(query.trim().toLocaleLowerCase('tr').replace(/\s+/g, ' '));
  const hit = (icon: IconMeta, w: string) => icon.name.includes(w) || icon.tags.some((t) => t.includes(w)) || icon.categories.some((c) => c.includes(w));
  const hitWord = (icon: IconMeta, w: string) =>
    `-${icon.name}-`.includes(`-${w}-`) || icon.tags.some((t) => wholeWord(t, w)) || icon.categories.some((c) => wholeWord(c, w));
  const scored: { icon: IconMeta; score: number }[] = [];
  for (const icon of pool) {
    const key = icon.key ?? icon.label.toLowerCase();
    let score = 0;
    const up = (n: number) => (score = Math.max(score, n));
    // The word as typed.
    if (icon.name === q) up(100);
    else if (icon.name.startsWith(q)) up(known ? 20 : 80);
    else if (icon.name.includes(q)) up(known ? 15 : 60);
    // Its translations.
    // Translations count only as whole words of the name: "cat" finds cat, not certificate.
    for (const c of phrase) {
      if (icon.name === c) up(95);
      else if (icon.name.startsWith(c + '-')) up(75);
      else if (`-${icon.name}-`.includes(`-${c}-`)) up(55);
    }
    // The Turkish name: whole words rank high; a known Turkish word that is only part of another
    // word ("para" in "paraşüt") ranks low.
    if (fq) {
      if (key === fq) up(90);
      else if (wholeWord(key, fq)) up(70);
      else if (wordStart(key, fq)) up(known ? 12 : 50);
    }
    // Every word somewhere in the name, tags, categories or Turkish name.
    if (score < 30) {
      const strong = words.every((w, i) =>
        trWords[i].length ? trWords[i].some((t) => hitWord(icon, t)) || wholeWord(key, fold(w)) : hit(icon, w) || wordStart(key, fold(w)),
      );
      if (strong) up(30);
      else if (words.every((w) => hit(icon, w))) up(10);
    }
    if (score) scored.push({ icon, score: score - icon.name.length / 100 });
  }
  return scored.sort((a, b) => b.score - a.score).map((s) => s.icon);
}
