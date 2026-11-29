/**
 * Resmi vektöre çevirme (otomatik izleme). imagetracerjs (kamu malı) ile renk bölgeleri bulunur,
 * her renk tek bir düzenlenebilir şekle (bileşik yol) dönüştürülür.
 * DOM kullanmaz: hem Web Worker'da hem testlerde çalışır.
 */
import ImageTracer from 'imagetracerjs';

export interface TraceOptions {
  /** mono: tek renk siluet; color: çok renk. */
  mode: 'mono' | 'color';
  /** Çok renk modunda renk sayısı (2–16). */
  colors: number;
  /** Tek renk modunda açık/koyu sınırı (0–255). */
  threshold: number;
  /** Tek renk modunda koyu yerine açık kısımları çiz. */
  invert: boolean;
  /** Tek renk modunda şeklin rengi. */
  color: string;
  /** 0: sade, az nokta; 100: çok ayrıntılı. */
  detail: number;
  /** Kenarlardaki baskın rengi (zemin) ve saydam kısımları at. */
  removeBg: boolean;
}

export interface Img {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface TraceResult {
  svg: string;
  /** Oluşan şekil (renk) sayısı. */
  shapes: number;
  /** Toplam alt yol (parça) sayısı. */
  parts: number;
}

interface Rgba { r: number; g: number; b: number; a: number }

export const DEFAULTS: TraceOptions = { mode: 'mono', colors: 6, threshold: 140, invert: false, color: '#0d0d0d', detail: 60, removeBg: true };

const hex = (c: Rgba) => '#' + [c.r, c.g, c.b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const dist = (a: Rgba, b: Rgba) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);

/** Tek renk modu için: eşiğin altındaki (ya da invert ile üstündeki) görünür pikseller siyah, gerisi saydam. */
export function binarize(img: Img, threshold: number, invert: boolean): Img {
  const out = new Uint8ClampedArray(img.data.length);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    // Saydam pikselleri beyaz zemin üstünde gibi değerlendir.
    const lum = a < 16 ? 255 : (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) * (a / 255) + 255 * (1 - a / 255);
    const on = a >= 16 && (invert ? lum >= threshold : lum < threshold);
    out[i + 3] = on ? 255 : 0;
  }
  return { width: img.width, height: img.height, data: out };
}

/** Resmin kenarlarındaki en yaygın renk: büyük olasılıkla zemin. */
export function borderColor(img: Img): Rgba {
  const counts = new Map<string, { n: number; c: Rgba }>();
  const { width: w, height: h, data: d } = img;
  const add = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    const c = { r: d[i], g: d[i + 1], b: d[i + 2], a: d[i + 3] };
    // Yakın tonları birlikte say.
    const key = c.a < 128 ? 'transparent' : `${c.r >> 4},${c.g >> 4},${c.b >> 4}`;
    const e = counts.get(key);
    if (e) e.n++;
    else counts.set(key, { n: 1, c });
  };
  for (let x = 0; x < w; x++) { add(x, 0); add(x, h - 1); }
  for (let y = 0; y < h; y++) { add(0, y); add(w - 1, y); }
  let best = { n: 0, c: { r: 255, g: 255, b: 255, a: 255 } };
  for (const e of counts.values()) if (e.n > best.n) best = e;
  return best.c;
}

/** Her palet rengine düşen piksel sayısı (izleyicinin kullandığı en yakın renk kuralıyla). */
function pixelCounts(img: Img, palette: Rgba[]): number[] {
  const counts = new Array(palette.length).fill(0);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    let best = 0;
    let bestD = Infinity;
    for (let k = 0; k < palette.length; k++) {
      const p = palette[k];
      const cd = Math.abs(p.r - d[i]) + Math.abs(p.g - d[i + 1]) + Math.abs(p.b - d[i + 2]) + Math.abs(p.a - d[i + 3]);
      if (cd < bestD) { bestD = cd; best = k; }
    }
    counts[best]++;
  }
  return counts;
}

/** Ayrıntı ayarı: az ayrıntı = daha düz çizgiler ve daha az küçük leke. */
function tracerOptions(o: TraceOptions, img: Img) {
  const t = Math.max(0, Math.min(100, o.detail)) / 100;
  const size = Math.max(img.width, img.height) / 512;
  const err = 2.6 - 2.3 * t;
  return {
    ltres: err,
    qtres: err,
    pathomit: Math.max(1, Math.round((48 - 44 * t) * size * size)),
    rightangleenhance: true,
    roundcoords: 1,
    strokewidth: 0,
    viewbox: true,
    layering: 0,
    blurradius: 0,
    blurdelta: 20,
    // Yol yazımı için gerekenler (kütüphane bunları yalnızca izlemede varsayılanla doldurur).
    scale: 1,
    linefilter: false,
    desc: false,
    lcpr: 0,
    qcpr: 0,
  };
}

