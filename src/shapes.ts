/**
 * Canlı şekiller ve hazır şekiller: yalnızca geometri (yol verisi üretir), Paper.js'e bağlı değil.
 *
 * Canlı şekil, çizildikten sonra da köşe, kenar, sivrilik ve yay ayarları değiştirilebilen şekildir.
 * Ayarları öğenin `data.shape` alanında durur; yolu her değişiklikte bu ayarlardan yeniden üretilir.
 * Yol, şeklin kendi merkezine göre (0,0) yazılır; konum, döndürme ve çevirme öğenin matrisinde kalır.
 */

export type EllipseMode = 'full' | 'arc' | 'slice' | 'ring';

export type LiveShape =
  | { kind: 'rect'; w: number; h: number; radii: [number, number, number, number] }
  | { kind: 'ellipse'; w: number; h: number; mode: EllipseMode; angle: number; ring: number }
  | { kind: 'polygon'; r: number; sides: number; round: number }
  | { kind: 'star'; r: number; points: number; inner: number; round: number }
  | { kind: 'preset'; w: number; h: number; preset: PresetId };

export const SHAPE_NAMES: Record<LiveShape['kind'], string> = {
  rect: 'Dikdörtgen',
  ellipse: 'Elips',
  polygon: 'Çokgen',
  star: 'Yıldız',
  preset: 'Hazır şekil',
};

type Pt = [number, number];
const f = (n: number) => {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? '0' : String(r);
};
const P = (p: Pt) => `${f(p[0])} ${f(p[1])}`;

/**
 * Köşeleri yuvarlatılmış kapalı çokgen. Her köşe kendi yarıçapıyla gerçek bir daire yayına
 * (kübik Bézier yaklaşımı) dönüşür; yarıçap kenar uzunluğuna sığacak kadar küçültülür.
 * İçbükey köşelerde (yıldızın iç köşeleri) de çalışır.
 */
export function roundedPolygon(pts: Pt[], radii: number[] | number): string {
  const n = pts.length;
  const rs = typeof radii === 'number' ? pts.map(() => radii) : radii;
  if (rs.every((r) => r <= 0)) return `M${pts.map(P).join('L')}Z`;
  const len = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const corners = pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n];
    const b = pts[(i + 1) % n];
    const u: Pt = [(a[0] - p[0]) / len(p, a), (a[1] - p[1]) / len(p, a)];
    const v: Pt = [(b[0] - p[0]) / len(p, b), (b[1] - p[1]) / len(p, b)];
    const cos = Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]));
    const theta = Math.acos(cos); // köşenin iç açısı
    const t = Math.tan(theta / 2);
    // Teğet noktalarının köşeye uzaklığı; komşu kenarların yarısını geçmesin.
    const maxD = Math.min(len(p, a), len(p, b)) / 2;
    let d = t > 1e-6 ? Math.max(0, rs[i]) / t : 0;
    d = Math.min(d, maxD);
    const r = d * t;
    // Yay açısı (π − θ); Bézier tutamaç uzunluğu 4/3·tan(açı/4)·r.
    const k = (4 / 3) * Math.tan((Math.PI - theta) / 4) * r;
    const p1: Pt = [p[0] + u[0] * d, p[1] + u[1] * d];
    const p2: Pt = [p[0] + v[0] * d, p[1] + v[1] * d];
    const c1: Pt = [p1[0] - u[0] * k, p1[1] - u[1] * k];
    const c2: Pt = [p2[0] - v[0] * k, p2[1] - v[1] * k];
    return { p1, p2, c1, c2, round: d > 0.01 };
  });
  let s = `M${P(corners[0].p2)}`;
  for (let i = 1; i <= n; i++) {
    const c = corners[i % n];
    s += `L${P(c.p1)}`;
    if (c.round) s += `C${P(c.c1)} ${P(c.c2)} ${P(c.p2)}`;
  }
  return s + 'Z';
}

function polygonPoints(n: number, r: number, inner?: number): Pt[] {
  const out: Pt[] = [];
  const count = inner === undefined ? n : n * 2;
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / count;
    const rr = inner !== undefined && i % 2 ? r * inner : r;
    out.push([rr * Math.cos(a), rr * Math.sin(a)]);
  }
  return out;
}

/** Elips üzerindeki nokta (açı tepeden, saat yönünde). */
function ell(rx: number, ry: number, a: number): Pt {
  return [rx * Math.sin(a), -ry * Math.cos(a)];
}

