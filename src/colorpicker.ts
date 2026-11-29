// İCON renk seçici: tarayıcının/telefonun kendi renk penceresi yerine.
// Uygulamadaki her <input type="color"> buna bağlanır; seçilen renk ikonda anında görünür,
// "Vazgeç" eski rengi geri koyar, "Tamam" kaydeder.

export type Hsv = { h: number; s: number; v: number };

const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));

export function normHex(v: string): string | null {
  const m = v.trim().replace(/^#?/, '').toLowerCase();
  if (/^[0-9a-f]{6}$/.test(m)) return `#${m}`;
  if (/^[0-9a-f]{3}$/.test(m)) return `#${m[0]}${m[0]}${m[1]}${m[1]}${m[2]}${m[2]}`;
  return null;
}

export function hexToHsv(hex: string): Hsv {
  const h6 = normHex(hex) ?? '#000000';
  const r = parseInt(h6.slice(1, 3), 16) / 255;
  const g = parseInt(h6.slice(3, 5), 16) / 255;
  const b = parseInt(h6.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

export function hsvToHex({ h, s, v }: Hsv): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return '#' + [f(5), f(3), f(1)].map((x) => Math.round(clamp(x) * 255).toString(16).padStart(2, '0')).join('');
}

/** Bir SVG metnindeki renkleri, en çok kullanılandan başlayarak verir. */
export function colorsInSvg(svg: string, max = 10): string[] {
  const count = new Map<string, number>();
  for (const m of svg.matchAll(/#[0-9a-fA-F]{6}\b/g)) {
    const c = m[0].toLowerCase();
    count.set(c, (count.get(c) ?? 0) + 1);
  }
  return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map(([c]) => c);
}

/** Son kullanılanlar listesine bir renk ekler (en yeni başta, tekrarsız). */
export function pushRecent(list: string[], c: string, max = 12): string[] {
  return [c, ...list.filter((x) => x !== c)].slice(0, max);
}

export const PRESET_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e', '#14b8a6', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899',
  '#991b1b', '#9a3412', '#92400e', '#854d0e', '#3f6212', '#166534', '#115e59', '#155e75', '#1e40af', '#3730a3', '#5b21b6', '#9d174d',
  '#ffffff', '#e5e5e5', '#a3a3a3', '#737373', '#404040', '#262626', '#171717', '#000000',
];

const RECENT_KEY = 'icon:recent-colors';
function loadRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string' && normHex(x)) : [];
  } catch {
    return [];
  }
}
function saveRecent(list: string[]) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch { /* özel pencere vb. */ }
}

type Sources = { iconColors: () => string[]; palette: () => { name: string; colors: string[] }; openPalettes: () => void };

declare global {
  interface Window { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } }
}

