import { describe, expect, it } from 'vitest';
import { dropSlot, slotToStackIndex, SWIPE_WIDTH, swipeOffset, swipeSettles } from '../src/layerlist';

describe('Katmanları sürükleyerek sıralama', () => {
  const mids = [30, 94, 158]; // üç satırın ortası, yukarıdan aşağı
  it('parmağın yerine göre doğru sıraya bırakır', () => {
    expect(dropSlot(mids, 0)).toBe(0);
    expect(dropSlot(mids, 60)).toBe(1);
    expect(dropSlot(mids, 120)).toBe(2);
    expect(dropSlot(mids, 500)).toBe(3);
  });
  it('listenin tepesi yığının en üstü demektir', () => {
    // 3 diğer katman: en üste bırakmak = yığında 3. sıra, en alta = 0.
    expect(slotToStackIndex(0, 3)).toBe(3);
    expect(slotToStackIndex(3, 3)).toBe(0);
    expect(slotToStackIndex(9, 3)).toBe(0);
  });
});

describe('Katmanı sola kaydırma', () => {
  it('yalnızca sola kayar ve düğmeler kadar açılır', () => {
    expect(swipeOffset(40, false)).toBe(0);
    expect(swipeOffset(-80, false)).toBe(-80);
    expect(swipeOffset(-400, false)).toBeGreaterThanOrEqual(-SWIPE_WIDTH - 24);
    expect(swipeOffset(60, true)).toBe(-SWIPE_WIDTH + 60);
  });
  it('yarıdan fazla açıldıysa açık kalır', () => {
    expect(swipeSettles(-SWIPE_WIDTH / 2 - 1)).toBe(true);
    expect(swipeSettles(-30)).toBe(false);
  });
});
