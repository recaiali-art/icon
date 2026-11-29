/** Vektöre çevirme: resmi yükler, küçültür ve arka plandaki işçiye (worker) gönderir. */
import type { Img, TraceOptions, TraceResult } from './vectorize-core';

/** İzleme için en uzun kenar: daha büyüğü yavaşlatır, ikon için ayrıntı kazandırmaz. */
export const MAX_SIDE = 512;

/** Resim dosyasını (ya da data URL'i) izlemeye hazır piksellere çevirir. */
export async function loadPixels(src: Blob | string, maxSide = MAX_SIDE): Promise<{ img: Img; preview: string }> {
  const blob = typeof src === 'string' ? await (await fetch(src)).blob() : src;
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const data = ctx.getImageData(0, 0, w, h).data;
  return { img: { width: w, height: h, data }, preview: c.toDataURL('image/png') };
}

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, { res: (r: TraceResult) => void; rej: (e: Error) => void }>();

function getWorker(): Worker | null {
  if (worker) return worker;
  try {
    worker = new Worker(new URL('./vectorize-worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ id: number; error?: string } & TraceResult>) => {
      const p = pending.get(e.data.id);
      if (!p) return;
      pending.delete(e.data.id);
      if (e.data.error) p.rej(new Error(e.data.error));
      else p.res(e.data);
    };
    worker.onerror = () => {
      for (const p of pending.values()) p.rej(new Error('Vektöre çevirme başarısız.'));
      pending.clear();
      worker?.terminate();
      worker = null;
    };
    return worker;
  } catch {
    return null;
  }
}

/** Resmi izler. İşçi kullanılamazsa (eski tarayıcı) aynı işi bu sayfada yapar. */
export async function trace(img: Img, opts: TraceOptions): Promise<TraceResult> {
  const w = getWorker();
  if (!w) {
    const { traceToSvg } = await import('./vectorize-core');
    return traceToSvg(img, opts);
  }
  const id = ++seq;
  return new Promise<TraceResult>((res, rej) => {
    pending.set(id, { res, rej });
    w.postMessage({ id, img: { width: img.width, height: img.height, data: img.data.slice() }, opts });
  });
}