/** Resmi izler ve her renk için bir yol içeren SVG üretir. */
export function traceToSvg(img: Img, o: TraceOptions): TraceResult {
  const base = tracerOptions(o, img);
  let td: { layers: { isholepath: boolean }[][]; palette: Rgba[]; width: number; height: number };
  const fills: (string | null)[] = [];
  let traced: Img = img;

  if (o.mode === 'mono') {
    const bin = binarize(img, o.threshold, o.invert);
    traced = bin;
    td = ImageTracer.imagedataToTracedata(bin, {
      ...base,
      colorsampling: 0,
      numberofcolors: 2,
      colorquantcycles: 1,
      pal: [{ r: 0, g: 0, b: 0, a: 0 }, { r: 0, g: 0, b: 0, a: 255 }],
    });
    td.palette.forEach((p) => fills.push(p.a >= 128 ? o.color : null));
  } else {
    td = ImageTracer.imagedataToTracedata(img, {
      ...base,
      colorsampling: 2,
      // Fazla küme: JPG gürültüsü ve zemin tonları kümeleri harcamasın; sonra yakın renkler birleşir.
      numberofcolors: Math.min(36, Math.max(2, Math.round(o.colors)) * 2 + 4),
      colorquantcycles: 3,
      mincolorratio: 0,
      blurradius: 1,
    });
    const bg = borderColor(img);
    td.palette.forEach((p) => {
      const hidden = p.a < 128 || (o.removeBg && bg.a >= 128 && dist(p, bg) < 60);
      fills.push(hidden ? null : hex(p));
    });
  }

  // Neredeyse aynı tonlar (ör. #fefefe ve #ffffff) tek şekilde birleşir: renk başına bir şekil.
  const groups: { fill: string; rgb: Rgba; ds: string[]; area: number }[] = [];
  const toRgb = (h: string): Rgba => ({ r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16), a: 255 });
  const counts = pixelCounts(traced, td.palette);
  td.layers.forEach((layer, l) => {
    const fill = fills[l];
    if (!fill) return;
    const ds: string[] = [];
    const area = counts[l] ?? 0;
    layer.forEach((path, p) => {
      if (path.isholepath) return;
      const str: string = ImageTracer.svgpathstring(td, l, p, base);
      const m = / d="([^"]*)"/.exec(str);
      if (m && m[1].trim()) ds.push(m[1].trim());
    });
    if (!ds.length) return;
    const rgb = toRgb(fill);
    const g = groups.find((x) => dist(x.rgb, rgb) < 30);
    if (g) {
      g.ds.push(...ds);
      // Grubun rengi, daha büyük parçanın rengi olsun.
      if (area > g.area) { g.fill = fill; g.rgb = rgb; }
      g.area += area;
    } else groups.push({ fill, rgb, ds, area });
  });
  // Çok renk modunda istenen renk sayısına in: en küçük grup, rengi en yakın gruba katılır.
  // Ayrıca resmin %0,6'sından küçük renkler (kenar yumuşatma artıkları) ayrı şekil olmaz.
  const limit = o.mode === 'color' ? Math.max(1, Math.round(o.colors)) : 1;
  const tiny = traced.width * traced.height * 0.006;
  const smallest = () => groups.reduce((m, g) => (g.area < m.area ? g : m), groups[0]);
  while (groups.length > 1 && (groups.length > limit || smallest().area < tiny)) {
    groups.sort((x, y) => x.area - y.area);
    const small = groups.shift()!;
    let near = groups[0];
    for (const g of groups) if (dist(g.rgb, small.rgb) < dist(near.rgb, small.rgb)) near = g;
    near.ds.push(...small.ds);
    near.area += small.area;
  }
  const shapes = groups.length;
  const parts = groups.reduce((n, g) => n + g.ds.length, 0);
  const body = groups.map((g) => `<path fill="${g.fill}" d="${g.ds.join(' ')}"/>`).join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${td.width} ${td.height}" width="${td.width}" height="${td.height}">${body}</svg>`;
  return { svg, shapes, parts };
}