/** Uygulamadaki tüm renk kutularını yeni seçiciye bağlar. */
export function initColorPicker(src: Sources) {
  const el = document.createElement('div');
  el.className = 'cp';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Renk seçici');
  el.innerHTML = `
    <div class="cp-grip"><span></span></div>
    <header class="cp-head">
      <div><b class="cp-title">Renk</b><small>Değişiklik ikonda hemen görünür</small></div>
      <button type="button" class="btn cp-cancel">Vazgeç</button>
      <button type="button" class="btn primary cp-ok">Tamam</button>
    </header>
    <div class="cp-body">
      <div class="cp-left">
        <div class="cp-sv" tabindex="0" aria-label="Açıklık ve doygunluk"><span class="cp-knob"></span></div>
        <div class="cp-label">Ton</div>
        <div class="cp-hue" tabindex="0" aria-label="Ton"><span class="cp-knob"></span></div>
        <div class="cp-row">
          <div class="cp-compare" title="Önceki ve yeni renk"><span class="cp-old"></span><span class="cp-new"></span></div>
          <label class="cp-hex"><span>#</span><input spellcheck="false" maxlength="7" aria-label="Renk kodu" /></label>
          <button type="button" class="cp-drop" title="Ekrandan renk al" aria-label="Ekrandan renk al" hidden><svg viewBox="0 0 24 24"><path d="M14.5 4.5l5 5M17 2.5l4.5 4.5-3 3-4.5-4.5zM14 8l-9 9v3h3l9-9"/></svg></button>
        </div>
      </div>
      <div class="cp-right">
        <section class="cp-set cp-icon"><h3>Bu ikonda</h3><div class="cp-sws"></div></section>
        <section class="cp-set cp-pal"><h3><span class="cp-pal-name">Palet</span> <button type="button" class="cp-link">değiştir</button></h3><div class="cp-sws"></div></section>
        <section class="cp-set cp-recent"><h3>Son kullanılanlar</h3><div class="cp-sws"></div></section>
      </div>
    </div>
    <section class="cp-set cp-preset"><h3>Hazır renkler</h3><div class="cp-sws"></div></section>`;
  document.body.appendChild(el);

  const $ = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!;
  const sv = $('.cp-sv');
  const hue = $('.cp-hue');
  const hexIn = $<HTMLInputElement>('.cp-hex input');
  const drop = $<HTMLButtonElement>('.cp-drop');
  drop.hidden = !window.EyeDropper || matchMedia('(hover: none)').matches;

  let target: HTMLInputElement | null = null;
  let original = '#000000';
  let hsv: Hsv = { h: 0, s: 0, v: 0 };
  let recent = loadRecent();

  const sw = (c: string) => `<button type="button" class="sw" data-c="${c}" style="--c:${c}" title="${c}" aria-label="${c}"></button>`;

  const paint = (fromHex = false) => {
    const hex = hsvToHex(hsv);
    sv.style.setProperty('--hue', `hsl(${Math.round(hsv.h)} 100% 50%)`);
    const k1 = sv.querySelector<HTMLElement>('.cp-knob')!;
    k1.style.left = `${hsv.s * 100}%`;
    k1.style.top = `${(1 - hsv.v) * 100}%`;
    k1.style.background = hex;
    const k2 = hue.querySelector<HTMLElement>('.cp-knob')!;
    k2.style.left = `${(hsv.h / 360) * 100}%`;
    k2.style.background = `hsl(${Math.round(hsv.h)} 100% 50%)`;
    $('.cp-new').style.background = hex;
    if (!fromHex && document.activeElement !== hexIn) hexIn.value = hex.slice(1).toUpperCase();
    el.querySelectorAll<HTMLElement>('.sw').forEach((b) => b.classList.toggle('on', b.dataset.c === hex));
  };

  /** Rengi hedef kutuya yazar; uygulama kendi "input" dinleyicisiyle ikonu günceller. */
  const send = (final: boolean) => {
    if (!target) return;
    target.value = hsvToHex(hsv);
    target.dispatchEvent(new Event('input', { bubbles: true }));
    if (final) target.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const setHex = (hex: string, final = false) => {
    hsv = hexToHsv(hex);
    paint();
    send(final);
  };

  const fillSets = () => {
    const icon = src.iconColors();
    $('.cp-icon').hidden = !icon.length;
    $('.cp-icon .cp-sws').innerHTML = icon.map(sw).join('');
    const p = src.palette();
    $('.cp-pal-name').textContent = `Palet · ${p.name}`;
    $('.cp-pal .cp-sws').innerHTML = p.colors.map(sw).join('');
    $('.cp-recent').hidden = !recent.length;
    $('.cp-recent .cp-sws').innerHTML = recent.map(sw).join('');
    $('.cp-preset .cp-sws').innerHTML = PRESET_COLORS.map(sw).join('');
  };

  const title = (input: HTMLInputElement) => {
    const own = input.getAttribute('aria-label') || input.title;
    if (own) return own;
    const h = input.closest('section, .fx-row, form')?.querySelector('h2, h3, b, legend, span');
    const t = h?.childNodes[0]?.textContent?.trim();
    return t ? `${t} rengi` : 'Renk';
  };

  const place = () => {
    if (!target) return;
    const sheet = matchMedia('(max-width: 900px)').matches;
    el.classList.toggle('sheet', sheet);
    if (sheet) { el.style.left = el.style.top = ''; return; }
    const r = target.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const left = clamp(r.left - w - 12, 8, innerWidth - w - 8);
    const top = clamp(r.top - h / 2, 8, innerHeight - h - 8);
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  };

  const open = (input: HTMLInputElement) => {
    target = input;
    // Açık bir pencerenin içindeyse seçici o pencereye taşınır; yoksa pencere onu tıklanamaz yapar.
    const host = input.closest('dialog') ?? document.body;
    if (el.parentElement !== host) host.appendChild(el);
    original = normHex(input.value) ?? '#000000';
    $('.cp-old').style.background = original;
    $('.cp-title').textContent = title(input);
    fillSets();
    hsv = hexToHsv(original);
    el.hidden = false;
    paint();
    place();
  };
  const close = (keep: boolean) => {
    if (!target) return;
    if (keep) {
      const hex = hsvToHex(hsv);
      if (hex !== original) {
        send(true);
        recent = pushRecent(recent, hex);
        saveRecent(recent);
      }
    } else if (hsvToHex(hsv) !== original) {
      setHex(original, true);
    }
    target = null;
    el.hidden = true;
  };

  // Tüm renk kutuları: telefonun kendi penceresi yerine bu seçici açılır.
  document.addEventListener('click', (e) => {
    const input = (e.target as HTMLElement).closest?.('input[type=color]') as HTMLInputElement | null;
    if (!input || input.disabled) return;
    e.preventDefault();
    if (target === input) { close(true); return; }
    if (target) close(true);
    open(input);
  }, true);
  document.addEventListener('pointerdown', (e) => {
    if (!target) return;
    const t = e.target as HTMLElement;
    if (el.contains(t) || t.closest('input[type=color]')) return;
    close(true);
  }, true);
  window.addEventListener('keydown', (e) => { if (target && e.key === 'Escape') { e.stopPropagation(); close(false); } }, true);
  window.addEventListener('resize', () => place());

  const drag = (area: HTMLElement, move: (x: number, y: number) => void) => {
    area.style.touchAction = 'none';
    const at = (e: PointerEvent) => {
      const r = area.getBoundingClientRect();
      move(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height));
    };
    area.addEventListener('pointerdown', (e) => {
      area.setPointerCapture(e.pointerId);
      at(e);
      paint();
      send(false);
    });
    area.addEventListener('pointermove', (e) => {
      if (!area.hasPointerCapture(e.pointerId)) return;
      at(e);
      paint();
      send(false);
    });
  };
  drag(sv, (x, y) => { hsv = { ...hsv, s: x, v: 1 - y }; });
  drag(hue, (x) => { hsv = { ...hsv, h: Math.min(359.9, x * 360) }; });
  const keys = (area: HTMLElement, f: (dx: number, dy: number) => void) =>
    area.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d) return;
      e.preventDefault();
      f(d[0], d[1]);
      paint();
      send(false);
    });
  keys(sv, (dx, dy) => { hsv = { ...hsv, s: clamp(hsv.s + dx * 0.02), v: clamp(hsv.v - dy * 0.02) }; });
  keys(hue, (dx) => { hsv = { ...hsv, h: (hsv.h + dx * 3 + 360) % 360 }; });

  hexIn.addEventListener('input', () => {
    const v = normHex(hexIn.value);
    if (v && hexIn.value.replace('#', '').length === 6) { hsv = hexToHsv(v); paint(true); send(false); }
  });
  hexIn.addEventListener('change', () => { const v = normHex(hexIn.value); if (v) setHex(v); else paint(); });

  el.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.c) setHex(b.dataset.c);
    else if (b.classList.contains('cp-ok')) close(true);
    else if (b.classList.contains('cp-cancel')) close(false);
    else if (b.classList.contains('cp-link')) { close(true); src.openPalettes(); }
    else if (b === drop && window.EyeDropper) {
      new window.EyeDropper().open().then((r) => setHex(r.sRGBHex)).catch(() => {});
    }
  });

  return { close: () => close(true), isOpen: () => !!target };
}
