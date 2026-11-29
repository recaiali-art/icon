/// <reference lib="webworker" />
// Vektöre çevirme arka planda çalışır: büyük resimlerde bile arayüz donmaz.
import { traceToSvg, type Img, type TraceOptions } from './vectorize-core';

self.onmessage = (e: MessageEvent<{ id: number; img: Img; opts: TraceOptions }>) => {
  const { id, img, opts } = e.data;
  try {
    (self as unknown as Worker).postMessage({ id, ...traceToSvg(img, opts) });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: (err as Error)?.message || String(err) });
  }
};
