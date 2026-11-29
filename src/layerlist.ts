/**
 * Katmanlar listesinin dokunmatik hesapları: sürükleyip bırakma yeri ve sola kaydırma.
 * Arayüzden ayrı tutulur ki testle doğrulanabilsin.
 */

/** Sola kaydırınca açılan Çoğalt + Sil düğmelerinin toplam genişliği (px). */
export const SWIPE_WIDTH = 160;

/**
 * Parmağın y konumuna göre, sürüklenen satırın listede (üstten sayarak) kaçıncı sıraya
 * gireceği. `mids`, sürüklenen satır hariç diğer satırların dikey ortaları, yukarıdan aşağı.
 */
export function dropSlot(mids: number[], y: number): number {
  let slot = 0;
  while (slot < mids.length && y > mids[slot]) slot++;
  return slot;
}

/**
 * Liste en üstteki katmanı önce gösterir; düzenleyici ise alttan sayar.
 * `others` sürüklenen hariç katman sayısıdır. Sonuç Editor.moveItem'in beklediği sıradır.
 */
export function slotToStackIndex(slot: number, others: number): number {
  return Math.max(0, Math.min(others, others - slot));
}

/** Kaydırma sırasında satırın kayma miktarı: yalnızca sola, en çok düğmeler kadar (biraz esneyerek). */
export function swipeOffset(dx: number, wasOpen: boolean): number {
  const x = (wasOpen ? -SWIPE_WIDTH : 0) + dx;
  if (x > 0) return 0;
  if (x < -SWIPE_WIDTH) return -SWIPE_WIDTH - Math.min(24, (-SWIPE_WIDTH - x) / 4);
  return x;
}

/** Parmak kalkınca: düğmelerin yarısından fazlası göründüyse açık kalır. */
export function swipeSettles(offset: number): boolean {
  return offset < -SWIPE_WIDTH / 2;
}