/** Tepeden başlayıp saat yönünde `deg` derece giden elips yayı (kübik parçalarla). */
function ellipseArc(rx: number, ry: number, deg: number, reverse = false): string {
  const total = (Math.max(0.5, Math.min(360, deg)) * Math.PI) / 180;
  const parts = Math.max(1, Math.ceil(total / (Math.PI / 2)));
  const step = total / parts;
  const k = (4 / 3) * Math.tan(step / 4);
  let s = '';
  for (let i = 0; i < parts; i++) {
    let a0 = i * step;
    let a1 = (i + 1) * step;
    if (reverse) { a0 = total - i * step; a1 = total - (i + 1) * step; }
    const dir = reverse ? -1 : 1;
    const p0 = ell(rx, ry, a0);
    const p1 = ell(rx, ry, a1);
    // Teğetler: türev (rx cos a, ry sin a)
    const c1: Pt = [p0[0] + dir * k * rx * Math.cos(a0), p0[1] + dir * k * ry * Math.sin(a0)];
    const c2: Pt = [p1[0] - dir * k * rx * Math.cos(a1), p1[1] - dir * k * ry * Math.sin(a1)];
    s += `C${P(c1)} ${P(c2)} ${P(p1)}`;
  }
  return s;
}

function ellipsePath(s: Extract<LiveShape, { kind: 'ellipse' }>): string {
  const rx = s.w / 2;
  const ry = s.h / 2;
  const full = s.mode === 'full' || s.angle >= 359.5;
  if (s.mode === 'full') return `M${P(ell(rx, ry, 0))}${ellipseArc(rx, ry, 360)}Z`;
  if (s.mode === 'arc') return `M${P(ell(rx, ry, 0))}${ellipseArc(rx, ry, s.angle)}`;
  if (s.mode === 'slice') {
    if (full) return `M${P(ell(rx, ry, 0))}${ellipseArc(rx, ry, 360)}Z`;
    return `M0 0L${P(ell(rx, ry, 0))}${ellipseArc(rx, ry, s.angle)}Z`;
  }
  // Halka: dış yay ileri, iç yay geri. Tam halkada iki ayrı daire (ortası boş).
  const q = Math.max(0.05, Math.min(0.95, s.ring));
  const irx = rx * q;
  const iry = ry * q;
  if (full) return `M${P(ell(rx, ry, 0))}${ellipseArc(rx, ry, 360)}Z M${P(ell(irx, iry, 0))}${ellipseArc(irx, iry, 360, true)}Z`;
  const a = (Math.min(360, s.angle) * Math.PI) / 180;
  return `M${P(ell(rx, ry, 0))}${ellipseArc(rx, ry, s.angle)}L${P(ell(irx, iry, a))}${ellipseArc(irx, iry, s.angle, true)}Z`;
}

/** Canlı şeklin yol verisi, şeklin merkezine göre. */
export function shapePath(s: LiveShape): string {
  switch (s.kind) {
    case 'rect': {
      const w = s.w / 2;
      const h = s.h / 2;
      return roundedPolygon([[-w, -h], [w, -h], [w, h], [-w, h]], s.radii);
    }
    case 'ellipse':
      return ellipsePath(s);
    case 'polygon':
      return roundedPolygon(polygonPoints(Math.max(3, Math.round(s.sides)), s.r), s.round);
    case 'star':
      return roundedPolygon(polygonPoints(Math.max(3, Math.round(s.points)), s.r, Math.max(0.05, Math.min(0.95, s.inner))), s.round);
    case 'preset':
      return presetPath(s.preset, s.w, s.h);
  }
}

/** Yay açık bir çizgidir (dolgusu olmaz, kontur gerekir). */
export function isOpenShape(s: LiveShape): boolean {
  return s.kind === 'ellipse' && s.mode === 'arc';
}

/** Şekli yeni bir boyuta uyarlar (ölçekleme sonrası köşe yuvarlaklığı bozulmasın diye). */
export function resizeShape(s: LiveShape, sx: number, sy: number): LiveShape | null {
  const ax = Math.abs(sx);
  const ay = Math.abs(sy);
  switch (s.kind) {
    case 'rect':
    case 'ellipse':
    case 'preset':
      return { ...s, w: s.w * ax, h: s.h * ay };
    case 'polygon':
    case 'star':
      // Çokgen ve yıldız yalnız orantılı ölçeklemede yeniden üretilir; diğer durumda matrisle esner.
      if (Math.abs(ax - ay) > 1e-3 * Math.max(ax, ay)) return null;
      return { ...s, r: s.r * ax, round: s.round * ax };
  }
}

// ---------------------------------------------------------------- hazır şekiller

export type PresetId = 'kalp' | 'ok' | 'balon' | 'damla' | 'hilal' | 'arti' | 'carpi' | 'spiral';

export const PRESETS: { id: PresetId; name: string }[] = [
  { id: 'kalp', name: 'Kalp' },
  { id: 'ok', name: 'Ok' },
  { id: 'balon', name: 'Konuşma balonu' },
  { id: 'damla', name: 'Damla' },
  { id: 'hilal', name: 'Hilal' },
  { id: 'arti', name: 'Artı' },
  { id: 'carpi', name: 'Çarpı' },
  { id: 'spiral', name: 'Spiral' },
];

/** 100×100'lük kutuda (0..100) çizilmiş hazır şekiller. */
const PRESET_D: Record<Exclude<PresetId, 'spiral'>, string> = {
  kalp: 'M50 90C22 70 4 52 4 32C4 16 16 6 29 6C39 6 46 12 50 20C54 12 61 6 71 6C84 6 96 16 96 32C96 52 78 70 50 90Z',
  ok: 'M4 38L56 38L56 14L96 50L56 86L56 62L4 62Z',
  balon: 'M18 8L82 8C89.7 8 96 14.3 96 22L96 62C96 69.7 89.7 76 82 76L44 76L22 94L22 76L18 76C10.3 76 4 69.7 4 62L4 22C4 14.3 10.3 8 18 8Z',
  damla: 'M50 4C66 28 82 46 82 64C82 81.7 67.7 96 50 96C32.3 96 18 81.7 18 64C18 46 34 28 50 4Z',
  hilal: 'M62 6C38 10 20 30 20 54C20 78 40 96 64 96C76 96 87 91 95 83C88 86 81 88 73 88C50 88 32 70 32 47C32 29 44 13 62 6Z',
  arti: 'M36 4L64 4L64 36L96 36L96 64L64 64L64 96L36 96L36 64L4 64L4 36L36 36Z',
  carpi: 'M22 4L50 32L78 4L96 22L68 50L96 78L78 96L50 68L22 96L4 78L32 50L4 22Z',
};

/** Arşimet spirali: kalın bir şerit (kapalı şekil, dolgulu). */
function spiralD(): string {
  const turns = 3;
  const steps = 120;
  const outer: Pt[] = [];
  const inner: Pt[] = [];
  const max = turns * 2 * Math.PI;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * max;
    const r = 4 + (t / max) * 40;
    const half = 1.5 + (t / max) * 3.5;
    outer.push([50 + (r + half) * Math.cos(t), 50 + (r + half) * Math.sin(t)]);
    inner.push([50 + (r - half) * Math.cos(t), 50 + (r - half) * Math.sin(t)]);
  }
  return `M${[...outer, ...inner.reverse()].map(P).join('L')}Z`;
}

/** Hazır şeklin yol verisi, w×h boyutunda ve merkeze göre. */
export function presetPath(id: PresetId, w: number, h: number): string {
  const d = id === 'spiral' ? spiralD() : PRESET_D[id];
  const sx = w / 100;
  const sy = h / 100;
  // Mutlak komutlarda (M L C Z) koordinatları ölçekleyip merkeze taşır.
  return d.replace(/([MLCZ])([^MLCZ]*)/g, (_m, cmd: string, args: string) => {
    const nums = (args.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    const out: string[] = [];
    for (let i = 0; i + 1 < nums.length; i += 2) out.push(`${f((nums[i] - 50) * sx)} ${f((nums[i + 1] - 50) * sy)}`);
    return cmd + out.join(' ');
  });
}

// ---------------------------------------------------------------- çizgi stili

export type DashStyle = 'solid' | 'dash' | 'dot';
export type CapStyle = 'round' | 'butt' | 'square';
export type JoinStyle = 'round' | 'miter' | 'bevel';
export type ArrowStyle = 'none' | 'end' | 'both';

/** Kesik ve noktalı çizgi aralıkları çizgi kalınlığına göre. */
export function dashArray(style: DashStyle, width: number): number[] {
  const w = Math.max(1, width);
  if (style === 'dash') return [w * 1.6, w * 1.2];
  if (style === 'dot') return [0.001, w * 1.8];
  return [];
}

/**
 * Ok başı: ucu `tip` noktasında, `dir` yönüne bakan dolgulu üçgen. Çizginin ucu ok başının
 * ortasında kalsın diye çizgi kalınlığıyla orantılı.
 */
export function arrowHead(tip: Pt, dir: Pt, width: number): string {
  const l = Math.hypot(dir[0], dir[1]) || 1;
  const u: Pt = [dir[0] / l, dir[1] / l];
  const nrm: Pt = [-u[1], u[0]];
  const len = Math.max(12, width * 3);
  const half = Math.max(9, width * 1.8);
  const end: Pt = [tip[0] + u[0] * width * 0.9, tip[1] + u[1] * width * 0.9];
  const base: Pt = [end[0] - u[0] * len, end[1] - u[1] * len];
  const a: Pt = [base[0] + nrm[0] * half, base[1] + nrm[1] * half];
  const b: Pt = [base[0] - nrm[0] * half, base[1] - nrm[1] * half];
  return `M${P(end)}L${P(a)}L${P(b)}Z`;
}
