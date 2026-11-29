import './style.css';
import paper from 'paper/dist/paper-core';
import { Editor, isArrowGroup, isLineItem, isLive, isText, readFill, type Align, type BooleanOp, type Effects, type Fill, type ToolName } from './editor';
import { PRESETS as SHAPE_PRESETS, presetPath, SHAPE_NAMES, type ArrowStyle, type CapStyle, type DashStyle, type EllipseMode, type JoinStyle, type LiveShape, type PresetId } from './shapes';
import { buildZip, parseSizes, slug } from './export';
import { TEMPLATES, type Template } from './templates';
import { buildMessages, chat, EXAMPLES, extractSvg, isReady, listModels, loadSettings, PROVIDERS, sanitizeSvg, saveSettings, suggestModel, type AiSettings } from './ai';
import { CATEGORIES, loadCatalog, loadWeight, searchIcons, WEIGHTS, withColor, type IconMeta, type IconWeight } from './iconlib';
import { drawAdaptive, drawFull, loadImages, type IconImages } from './render';
import { deviceHtml, type DeviceView, type PreviewImages } from './devices';
import { hydrateIcons, icon } from './icons';
import { trLabel } from './tr-names';
import { BLANK, createProject, currentProject, deleteProject, duplicateProject, freeName, listProjects, parseProjectFile, projectFile, projectMeta, readProject, renameProject, saveProject, setCurrentProject } from './projects';
import { addFiles, createSet, deleteItems, deleteSet, filterItems, listItems, listSets, moveItems, recolor, renameSet, setFile, type IconSet, type LibItem } from './library';
import { loadPixels, trace } from './vectorize';
import { DEFAULTS as VEC_DEFAULTS, type Img, type TraceOptions, type TraceResult } from './vectorize-core';
import { activePalette, addColor, BG_GRADIENTS, copyPalette, createPalette, deletePalette, generatePalette, HARMONIES, isPreset, listPalettes, MAX_COLORS, onPalettesChange, PRESETS, removeColor, renamePalette, savePalette, setActivePalette, type Harmony } from './palettes';
import { colorsInSvg, initColorPicker } from './colorpicker';
import { dropSlot, slotToStackIndex, SWIPE_WIDTH, swipeOffset, swipeSettles } from './layerlist';
import { addCustomFont, allFonts, FONT_CATEGORIES, fontInfo, loadFont, nearestWeight, removeCustomFont, restoreCustomFonts, WEIGHT_NAMES, type FontCategory, type TextSpec } from './text';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const TOOLS: { id: ToolName; label: string; short: string; key: string; desc: string; hint: string }[] = [
  { id: 'select', label: 'Seç', short: 'Seç', key: 'V', desc: 'Şekilleri seç, taşı ve boyutlandır.', hint: 'Seçmek için tıkla, eklemek için Shift. Boyutlandırmak için tutamaçları sürükle. Noktalarını düzenlemek için şekle çift tıkla.' },
  { id: 'node', label: 'Nokta düzenle', short: 'Nokta', key: 'A', desc: 'Şekli değiştirmek için nokta ve eğrileri sürükle.', hint: 'Noktaları ve tutamaçları sürükle. Nokta eklemek için kenara tıkla. Eğri/köşe için noktaya çift tıkla. Delete noktaları siler.' },
  { id: 'rect', label: 'Dikdörtgen', short: 'Kare', key: 'R', desc: 'Kare ve dikdörtgen çiz.', hint: 'Çizmek için sürükle. Kare için Shift, merkezden için Alt. Köşe yuvarlaklığını Şekil araçları’ndan ayarla.' },
  { id: 'ellipse', label: 'Elips', short: 'Daire', key: 'O', desc: 'Daire ve oval çiz.', hint: 'Çizmek için sürükle. Daire için Shift, merkezden için Alt.' },
  { id: 'polygon', label: 'Çokgen', short: 'Çokgen', key: 'Y', desc: 'Üçgen, altıgen ve daha fazlasını çiz.', hint: 'Merkezden dışa doğru sürükle. Kenar sayısını Şekil araçları’ndan ayarla.' },
  { id: 'star', label: 'Yıldız', short: 'Yıldız', key: 'S', desc: 'İstediğin sayıda uçlu yıldız çiz.', hint: 'Merkezden dışa doğru sürükle. Uç sayısını Şekil araçları’ndan ayarla.' },
  { id: 'preset', label: 'Hazır şekil', short: 'Şekil', key: 'H', desc: 'Kalp, ok, balon, damla, hilal ve diğerleri.', hint: 'Çizmek için sürükle. Kare için Shift. Hangi şeklin çizileceğini Şekil bölümünden seç.' },
  { id: 'line', label: 'Çizgi', short: 'Çizgi', key: 'L', desc: 'Düz çizgi çiz.', hint: 'Çizmek için sürükle. Shift 45°’ye yapıştırır. Rengi, kalınlığı, stili ve ok başını Kontur bölümünden ayarla.' },
  { id: 'pen', label: 'Kalem', short: 'Kalem', key: 'P', desc: 'Kendi şeklini nokta nokta çiz.', hint: 'Köşe için tıkla, eğri için sürükle. Kapatmak için ilk noktaya tıkla, bitirmek için Enter.' },
  { id: 'text', label: 'Metin', short: 'Yazı', key: 'T', desc: 'Gerçek yazı tipleriyle yaz.', hint: 'Yazmak için tıkla. Enter bitirir, Shift+Enter satır ekler, Esc vazgeçer. Düzenlemek için metne çift tıkla.' },
];

const canvas = $<HTMLCanvasElement>('canvas');
const editor = new Editor(canvas);

hydrateIcons();

// ---------------------------------------------------------------- toast

let toastTimer = 0;
/** Shows any thrown error as a toast and logs it. */
function showError(err: unknown) {
  console.error(err);
  toast((err as Error)?.message || 'Bir şeyler ters gitti.');
}

function toast(msg: string) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.classList.remove('show'), 2600);
}

// ---------------------------------------------------------------- tools rail

const toolsEl = $('tools');
toolsEl.innerHTML = TOOLS.map(
  (t) =>
    `<button data-tool="${t.id}" aria-label="${t.label}: ${t.desc} Kısayol ${t.key}">${icon(t.id)}<span class="tl" aria-hidden="true">${t.short}</span><kbd>${t.key}</kbd>` +
    `<span class="tool-tip" aria-hidden="true"><b>${t.label}</b><kbd>${t.key}</kbd><small>${t.desc}</small></span></button>`,
).join('');
// Şeridin altı: Projeler, Kitaplık, Yardım ve Ayarlar (üst çubuktaki düğmelerin kısayolları).
const RAIL_FOOT = [
  { proxy: 'brand-btn', icon: 'folder', short: 'Projeler', label: 'Projelerim', desc: 'Kaydettiğin ikonları aç, çoğalt ya da sil.' },
  { proxy: 'rail-lib', icon: 'myLib', short: 'Kitaplık', label: 'Kitaplığım', desc: 'Kendi yüklediğin ikonlar ve setler.' },
  { proxy: 'help', icon: 'help', short: 'Yardım', label: 'Yardım ve kısayollar', desc: 'İCON nasıl çalışır.' },
  { proxy: 'settings-btn', icon: 'gear', short: 'Ayarlar', label: 'Ayarlar', desc: 'Güncelleme, depolama, hakkında.' },
];
toolsEl.insertAdjacentHTML(
  'beforeend',
  `<div class="rail-foot">${RAIL_FOOT.map(
    (f) =>
      `<button type="button" data-rail="${f.proxy}" aria-label="${f.label}">${icon(f.icon)}<span class="tl" aria-hidden="true">${f.short}</span>` +
      `<span class="tool-tip" aria-hidden="true"><b>${f.label}</b><small>${f.desc}</small></span></button>`,
  ).join('')}</div>`,
);
toolsEl.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-tool]');
  if (b) editor.setTool(b.dataset.tool as ToolName);
  const r = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-rail]')?.dataset.rail;
  if (r === 'rail-lib') openMyLibrary();
  else if (r) document.getElementById(r)?.click();
});

function syncTool() {
  toolsEl.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === editor.tool));
  $('hint').textContent = TOOLS.find((t) => t.id === editor.tool)?.hint ?? '';
}

// ---------------------------------------------------------------- fill control

/** Yön düğmeleri: açı, 1. renkten 2. renge doğru. Ortada renkleri ters çevirme. */
const DIRS: ({ a: number; s: string; t: string } | null)[] = [
  { a: 225, s: '↖', t: 'Sağ alttan sol üste' }, { a: 270, s: '↑', t: 'Aşağıdan yukarı' }, { a: 315, s: '↗', t: 'Sol alttan sağ üste' },
  { a: 180, s: '←', t: 'Sağdan sola' }, null, { a: 0, s: '→', t: 'Soldan sağa' },
  { a: 135, s: '↙', t: 'Sağ üstten sol alta' }, { a: 90, s: '↓', t: 'Yukarıdan aşağı' }, { a: 45, s: '↘', t: 'Sol üstten sağ alta' },
];

function fillControl(root: HTMLElement, onInput: (f: Fill, final: boolean) => void) {
  root.className = 'fill';
  root.innerHTML = `
    <div class="seg seg4">
      <button data-v="none">Yok</button><button data-v="solid">Düz</button><button data-v="linear" title="Doğrusal geçiş">Doğrusal</button><button data-v="radial" title="Merkezden kenara dairesel geçiş">Dairesel</button>
    </div>
    <div class="row c1"><span class="color"><input type="color"><input class="hex" spellcheck="false" maxlength="7"></span></div>
    <div class="row c2"><span class="color"><input type="color"><input class="hex" spellcheck="false" maxlength="7"></span>
      <label class="num small" title="Geçiş açısı"><span>∠</span><input class="angle" type="number" step="15"></label></div>
    <div class="dir-row">
      <div class="dir-pad" title="Geçişin yönü: 1. renkten 2. renge">
        ${DIRS.map((d) => (d ? `<button type="button" data-a="${d.a}" title="${d.t}">${d.s}</button>` : '<button type="button" class="swap" title="Renkleri ters çevir">⇅</button>')).join('')}
      </div>
      <span class="muted small dir-help">1. renk başlangıç, 2. renk bitiş.</span>
      <button type="button" class="btn small swap-only" title="Renkleri ters çevir">⇅ Renkleri ters çevir</button>
    </div>
    <div class="pal-strip"></div>`;
  let f: Fill = { type: 'solid', color: '#ffffff', color2: '#000000', angle: 90 };
  const [c1, c2] = [root.querySelector<HTMLElement>('.c1')!, root.querySelector<HTMLElement>('.c2')!];
  const angle = root.querySelector<HTMLInputElement>('.angle')!;

  const render = () => {
    root.querySelectorAll<HTMLButtonElement>('.seg button').forEach((b) => b.classList.toggle('on', b.dataset.v === f.type));
    c1.hidden = f.type === 'none';
    c2.hidden = f.type !== 'linear' && f.type !== 'radial';
    angle.closest('label')!.hidden = f.type !== 'linear';
    root.querySelector<HTMLElement>('.dir-row')!.hidden = f.type !== 'linear' && f.type !== 'radial';
    root.querySelector<HTMLElement>('.dir-pad')!.hidden = f.type !== 'linear';
    root.querySelector<HTMLElement>('.dir-help')!.hidden = f.type !== 'linear';
    root.querySelector<HTMLElement>('.swap-only')!.hidden = f.type !== 'radial';
    const a = ((Math.round(f.angle) % 360) + 360) % 360;
    root.querySelectorAll<HTMLButtonElement>('.dir-pad [data-a]').forEach((b) => b.classList.toggle('on', Number(b.dataset.a) === a));
    for (const [row, val] of [[c1, f.color], [c2, f.color2]] as const) {
      row.querySelector<HTMLInputElement>('input[type=color]')!.value = val;
      row.querySelector<HTMLInputElement>('.hex')!.value = val;
    }
    angle.value = String(f.angle);
  };
  const emit = (final: boolean) => { render(); onInput({ ...f }, final); };

  root.querySelectorAll<HTMLButtonElement>('.seg button').forEach((b) =>
    b.addEventListener('click', () => { f.type = b.dataset.v as Fill['type']; emit(true); }),
  );
  for (const [row, key] of [[c1, 'color'], [c2, 'color2']] as const) {
    const picker = row.querySelector<HTMLInputElement>('input[type=color]')!;
    const hexIn = row.querySelector<HTMLInputElement>('.hex')!;
    picker.addEventListener('input', () => { f[key] = picker.value; emit(false); });
    picker.addEventListener('change', () => { f[key] = picker.value; emit(true); });
    hexIn.addEventListener('change', () => {
      const v = hexIn.value.trim().replace(/^#?/, '#');
      if (/^#[0-9a-f]{6}$/i.test(v)) { f[key] = v.toLowerCase(); emit(true); } else render();
    });
  }
  angle.addEventListener('change', () => { f.angle = Number(angle.value) || 0; emit(true); });
  root.querySelector('.dir-row')!.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.a) f.angle = Number(b.dataset.a);
    else if (b.classList.contains('swap') || b.classList.contains('swap-only')) [f.color, f.color2] = [f.color2, f.color];
    else return;
    emit(true);
  });

  // Kayıtlı palet: dokun = renk, Shift+dokun = geçişin 2. rengi, + = o anki rengi ekle.
  const strip = root.querySelector<HTMLElement>('.pal-strip')!;
  const drawStrip = () => {
    const p = activePalette();
    strip.innerHTML =
      `<button type="button" class="pal-name" title="Paletleri düzenle">${esc(p.name)}</button>` +
      p.colors.map((c) => `<button type="button" class="sw" data-c="${c}" style="--c:${c}" title="${c} (Shift: geçişin 2. rengi)"></button>`).join('') +
      (p.colors.length < MAX_COLORS && !isPreset(p.id) ? '<button type="button" class="sw add" title="O anki rengi palete ekle">+</button>' : '');
  };
  strip.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.classList.contains('pal-name')) { openPalettes(); return; }
    if (b.classList.contains('add')) {
      if (!addColor(activePalette().id, f.type === 'none' ? '#ffffff' : f.color)) toast('Bu renk palette zaten var.');
      return;
    }
    const c = b.dataset.c;
    if (!c) return;
    if (e.shiftKey && (f.type === 'linear' || f.type === 'radial')) f.color2 = c;
    else {
      if (f.type === 'none') f.type = 'solid';
      f.color = c;
    }
    emit(true);
  });
  onPalettesChange(drawStrip);
  drawStrip();

  return { set(next: Fill) { f = { ...next }; render(); } };
}

const fill = fillControl($('fill'), (f, final) => editor.setFill(f, final));

// ---------------------------------------------------------------- efektler

const FX_DEFAULTS: Required<Effects> = {
  shadow: { color: '#000000', opacity: 0.35, blur: 40, distance: 24, angle: 90 },
  inner: { color: '#000000', opacity: 0.35, blur: 24, distance: 12, angle: 90 },
  glow: { color: '#ffffff', opacity: 0.7, blur: 60 },
};
const FX_ANGLES = [
  { a: 90, t: '↓ Aşağı' }, { a: 45, t: '↘ Sağ alt' }, { a: 135, t: '↙ Sol alt' }, { a: 0, t: '→ Sağ' },
  { a: 180, t: '← Sol' }, { a: 270, t: '↑ Yukarı' }, { a: 315, t: '↗ Sağ üst' }, { a: 225, t: '↖ Sol üst' },
];
type FxKey = keyof Effects;
const FX_ROWS: { key: FxKey; label: string; hint: string; fields: { k: string; label: string; min: number; max: number; step: number; pct?: boolean }[]; dir: boolean }[] = [
  { key: 'shadow', label: 'Yumuşak gölge', hint: 'Şeklin altına derinlik verir.', dir: true, fields: [
    { k: 'opacity', label: 'Saydamlık', min: 0.05, max: 1, step: 0.05, pct: true },
    { k: 'blur', label: 'Yumuşaklık', min: 0, max: 160, step: 2 },
    { k: 'distance', label: 'Uzaklık', min: 0, max: 120, step: 2 },
  ] },
  { key: 'inner', label: 'İç gölge', hint: 'Kabartma ya da çukur hissi.', dir: true, fields: [
    { k: 'opacity', label: 'Saydamlık', min: 0.05, max: 1, step: 0.05, pct: true },
    { k: 'blur', label: 'Yumuşaklık', min: 0, max: 120, step: 2 },
    { k: 'distance', label: 'Uzaklık', min: 0, max: 80, step: 2 },
  ] },
  { key: 'glow', label: 'Parlama', hint: 'Koyu zeminde yumuşak ışık.', dir: false, fields: [
    { k: 'opacity', label: 'Saydamlık', min: 0.05, max: 1, step: 0.05, pct: true },
    { k: 'blur', label: 'Boyut', min: 4, max: 200, step: 2 },
  ] },
];

const fxRoot = $('fx');
fxRoot.innerHTML =
  FX_ROWS.map((r) => `
    <div class="fx-row" data-fx="${r.key}">
      <label class="check fx-toggle" title="${r.hint}"><input type="checkbox" data-on><span>${r.label}</span></label>
      <div class="fx-opts" hidden>
        <div class="row"><span class="color"><input type="color" data-k="color"><input class="hex" data-k="hex" spellcheck="false" maxlength="7"></span>
        ${r.dir ? `<select class="select fx-dir" data-k="angle" aria-label="Yön">${FX_ANGLES.map((d) => `<option value="${d.a}">${d.t}</option>`).join('')}</select>` : ''}</div>
        ${r.fields.map((f) => `<label class="vec-range"><span>${f.label}</span><input type="range" data-k="${f.k}" min="${f.min}" max="${f.max}" step="${f.step}"><output data-o="${f.k}"></output></label>`).join('')}
      </div>
    </div>`).join('') +
  `<div class="fx-shapes">
    <h3>Şekil olarak ekle</h3>
    <div class="row wrap">
      <button type="button" class="btn small" id="fx-long" title="Şeklin arkasına 45° uzanan düz gölge (flat tarz)">Uzun gölge</button>
      <button type="button" class="btn small" id="fx-gloss" title="Şeklin üst yarısına yarı saydam cam parıltısı">Parlak vurgu</button>
    </div>
    <label class="vec-range"><span>Uzun gölge uzunluğu</span><input type="range" id="fx-long-len" min="100" max="1200" step="20" value="600"><output id="fx-long-len-val">600</output></label>
    <select class="select" id="fx-long-dir" aria-label="Uzun gölge yönü">${FX_ANGLES.map((d) => `<option value="${d.a}"${d.a === 45 ? ' selected' : ''}>${d.t}</option>`).join('')}</select>
    <p class="muted small">Bu ikisi ayrı, düzenlenebilir şekiller olarak eklenir; rengini ve saydamlığını değiştirebilir ya da silebilirsin.</p>
  </div>`;

let fxState: Effects = {};
function syncEffects() {
  const n = editor.selection.length;
  $('fx-empty').hidden = n > 0;
  fxRoot.hidden = n === 0;
  if (!n) return;
  fxState = editor.readEffects();
  for (const row of FX_ROWS) {
    const el = fxRoot.querySelector<HTMLElement>(`[data-fx="${row.key}"]`)!;
    const cur = fxState[row.key] as Record<string, number | string> | undefined;
    const vals = (cur ?? FX_DEFAULTS[row.key]) as Record<string, number | string>;
    el.querySelector<HTMLInputElement>('[data-on]')!.checked = !!cur;
    el.querySelector<HTMLElement>('.fx-opts')!.hidden = !cur;
    el.querySelector<HTMLInputElement>('[data-k="color"]')!.value = String(vals.color);
    el.querySelector<HTMLInputElement>('[data-k="hex"]')!.value = String(vals.color).toUpperCase();
    const dir = el.querySelector<HTMLSelectElement>('[data-k="angle"]');
    if (dir) dir.value = String(vals.angle);
    for (const f of row.fields) {
      const input = el.querySelector<HTMLInputElement>(`[data-k="${f.k}"]`)!;
      if (document.activeElement !== input) input.value = String(vals[f.k]);
      el.querySelector(`[data-o="${f.k}"]`)!.textContent = f.pct ? `%${Math.round(Number(vals[f.k]) * 100)}` : String(vals[f.k]);
    }
  }
}

function fxFromUi(): Effects {
  const out: Effects = {};
  for (const row of FX_ROWS) {
    const el = fxRoot.querySelector<HTMLElement>(`[data-fx="${row.key}"]`)!;
    if (!el.querySelector<HTMLInputElement>('[data-on]')!.checked) continue;
    const v: Record<string, number | string> = { ...FX_DEFAULTS[row.key], color: el.querySelector<HTMLInputElement>('[data-k="color"]')!.value };
    const dir = el.querySelector<HTMLSelectElement>('[data-k="angle"]');
    if (dir) v.angle = Number(dir.value);
    for (const f of row.fields) v[f.k] = Number(el.querySelector<HTMLInputElement>(`[data-k="${f.k}"]`)!.value);
    (out as Record<string, unknown>)[row.key] = v;
  }
  return out;
}

fxRoot.addEventListener('input', (e) => {
  const t = e.target as HTMLElement;
  if (!t.closest('.fx-row')) return;
  if (t.matches('[data-k="hex"]')) return;
  if (t.matches('input[type=range], input[type=color]')) editor.setEffects(fxFromUi(), false);
});
fxRoot.addEventListener('change', (e) => {
  const t = e.target as HTMLInputElement;
  const row = t.closest<HTMLElement>('.fx-row');
  if (!row) return;
  if (t.matches('[data-k="hex"]')) {
    const v = t.value.trim().replace(/^#?/, '#');
    if (/^#[0-9a-f]{6}$/i.test(v)) row.querySelector<HTMLInputElement>('[data-k="color"]')!.value = v.toLowerCase();
  }
  if (t.matches('[data-on]')) row.querySelector<HTMLElement>('.fx-opts')!.hidden = !t.checked;
  editor.setEffects(fxFromUi(), true);
});
$<HTMLInputElement>('fx-long-len').addEventListener('input', (e) => { $('fx-long-len-val').textContent = (e.target as HTMLInputElement).value; });
$('fx-long').addEventListener('click', () => {
  if (!editor.selection.length) { toast('Önce bir şekil seç.'); return; }
  const n = editor.longShadow({ length: Number($<HTMLInputElement>('fx-long-len').value), angle: Number($<HTMLSelectElement>('fx-long-dir').value), color: '#000000', opacity: 0.22 });
  toast(n ? 'Uzun gölge eklendi. Rengini ve saydamlığını Katmanlar’dan seçip değiştirebilirsin.' : 'Uzun gölge için dolgulu bir şekil gerekli (çizgi ikonlarda çalışmaz).');
});
$('fx-gloss').addEventListener('click', () => {
  if (!editor.selection.length) { toast('Önce bir şekil seç.'); return; }
  const n = editor.gloss({ opacity: 0.28 });
  toast(n ? 'Parlak vurgu eklendi.' : 'Parlak vurgu için dolgulu bir şekil gerekli.');
});

const bgFill = fillControl($('bg-fill'), (f, final) => editor.setBackground({ enabled: editor.background.enabled, fill: f }, final));

// ---------------------------------------------------------------- text

const textEl = $('text-edit');
const textBlock = $('text-block');
const tFont = $<HTMLButtonElement>('t-font');
const fontPicker = $('font-picker');
const tWeight = $<HTMLSelectElement>('t-weight');
const tSize = $<HTMLInputElement>('t-size');
const tSpacing = $<HTMLInputElement>('t-spacing');
const tLine = $<HTMLInputElement>('t-line');
const tAlign = $('t-align');

/** The text being typed on the canvas, if any. */
let editing: { item: paper.CompoundPath | null; at: paper.Point; spec: TextSpec } | null = null;

function selectedText() {
  return editor.selection.filter(isText);
}

function currentTextSpec(): TextSpec {
  return editing?.spec ?? selectedText()[0]?.data.text ?? editor.newText;
}

function syncTextPanel() {
  const show = editor.tool === 'text' || !!editing || selectedText().length > 0;
  textBlock.hidden = !show;
  if (!show) return;
  const spec = currentTextSpec();
  $('text-scope').textContent = editing ? 'düzenleniyor' : selectedText().length ? 'seçim' : 'yeni metin';
  const info = fontInfo(spec.font);
  $('t-font-name').textContent = info?.name ?? 'Yazı tipi';
  showFontFace($('t-font-name'), spec.font);
  if (!fontPicker.hidden) {
    $('font-list').querySelectorAll<HTMLElement>('.font-row').forEach((r) => {
      const on = r.dataset.id === spec.font;
      r.classList.toggle('on', on);
      r.setAttribute('aria-selected', String(on));
    });
  }
  const weights = fontInfo(spec.font)?.weights ?? [400];
  const weightKey = weights.join('|');
  if (tWeight.dataset.key !== weightKey) {
    tWeight.replaceChildren(...weights.map((w) => new Option(WEIGHT_NAMES[w] ?? String(w), String(w))));
    tWeight.dataset.key = weightKey;
  }
  tWeight.value = String(nearestWeight(spec.font, spec.weight));
  tSize.value = String(spec.size);
  tSpacing.value = String(spec.spacing);
  tLine.value = String(spec.lineHeight);
  tAlign.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.classList.toggle('on', b.dataset.v === spec.align));
  $<HTMLButtonElement>('t-convert').hidden = !selectedText().length || !!editing;
}

/** Positions and styles the on-canvas editor to match the outlines it will produce. */
async function styleTextEditor() {
  if (!editing) return;
  const ed = editing;
  const { font, family } = await loadFont(ed.spec.font, ed.spec.weight);
  if (editing !== ed) return;
  const scale = paper.view.zoom * (ed.item ? Math.abs(ed.item.matrix.scaling.y) : 1);
  const px = ed.spec.size * scale;
  const asc = font.ascender / font.unitsPerEm;
  const desc = -font.descender / font.unitsPerEm;
  const lineBox = ed.spec.lineHeight * px;
  const p = paper.view.projectToView(ed.at);
  const fill = ed.item ? ed.item.data.fill : editor.newFill;
  const shift = ed.spec.align === 'center' ? '-50%' : ed.spec.align === 'right' ? '-100%' : '0';
  Object.assign(textEl.style, {
    fontFamily: `"${family}"`,
    fontWeight: String(nearestWeight(ed.spec.font, ed.spec.weight)),
    fontSize: `${px}px`,
    lineHeight: `${lineBox}px`,
    letterSpacing: `${ed.spec.spacing / 1000}em`,
    textAlign: ed.spec.align,
    color: !fill || fill.type === 'none' ? '#ffffff' : fill.color,
    left: `${p.x}px`,
    top: `${p.y - (lineBox - (asc + desc) * px) / 2 - asc * px}px`,
    transform: `translateX(${shift})`,
  });
}

async function openTextEditor(req: { item: paper.CompoundPath | null; at: paper.Point }) {
  // A click outside while typing only finishes the current text.
  if (editing) { await commitText(); return; }
  const spec: TextSpec = req.item ? { ...req.item.data.text } : { ...editor.newText, content: '' };
  const ed = { item: req.item, at: req.item ? req.item.localToGlobal(new paper.Point(0, 0)) : req.at, spec };
  editing = ed;
  editor.hideForEditing(req.item);
  editor.select([]);
  textEl.textContent = spec.content;
  try {
    await styleTextEditor();
  } catch (err) {
    if (editing === ed) cancelText();
    toast((err as Error).message);
    return;
  }
  // Another click may have finished or replaced this edit while the font loaded.
  if (editing !== ed) return;
  textEl.hidden = false;
  textEl.focus();
  const range = document.createRange();
  range.selectNodeContents(textEl);
  const sel = getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
  syncTextPanel();
}

function closeTextEditor() {
  const ed = editing;
  editing = null;
  textEl.hidden = true;
  editor.hideForEditing(null);
  return ed;
}

async function commitText() {
  const content = textEl.innerText.replace(/\n$/, '');
  const ed = closeTextEditor();
  if (!ed) return;
  if (!ed.item) editor.newText = { ...ed.spec, content: '' };
  try {
    await editor.writeText(ed.item, ed.at, { ...ed.spec, content });
  } catch (err) {
    toast((err as Error).message);
  }
  syncPanel();
}

function cancelText() {
  const ed = closeTextEditor();
  if (ed?.item) editor.select([ed.item]);
  paper.view.update();
  syncPanel();
}

textEl.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); commitText(); }
  if (e.key === 'Escape') { e.preventDefault(); cancelText(); }
});
textEl.addEventListener('focusout', (e) => {
  // Tweaking the Text panel keeps the editor open.
  if ((e.relatedTarget as HTMLElement | null)?.closest('#text-block')) return;
  if (editing) commitText();
});

function setText(patch: Partial<TextSpec>) {
  if (patch.font) patch.weight = nearestWeight(patch.font, patch.weight ?? currentTextSpec().weight);
  if (editing) {
    editing.spec = { ...editing.spec, ...patch };
    styleTextEditor().catch((err) => toast(err.message));
    syncTextPanel();
    textEl.focus();
    return;
  }
  editor.updateText(patch).then(syncPanel, (err) => toast(err.message));
  syncTextPanel();
}

// ---------------------------------------------------------------- yazı tipi seçici

let fontCat: FontCategory | 'tumu' = 'tumu';

/** Bir yazı tipini yükleyip öğenin kendi harfleriyle görünmesini sağlar (önizleme). */
function showFontFace(el: HTMLElement, id: string) {
  const w = nearestWeight(id, 400);
  el.style.fontFamily = '';
  el.dataset.font = id;
  loadFont(id, w).then(({ family }) => {
    if (el.dataset.font === id) { el.style.fontFamily = `"${family}", var(--sans)`; el.style.fontWeight = String(w); }
  }, () => {});
}

function renderFontCats() {
  const cats: { id: FontCategory | 'tumu'; name: string }[] = [{ id: 'tumu', name: 'Tümü' }];
  const present = new Set(allFonts().map((f) => f.category));
  for (const c of FONT_CATEGORIES) if (present.has(c.id)) cats.push(c);
  if (!cats.some((c) => c.id === fontCat)) fontCat = 'tumu';
  $('font-cats').replaceChildren(...cats.map((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = c.name;
    b.classList.toggle('on', c.id === fontCat);
    b.setAttribute('aria-pressed', String(c.id === fontCat));
    b.addEventListener('click', () => { fontCat = c.id; renderFontCats(); renderFontList(); });
    return b;
  }));
}

function renderFontList() {
  const spec = currentTextSpec();
  // Önizleme metni: yazdığın metnin ilk satırı; boşsa Türkçe harfli bir örnek.
  const sample = (editing ? textEl.innerText : spec.content).split('\n')[0].trim().slice(0, 22) || 'Şekil İğne Çığ';
  const list = allFonts().filter((f) => fontCat === 'tumu' || f.category === fontCat);
  // Satırlar düğüm olarak kurulur, HTML olarak değil: yüklenen yazı tipinin adı güvenilmez metindir.
  $('font-list').replaceChildren(...list.map((f) => {
    const row = document.createElement('div');
    row.className = 'font-row';
    row.setAttribute('role', 'option');
    row.tabIndex = 0;
    row.dataset.id = f.id;
    row.classList.toggle('on', f.id === spec.font);
    row.setAttribute('aria-selected', String(f.id === spec.font));
    const left = document.createElement('div');
    left.style.minWidth = '0';
    const fs = document.createElement('div');
    fs.className = 'fs';
    fs.textContent = sample;
    showFontFace(fs, f.id);
    const fn = document.createElement('div');
    fn.className = 'fn';
    fn.textContent = `${f.name} · ${FONT_CATEGORIES.find((c) => c.id === f.category)?.name ?? ''}`;
    left.append(fs, fn);
    row.append(left);
    if (f.category === 'yuklenen') {
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'fx-del';
      del.textContent = 'Kaldır';
      del.title = 'Bu yazı tipini cihazdan kaldır. Onunla yazılmış metinler şekil olarak kalır.';
      del.addEventListener('click', async (e) => {
        e.stopPropagation();
        await removeCustomFont(f.id);
        if (currentTextSpec().font === f.id) setText({ font: 'inter' });
        renderFontCats();
        renderFontList();
      });
      row.append(del);
    }
    const choose = () => setText({ font: f.id });
    row.addEventListener('click', choose);
    row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } });
    return row;
  }));
}

function toggleFontPicker(open = fontPicker.hidden) {
  fontPicker.hidden = !open;
  tFont.setAttribute('aria-expanded', String(open));
  if (open) {
    renderFontCats();
    renderFontList();
    fontPicker.querySelector<HTMLElement>('.font-row.on')?.scrollIntoView({ block: 'nearest' });
  }
}

tFont.addEventListener('click', () => toggleFontPicker());
restoreCustomFonts().then((n) => { if (n) syncTextPanel(); });
tWeight.addEventListener('change', () => setText({ weight: Number(tWeight.value) }));
tSize.addEventListener('change', () => setText({ size: Math.max(8, Number(tSize.value) || 8) }));
tSpacing.addEventListener('change', () => setText({ spacing: Number(tSpacing.value) || 0 }));
tLine.addEventListener('change', () => setText({ lineHeight: Math.max(0.5, Number(tLine.value) || 1) }));
tAlign.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
  if (b) setText({ align: b.dataset.v as TextSpec['align'] });
});
$<HTMLInputElement>('t-upload').addEventListener('change', async (e) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    const id = await addCustomFont(file);
    setText({ font: id, weight: fontInfo(id)!.weights[0] });
    toast(`${fontInfo(id)!.name.replace(' (yüklendi)', '')} eklendi. Bu cihazda saklanır, "Yüklediklerim" türünde bulunur.`);
  } catch {
    toast('Yazı tipi okunamadı. .ttf, .otf veya .woff kullan.');
  }
});
$('t-convert').addEventListener('click', () => { editor.convertToShape(); syncPanel(); });

// ---------------------------------------------------------------- stroke + layout

const sOn = $<HTMLInputElement>('s-on');
const sColor = $<HTMLInputElement>('s-color');
const sHex = $<HTMLInputElement>('s-hex');
const sWidth = $<HTMLInputElement>('s-width');

function emitStroke(final: boolean) {
  editor.setStroke({ color: sOn.checked ? sColor.value : null, width: Number(sWidth.value) || 0 }, final);
  syncPanel();
}
sOn.addEventListener('change', () => emitStroke(true));
sColor.addEventListener('input', () => { sOn.checked = true; emitStroke(false); });
sColor.addEventListener('change', () => emitStroke(true));
sHex.addEventListener('change', () => {
  const v = sHex.value.trim().replace(/^#?/, '#');
  if (/^#[0-9a-f]{6}$/i.test(v)) { sColor.value = v; sOn.checked = true; }
  emitStroke(true);
});
sWidth.addEventListener('change', () => emitStroke(true));

const geo = ['f-x', 'f-y', 'f-w', 'f-h'].map((id) => $<HTMLInputElement>(id));
const keepRatio = $<HTMLInputElement>('f-ratio');
geo.forEach((input, i) =>
  input.addEventListener('change', () => {
    const b = editor.selBounds();
    if (!b) return;
    const v = Number(input.value);
    if (input.value.trim() === '' || !Number.isFinite(v)) { syncPanel(); return; }
    // Only the edited field changes; the others keep their exact (unrounded) values.
    let [x, y, w, h] = [b.x, b.y, b.width, b.height];
    if (i === 0) x = v;
    if (i === 1) y = v;
    if (i === 2) w = v;
    if (i === 3) h = v;
    // With Keep ratio on, typing one side scales the other to match.
    if (keepRatio.checked && b.width && b.height) {
      if (i === 2) h = (w / b.width) * b.height;
      if (i === 3) w = (h / b.height) * b.width;
    }
    editor.setBounds({ x, y, w, h });
  }),
);
// Sayı kutularındaki ▲▼: dokunmatikte klavye açmadan değeri artırır/azaltır.
document.querySelector('#sel-block')!.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-step]');
  const input = b?.closest('.num')?.querySelector('input');
  if (!b || !input) return;
  e.preventDefault();
  const step = input.id === 'f-rot' ? 15 : 1;
  input.value = String(Math.round((Number(input.value) || 0) + Number(b.dataset.step) * step));
  input.dispatchEvent(new Event('change'));
});
const rot = $<HTMLInputElement>('f-rot');
rot.addEventListener('change', () => {
  const v = Number(rot.value);
  if (Number.isFinite(v)) editor.rotate(v - editor.rotation);
  syncPanel();
});

const opacity = $<HTMLInputElement>('f-opacity');
opacity.addEventListener('input', () => editor.setOpacity(Number(opacity.value), false));
opacity.addEventListener('change', () => editor.setOpacity(Number(opacity.value), true));

// ---------------------------------------------------------------- şekil ayarları (canlı şekiller)

const dRadius = $<HTMLInputElement>('d-radius');
const dSplit = $<HTMLInputElement>('d-split');
const dCorners = [...document.querySelectorAll<HTMLInputElement>('#d-corners input')];
const dSides = $<HTMLInputElement>('d-sides');
const dPolyRound = $<HTMLInputElement>('d-poly-round');
const dPoints = $<HTMLInputElement>('d-points');
const dStarRound = $<HTMLInputElement>('d-star-round');
const dInner = $<HTMLInputElement>('d-inner');
const dAngle = $<HTMLInputElement>('d-angle');
const dRing = $<HTMLInputElement>('d-ring');
const SHAPE_KINDS: Partial<Record<ToolName, LiveShape['kind']>> = { rect: 'rect', ellipse: 'ellipse', polygon: 'polygon', star: 'star', preset: 'preset' };
const num = (el: HTMLInputElement, min: number, max = Infinity) => Math.min(max, Math.max(min, Number(el.value) || 0));

$('d-presets').innerHTML = SHAPE_PRESETS.map(
  (p) => `<button type="button" data-preset="${p.id}" title="${p.name}" aria-label="${p.name}"><svg viewBox="-50 -50 100 100" aria-hidden="true"><path d="${presetPath(p.id, 90, 90)}"/></svg>${p.name.split(' ')[0]}</button>`,
).join('');

/** Paneldeki şekil ayarlarının hangi şekle ait olduğu: seçili canlı şekil, yoksa seçili çizim aracı. */
function shapeContext(): { kind: LiveShape['kind'] | null; live: LiveShape | null } {
  const live = editor.liveShape;
  if (live) return { kind: live.kind, live };
  return { kind: editor.selection.length ? null : SHAPE_KINDS[editor.tool] ?? null, live: null };
}

function syncShapePanel() {
  const { kind, live } = shapeContext();
  $('shape-scope').textContent = live ? SHAPE_NAMES[live.kind].toLocaleLowerCase('tr') : 'yeni şekiller';
  document.querySelectorAll<HTMLElement>('#shape-block .sg').forEach((g) => (g.hidden = g.dataset.kind !== kind));
  if (!kind) return;
  const D = editor.shapeDefaults;
  const set = (el: HTMLInputElement, v: number) => { if (document.activeElement !== el) el.value = String(Math.round(v * 10) / 10); };
  if (kind === 'rect') {
    const radii = live?.kind === 'rect' ? live.radii : D.radii ?? [editor.cornerRadius, editor.cornerRadius, editor.cornerRadius, editor.cornerRadius];
    const split = radii.some((r) => r !== radii[0]) || dSplit.checked;
    dSplit.checked = split;
    $('d-corners').hidden = !split;
    set(dRadius, radii[0]);
    dCorners.forEach((el) => set(el, radii[Number(el.dataset.corner)]));
  } else if (kind === 'polygon') {
    set(dSides, live?.kind === 'polygon' ? live.sides : editor.sides);
    set(dPolyRound, live?.kind === 'polygon' ? live.round : D.polyRound);
  } else if (kind === 'star') {
    set(dPoints, live?.kind === 'star' ? live.points : D.starPoints);
    set(dStarRound, live?.kind === 'star' ? live.round : D.starRound);
    // Sivrilik: iç yarıçap küçüldükçe uçlar sivrilir.
    const inner = live?.kind === 'star' ? live.inner : D.starInner;
    dInner.value = String(Math.round((1 - inner) * 100));
    $('d-inner-val').textContent = `%${dInner.value}`;
  } else if (kind === 'ellipse') {
    const mode = live?.kind === 'ellipse' ? live.mode : D.ellipseMode;
    const angle = live?.kind === 'ellipse' ? live.angle : D.ellipseAngle;
    const ring = live?.kind === 'ellipse' ? live.ring : D.ellipseRing;
    $('d-emode').querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.classList.toggle('on', b.dataset.v === mode));
    $('d-angle-row').hidden = mode === 'full';
    $('d-ring-row').hidden = mode !== 'ring';
    dAngle.value = String(angle);
    $('d-angle-val').textContent = `${angle}°`;
    dRing.value = String(Math.round((1 - ring) * 100));
    $('d-ring-val').textContent = `%${dRing.value}`;
  } else if (kind === 'preset') {
    const id = live?.kind === 'preset' ? live.preset : D.preset;
    $('d-presets').querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.classList.toggle('on', b.dataset.preset === id));
  }
}

function emitShape(patch: Parameters<Editor['updateShape']>[0], final = true) {
  editor.updateShape(patch, final);
  if (final) syncPanel();
  else syncShapePanel();
}

function emitRadii() {
  const all = num(dRadius, 0);
  const radii = (dSplit.checked ? [0, 1, 2, 3].map((i) => num(dCorners.find((el) => el.dataset.corner === String(i))!, 0)) : [all, all, all, all]) as [number, number, number, number];
  emitShape({ radii });
}
dRadius.addEventListener('change', () => {
  dCorners.forEach((el) => (el.value = dRadius.value));
  emitRadii();
});
dSplit.addEventListener('change', () => {
  $('d-corners').hidden = !dSplit.checked;
  if (!dSplit.checked) emitRadii();
});
dCorners.forEach((el) => el.addEventListener('change', emitRadii));
dSides.addEventListener('change', () => emitShape({ sides: Math.round(num(dSides, 3, 64)) }));
dPolyRound.addEventListener('change', () => emitShape({ polyRound: num(dPolyRound, 0) }));
dPoints.addEventListener('change', () => emitShape({ starPoints: Math.round(num(dPoints, 3, 64)) }));
dStarRound.addEventListener('change', () => emitShape({ starRound: num(dStarRound, 0) }));
dInner.addEventListener('input', () => emitShape({ starInner: 1 - num(dInner, 5, 95) / 100 }, false));
dInner.addEventListener('change', () => emitShape({ starInner: 1 - num(dInner, 5, 95) / 100 }));
dAngle.addEventListener('input', () => emitShape({ ellipseAngle: num(dAngle, 10, 360) }, false));
dAngle.addEventListener('change', () => emitShape({ ellipseAngle: num(dAngle, 10, 360) }));
dRing.addEventListener('input', () => emitShape({ ellipseRing: 1 - num(dRing, 5, 95) / 100 }, false));
dRing.addEventListener('change', () => emitShape({ ellipseRing: 1 - num(dRing, 5, 95) / 100 }));
$('d-emode').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
  if (b) emitShape({ ellipseMode: b.dataset.v as EllipseMode });
});
$('d-presets').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-preset]');
  if (b) emitShape({ preset: b.dataset.preset as PresetId });
});

// ---------------------------------------------------------------- kontur stili, ok başı, çizgiyi şekle çevir

function strokeStyleNow() {
  return editor.currentStyle().stroke;
}
function segPick(id: string, cb: (v: string) => void) {
  $(id).addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (b) cb(b.dataset.v!);
  });
}
function emitStrokeStyle(patch: { dash?: DashStyle; cap?: CapStyle; join?: JoinStyle }) {
  const st = strokeStyleNow();
  // Stil seçmek konturu da açar.
  const color = st.color ?? (sOn.checked ? sColor.value : sColor.value);
  editor.setStroke({ ...st, color, ...patch }, true);
  syncPanel();
}
segPick('s-dash', (v) => emitStrokeStyle({ dash: v as DashStyle }));
segPick('s-cap', (v) => emitStrokeStyle({ cap: v as CapStyle }));
segPick('s-join', (v) => emitStrokeStyle({ join: v as JoinStyle }));
segPick('s-arrow', (v) => { if (editor.setArrow(v as ArrowStyle)) syncPanel(); });
$('s-outline').addEventListener('click', () => {
  const dashed = editor.selection.some((i) => (i.data?.strokeStyle?.dash ?? 'solid') !== 'solid');
  const n = editor.outlineStroke();
  if (!n) toast('Önce konturu olan bir şekil ya da çizgi seç.');
  else if (dashed) toast('Kesik ya da noktalı çizgi düz şekil olarak çevrildi.');
  syncPanel();
});

function syncStrokeStyle() {
  const st = strokeStyleNow();
  const n = editor.selection.length;
  const lineSel = n > 0 && editor.selection.every((i) => isLineItem(i));
  const lineTool = n === 0 && (editor.tool === 'line' || editor.tool === 'pen');
  $('stroke-style').hidden = !st.color && !lineSel && !lineTool;
  const on = (id: string, v: string | undefined) => $(id).querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
  on('s-dash', st.dash ?? 'solid');
  on('s-cap', st.cap ?? 'round');
  on('s-join', st.join ?? 'round');
  const arrowable = n > 0 && editor.selection.every((i) => isArrowGroup(i) || (i instanceof paper.Path && !i.closed));
  $('s-arrow-row').hidden = !arrowable;
  on('s-arrow', isArrowGroup(editor.selection[0]) ? editor.selection[0].data.arrow : 'none');
  $<HTMLButtonElement>('s-outline').hidden = n === 0 || !st.color;
}

// ---------------------------------------------------------------- dairesel çoğaltma

$('r-go').addEventListener('click', () => {
  const count = Math.round(num($<HTMLInputElement>('r-count'), 2, 48));
  if (editor.radialRepeat(count, $<HTMLSelectElement>('r-around').value as 'canvas' | 'self')) {
    toast(`${count} kopya bir grupta toplandı. Ayırmak için Grubu çöz.`);
    syncPanel();
  }
});

// ---------------------------------------------------------------- background + guides

const bgOn = $<HTMLInputElement>('bg-on');
bgOn.addEventListener('change', () => editor.setBackground({ enabled: bgOn.checked, fill: editor.background.fill }));
const guideIds = { ios: 'g-ios', android: 'g-android', center: 'g-center' } as const;
for (const [key, id] of Object.entries(guideIds)) {
  const el = $<HTMLInputElement>(id);
  el.checked = editor.guides[key as keyof typeof guideIds];
  el.addEventListener('change', () => editor.setGuides({ ...editor.guides, [key]: el.checked }));
}

// ---------------------------------------------------------------- panel sync

const round = (n: number) => Math.round(n * 10) / 10;

function syncPanel() {
  const n = editor.selection.length;
  const one = editor.selection[0];
  const kind = n === 1 && isText(one) ? 'Metin' : n === 1 && isLive(one) ? SHAPE_NAMES[(one.data.shape as LiveShape).kind] : n === 1 && isArrowGroup(one) ? 'Oklu çizgi' : n === 1 ? editor.selection[0].className.replace('PointText', 'Metin').replace('CompoundPath', 'Bileşik şekil').replace('Path', 'Şekil').replace('Group', 'Grup').replace('Raster', 'Resim') : 'öge';
  $('sel-title').textContent = editor.refEditing ? 'Referans resim' : n === 0 ? 'Çalışma alanı' : n === 1 ? kind : `${n} öge seçili`;
  $('sel-block').classList.toggle('empty', n === 0 && !editor.refEditing);
  $('fill-scope').textContent = n ? 'seçim' : 'yeni şekiller';

  const b = editor.selBounds();
  geo.forEach((g, i) => {
    g.disabled = !b;
    if (document.activeElement !== g) g.value = b ? String(round([b.x, b.y, b.width, b.height][i])) : '';
  });
  rot.disabled = !b || editor.refEditing;
  if (document.activeElement !== rot) rot.value = b ? String(editor.rotation) : '';

  const st = editor.currentStyle();
  fill.set(st.fill);
  sOn.checked = !!st.stroke.color;
  if (st.stroke.color) { sColor.value = st.stroke.color; sHex.value = st.stroke.color; }
  else sHex.value = sColor.value;
  sWidth.value = String(round(st.stroke.width));
  opacity.value = String(st.opacity);
  opacity.disabled = !n;

  syncTextPanel();
  syncShapePanel();
  syncStrokeStyle();
  syncEffects();
  bgOn.checked = editor.background.enabled;
  bgFill.set(editor.background.fill);
  syncBgPresets();
  $<HTMLButtonElement>('undo').disabled = !editor.canUndo;
  $<HTMLButtonElement>('redo').disabled = !editor.canRedo;
  $('empty').hidden = editor.layers().length > 0 || !!editing;
  syncLayers();
  syncContext();
}

// ---------------------------------------------------------------- bağlama duyarlı panel

const SHAPE_TOOLS: ToolName[] = ['rect', 'ellipse', 'polygon', 'star', 'preset', 'line', 'pen', 'text'];
let panelSec = 'renk';

/** Panel yalnızca o an işe yarayan bölümleri gösterir: seçim yokken çalışma alanı, seçim varken o şeklin ayarları. */
function syncContext() {
  const n = editor.refEditing ? 0 : editor.selection.length;
  const drawing = SHAPE_TOOLS.includes(editor.tool);
  const state = {
    none: n === 0 && !editor.refEditing,
    sel: n > 0 || editor.refEditing,
    multi: n > 1,
    style: n > 0 || drawing,
    shapetool: (n === 0 && ['rect', 'ellipse', 'polygon', 'star', 'preset'].includes(editor.tool)) || (n > 0 && editor.selection.some(isLive)),
  };
  // Seçili şeklin ayarları her ekranda (dik ve yatay) dört sekmeye bölünür.
  const tabs = n > 0;
  $('sec-tabs').hidden = !tabs;
  document.querySelectorAll<HTMLElement>('#design-pane [data-show]').forEach((el) => {
    const show = state[el.dataset.show as keyof typeof state] && (!editor.refEditing || el.id === 'sel-block');
    el.classList.toggle('ctx-off', !show);
    el.classList.toggle('sec-off', tabs && el.dataset.sec !== panelSec);
  });
  $('sec-tabs').querySelectorAll<HTMLButtonElement>('[data-sec]').forEach((b) => {
    b.classList.toggle('on', b.dataset.sec === panelSec);
    b.setAttribute('aria-selected', String(b.dataset.sec === panelSec));
  });
  const b = editor.selBounds();
  $('sel-sub').textContent = editor.refEditing
    ? 'Taşı, boyutlandır; bitince Tamam’a bas.'
    : n === 0
      ? drawing ? 'Çizmek için alanda sürükle. Rengi aşağıdan seç.' : 'Bir şekli düzenlemek için ona dokun.'
      : b ? `${Math.round(b.width)} × ${Math.round(b.height)}` : '';
  $('sel-clear').hidden = n === 0;
  syncSelBar();
}
$('sec-tabs').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-sec]');
  if (!b) return;
  panelSec = b.dataset.sec!;
  syncContext();
});
$('sel-clear').addEventListener('click', () => editor.select([]));
document.querySelector('.quick-add')!.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
  if (!b) return;
  if (b.dataset.pickTool) editor.setTool(b.dataset.pickTool as ToolName);
  else if (b.dataset.proxy) document.getElementById(b.dataset.proxy)?.click();
});

// ---------------------------------------------------------------- şeklin üstündeki hızlı araç çubuğu

const selBar = $('sel-bar');
let canvasDown = false;
function syncSelBar() {
  const n = editor.selection.length;
  const b = n && !editor.refEditing && !editing && !canvasDown && editor.tool === 'select' ? editor.selBounds() : null;
  selBar.hidden = !b;
  if (!b) return;
  selBar.querySelectorAll<HTMLElement>('.multi').forEach((el) => (el.hidden = n < 2));
  const top = paper.view.projectToView(b.topCenter);
  const bottom = paper.view.projectToView(b.bottomCenter);
  const w = selBar.offsetWidth;
  const h = selBar.offsetHeight;
  const stageW = selBar.parentElement!.clientWidth;
  const stageH = selBar.parentElement!.clientHeight;
  let y = top.y - h - 14;
  if (y < 8) y = Math.min(bottom.y + 14, stageH - h - 8);
  const x = Math.max(8, Math.min(stageW - w - 8, top.x - w / 2));
  selBar.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.max(8, y))}px)`;
}
canvas.addEventListener('pointerdown', () => { canvasDown = true; selBar.hidden = true; });
window.addEventListener('pointerup', () => { if (canvasDown) { canvasDown = false; syncSelBar(); } });
window.addEventListener('pointercancel', () => { if (canvasDown) { canvasDown = false; syncSelBar(); } });

// ---------------------------------------------------------------- previews

let previewTimer = 0;
function schedulePreview() {
  clearTimeout(previewTimer);
  previewTimer = window.setTimeout(renderPreviews, 120);
}

/** A background set to "None" counts as no background, so stores still get an opaque icon. */
function hasBackground() {
  return editor.background.enabled && editor.background.fill.type !== 'none';
}

function svgs() {
  return {
    full: editor.toSVG('full'),
    bg: hasBackground() ? editor.toSVG('background') : null,
    bgBleed: hasBackground() ? editor.toSVG('background-bleed') : null,
    fg: editor.toSVG('foreground'),
    fgPlain: editor.toSVG('foreground', { effects: false }),
  };
}

async function renderPreviews() {
  try {
    const imgs = await loadImages(svgs());
    const put = (id: string, c: HTMLCanvasElement) => {
      const el = $<HTMLCanvasElement>(id);
      const ctx = el.getContext('2d')!;
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.drawImage(c, 0, 0, el.width, el.height);
    };
    put('mini-ios', drawFull(imgs, 96, 'squircle'));
    put('mini-round', drawAdaptive(imgs, 96, 'circle'));
    put('mini-fav', drawFull(imgs, 32));
    if (deviceDialog.open) renderDevices(imgs);
  } catch (err) {
    console.error(err);
  }
}

// ---------------------------------------------------------------- device preview

const deviceDialog = $<HTMLDialogElement>('device-dialog');
const deviceName = $<HTMLInputElement>('device-name');
let deviceView: DeviceView = 'iphone';
let deviceTheme: 'light' | 'dark' = 'light';

function previewImages(imgs: IconImages): PreviewImages {
  const url = (c: HTMLCanvasElement) => c.toDataURL('image/png');
  return {
    ios: url(drawFull(imgs, 240, 'squircle')),
    circle: url(drawAdaptive(imgs, 216, 'circle')),
    squircle: url(drawAdaptive(imgs, 216, 'squircle')),
    rounded: url(drawAdaptive(imgs, 216, 'rounded')),
    square: url(drawFull(imgs, 216, 'none', editor.background.enabled ? undefined : '#ffffff')),
    favicon: url(drawFull(imgs, 32)),
  };
}

let deviceRender = 0;
let deviceCache: { key: string; images: PreviewImages } | null = null;

async function renderDevices(imgs?: IconImages) {
  const run = ++deviceRender;
  $('device-view').querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.classList.toggle('on', b.dataset.v === deviceView));
  $('device-theme').querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.classList.toggle('on', b.dataset.v === deviceTheme));
  const stage = $('device-stage');
  // The icon images only change when the artwork does, not when the name or view changes.
  const parts = svgs();
  const key = JSON.stringify(parts);
  if (deviceCache?.key !== key) deviceCache = { key, images: previewImages(imgs ?? (await loadImages(parts))) };
  if (run !== deviceRender) return; // a newer render started while this one waited
  stage.dataset.theme = deviceTheme;
  stage.innerHTML = deviceHtml(deviceView, deviceCache.images, deviceName.value, deviceTheme);
  // Scale the phone (664 px tall with its frame) to fit the dialog on short screens.
  const room = stage.clientHeight - 56;
  stage.style.setProperty('--fit', String(Math.max(0.55, Math.min(1, room / 664))));
}

function openDevices() {
  editor.finishPen();
  deviceName.value = appName();
  deviceDialog.showModal();
  renderDevices().catch(showError);
}

$('device-view').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
  if (!b) return;
  deviceView = b.dataset.v as DeviceView;
  renderDevices().catch(showError);
});
$('device-theme').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
  if (!b) return;
  deviceTheme = b.dataset.v as 'light' | 'dark';
  renderDevices().catch(showError);
});
let nameTimer = 0;
deviceName.addEventListener('input', () => {
  // One app name everywhere: the export dialog uses it too.
  $<HTMLInputElement>('x-name').value = deviceName.value;
  clearTimeout(nameTimer);
  nameTimer = window.setTimeout(() => renderDevices().catch(showError), 150);
});
$('mini-preview').addEventListener('click', openDevices);
$('preview-btn').addEventListener('click', openDevices);

// ---------------------------------------------------------------- commands

const commands: Record<string, () => void> = {
  'rotate-ccw': () => editor.rotate(-15),
  'rotate-cw': () => editor.rotate(15),
  'flip-h': () => editor.flip('h'),
  'flip-v': () => editor.flip('v'),
  front: () => editor.arrange('front'),
  forward: () => editor.arrange('forward'),
  backward: () => editor.arrange('backward'),
  back: () => editor.arrange('back'),
  group: () => editor.group(),
  ungroup: () => editor.ungroup(),
  duplicate: () => editor.duplicate(),
  delete: () => editor.remove(),
};
for (const op of ['unite', 'subtract', 'intersect', 'exclude'] as BooleanOp[])
  commands[op] = () => { if (!editor.boolean(op)) toast('Önce iki veya daha fazla şekil seç (metin ya da grup olmasın).'); };
for (const a of ['left', 'hcenter', 'right', 'top', 'vcenter', 'bottom'] as Align[]) commands[`align-${a}`] = () => editor.align(a);

function runCommand(e: Event) {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-cmd]');
  if (!b) return;
  if (editor.refEditing) { toast('Önce referans resmi ayarlamayı bitirmek için Tamam’a bas.'); return; }
  if (!editor.selection.length) { toast('Önce bir şey seç.'); return; }
  commands[b.dataset.cmd!]?.();
}
document.querySelector('.panel')!.addEventListener('click', runCommand);
$('sel-bar').addEventListener('click', runCommand);

$('undo').addEventListener('click', () => editor.undo());
$('redo').addEventListener('click', () => editor.redo());
$('new').addEventListener('click', () => newProject());
$('zoom-in').addEventListener('click', () => editor.zoomBy(1.25));
$('zoom-out').addEventListener('click', () => editor.zoomBy(0.8));
$('zoom-fit').addEventListener('click', () => editor.fit());

$<HTMLInputElement>('import').addEventListener('change', async (e) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    editor.importSVG(await file.text());
    toast(`${file.name} içe aktarıldı`);
  } catch (err) {
    toast((err as Error).message || 'Bu SVG içe aktarılamadı.');
  }
});

function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const appName = () => $<HTMLInputElement>('x-name').value || 'Uygulamam';

$('dl-svg').addEventListener('click', () => download(new Blob([editor.toSVG()], { type: 'image/svg+xml' }), `${slug(appName())}-icon.svg`));
$('dl-png').addEventListener('click', async () => {
  try {
    const imgs = await loadImages(svgs());
    drawFull(imgs, 1024).toBlob((b) => b && download(b, `${slug(appName())}-icon-1024.png`), 'image/png');
  } catch (err) {
    console.error(err);
    toast('PNG oluşturulamadı.');
  }
});

// ---------------------------------------------------------------- export dialog

const dialog = $<HTMLDialogElement>('export-dialog');
$('export').addEventListener('click', () => {
  editor.finishPen();
  $('x-note').textContent = editor.background.enabled
    ? ''
    : 'Arka plan kapalı. iOS ve mağaza ikonları saydam olamaz, bu yüzden çizimin arkasına düz bir renk konur.';
  dialog.showModal();
});
// Dışa aktarma seçenekleri bu cihazda hatırlanır.
const X_OPTS = ['x-ios', 'x-android', 'x-web', 'x-capacitor', 'x-ios-variants', 'x-android-splash', 'x-feature'];
try {
  const saved = JSON.parse(localStorage.getItem('icon:export') ?? 'null') as Record<string, boolean> | null;
  if (saved) for (const id of X_OPTS) if (typeof saved[id] === 'boolean') $<HTMLInputElement>(id).checked = saved[id];
} catch { /* yok say */ }
dialog.addEventListener('change', () => {
  try {
    localStorage.setItem('icon:export', JSON.stringify(Object.fromEntries(X_OPTS.map((id) => [id, $<HTMLInputElement>(id).checked]))));
  } catch { /* yok say */ }
});

/** Açılış ekranı ve tanıtım görseli için marka rengi: arka planın (ilk) rengi. */
function brandColor() {
  const f = editor.background.fill;
  return editor.background.enabled && f.type !== 'none' ? f.color : '#ffffff';
}

async function makeZip() {
  const opts = {
    name: appName(),
    ios: $<HTMLInputElement>('x-ios').checked,
    android: $<HTMLInputElement>('x-android').checked,
    web: $<HTMLInputElement>('x-web').checked,
    capacitor: $<HTMLInputElement>('x-capacitor').checked,
    opaqueColor: '#ffffff',
    iosVariants: $<HTMLInputElement>('x-ios-variants').checked,
    androidSplash: $<HTMLInputElement>('x-android-splash').checked,
    featureGraphic: $<HTMLInputElement>('x-feature').checked,
    brandColor: brandColor(),
    extraSizes: parseSizes($<HTMLInputElement>('x-sizes').value),
  };
  if (!opts.ios && !opts.android && !opts.web && !opts.capacitor) throw new Error('En az bir platform seç.');
  return new File([await buildZip(svgs(), opts)], `${slug(opts.name)}-icons.zip`, { type: 'application/zip' });
}

async function runExport(btn: HTMLButtonElement, deliver: (file: File) => Promise<void>, done: string) {
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Hazırlanıyor…';
  try {
    await deliver(await makeZip());
    dialog.close();
    toast(done);
  } catch (err) {
    if ((err as Error).name === 'AbortError') return; // paylaşım penceresi kapatıldı
    console.error(err);
    toast((err as Error).message === 'En az bir platform seç.' ? 'En az bir platform seç.' : 'Dışa aktarma başarısız. Ayrıntılar için konsola bak.');
  } finally {
    btn.disabled = false;
    btn.textContent = label;
  }
}

$('x-go').addEventListener('click', (e) => {
  e.preventDefault();
  runExport(e.currentTarget as HTMLButtonElement, async (file) => download(file, file.name), 'İkon seti indirildi.');
});

// ---------------------------------------------------------------- paylaş (tablet ve telefon)

/** Bu cihaz dosya paylaşabiliyor mu (Android'de Drive, WhatsApp, Dosyalar…)? */
const canShareFiles = (() => {
  try {
    return !!navigator.canShare?.({ files: [new File(['x'], 'x.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
})();

async function shareFile(file: File) {
  await navigator.share({ files: [file], title: file.name });
}

$('x-share').hidden = !canShareFiles;
$('share-png').hidden = !canShareFiles;
$('x-share').addEventListener('click', (e) => runExport(e.currentTarget as HTMLButtonElement, shareFile, 'İkon seti paylaşıldı.'));
$('share-png').addEventListener('click', async () => {
  closeMenus();
  try {
    const imgs = await loadImages(svgs());
    const blob = await new Promise<Blob>((res, rej) => drawFull(imgs, 1024).toBlob((b) => (b ? res(b) : rej(new Error('PNG'))), 'image/png'));
    await shareFile(new File([blob], `${slug(appName())}-icon-1024.png`, { type: 'image/png' }));
  } catch (err) {
    if ((err as Error).name !== 'AbortError') toast('Paylaşılamadı.');
  }
});

$('x-copy-svg').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(editor.toSVG());
    toast('SVG kodu kopyalandı.');
  } catch {
    toast('Kopyalanamadı. Bunun yerine SVG düğmesiyle indir.');
  }
});

// ---------------------------------------------------------------- templates

const tplDialog = $<HTMLDialogElement>('template-dialog');
const tplCard = (t: Template) =>
  `<button type="button" class="tpl" data-tpl="${t.id}"><svg viewBox="0 0 64 64" aria-hidden="true">${t.thumb}</svg><b>${t.name}</b><span>${t.hint}</span></button>`;
$('templates-ready').innerHTML = TEMPLATES.filter((t) => t.group === 'ready').map(tplCard).join('');
$('templates-basic').innerHTML = TEMPLATES.filter((t) => t.group === 'basic').map(tplCard).join('');

const svgInner = (svg: string) => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

/** Draws previews for icon templates once their icon weight has loaded. */
let thumbsDrawn = false;
async function drawTemplateThumbs() {
  if (thumbsDrawn) return;
  thumbsDrawn = true;
  for (const t of TEMPLATES) {
    if (!t.icon) continue;
    const icons = await loadWeight(t.icon.weight);
    const svg = icons.get(t.icon.name);
    const el = document.querySelector(`[data-tpl="${t.id}"] svg`);
    if (!svg || !el) continue;
    const bg = t.background.fill;
    const plate = t.plate
      ? t.plate.shape === 'circle'
        ? `<circle cx="32" cy="32" r="${32 * t.plate.size}" fill="${t.plate.color}"/>`
        : `<rect x="${32 - 32 * t.plate.size}" y="${32 - 32 * t.plate.size}" width="${64 * t.plate.size}" height="${64 * t.plate.size}" rx="${14 * t.plate.size}" fill="${t.plate.color}"/>`
      : '';
    // Same placement as the editor: the icon's real bounds fill `fit` of the square, centred.
    // The icon colour goes on a wrapping <g>, since Phosphor puts it on the root <svg> we strip.
    el.innerHTML =
      `<defs><linearGradient id="tg-${t.id}" x2="0" y2="1"><stop stop-color="${bg.color}"/><stop offset="1" stop-color="${bg.color2}"/></linearGradient></defs>` +
      `<rect width="64" height="64" rx="14" fill="url(#tg-${t.id})"/>${plate}` +
      `<svg width="64" height="64" viewBox="0 0 256 256"><g fill="${t.icon.color}">${svgInner(svg)}</g></svg>`;
    const inner = el.lastElementChild as SVGSVGElement;
    const box = (inner.firstElementChild as SVGGElement).getBBox();
    if (box.width && box.height) {
      const side = Math.max(box.width, box.height) / t.icon.fit;
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      inner.setAttribute('viewBox', `${cx - side / 2} ${cy - side / 2} ${side} ${side}`);
    }
  }
}

$('template-dialog').addEventListener('click', async (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-tpl]');
  const t = TEMPLATES.find((x) => x.id === b?.dataset.tpl);
  if (!t) return;
  tplDialog.close();
  if (editing) cancelText();
  try {
    await editor.applyTemplate(t);
  } catch (err) {
    toast((err as Error).message);
  }
});

function openTemplates(welcome: boolean) {
  $('tpl-title').textContent = welcome ? 'İCON’a hoş geldin' : 'Yeni bir ikon başlat';
  $('tpl-sub').textContent = welcome
    ? 'Bir uygulama ikonu çiz, sonra iOS, Android ve web için tüm boyutları dışa aktar. Bir başlangıç noktası seç; sonra her şeyi değiştirebilirsin.'
    : 'Bir başlangıç noktası seç. Bu, çalışma alanını değiştirir; Geri al önceki hâlini getirir.';
  tplDialog.showModal();
  drawTemplateThumbs().catch(() => { thumbsDrawn = false; });
}
$('empty-template').addEventListener('click', () => openTemplates(false));

// ---------------------------------------------------------------- icon library

const iconsDialog = $<HTMLDialogElement>('icons-dialog');
const iconGrid = $('icon-grid');
const iconSearch = $<HTMLInputElement>('icon-search');
const iconColor = $<HTMLInputElement>('icon-color');
const iconHex = $<HTMLInputElement>('icon-hex');
const PAGE = 180;
let iconWeight: IconWeight = 'fill';
let iconCategory: string | null = null;
let iconLimit = PAGE;
let iconResults: IconMeta[] = [];

$('icon-weight').innerHTML = WEIGHTS.map((w) => `<button type="button" data-v="${w.id}">${w.label}</button>`).join('');
$('icon-cats').innerHTML =
  `<button type="button" class="chip on" data-cat="">Tümü</button>` +
  CATEGORIES.map((c) => `<button type="button" class="chip" data-cat="${c.id}">${c.label}</button>`).join('');

let iconRender = 0;
async function renderIcons() {
  const run = ++iconRender;
  $('icon-weight').querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.classList.toggle('on', b.dataset.v === iconWeight));
  $('icon-cats').querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.classList.toggle('on', (b.dataset.cat || null) === iconCategory));
  iconGrid.classList.add('loading');
  try {
    const weight = iconWeight;
    const [catalog, svgs] = await Promise.all([loadCatalog(), loadWeight(weight)]);
    if (run !== iconRender) return;
    iconResults = searchIcons(catalog, iconSearch.value, iconCategory).filter((i) => svgs.has(i.name));
    const shown = iconResults.slice(0, iconLimit);
    iconGrid.innerHTML = shown.length
      ? shown
          .map((i) => `<button type="button" class="ic" data-icon-name="${i.name}" data-weight="${weight}" title="${esc(i.label)}" role="option">${svgs.get(i.name)}<span>${esc(i.label)}</span></button>`)
          .join('') + (iconResults.length > shown.length ? `<button type="button" class="more-icons" id="icons-more">Daha fazla göster (${iconResults.length - shown.length} kaldı)</button>` : '')
      : `<p class="muted">“${esc(iconSearch.value)}” ile eşleşen ikon yok. Kalp, para veya sohbet gibi daha basit bir kelime dene.</p>`;
  } catch {
    if (run === iconRender) iconGrid.innerHTML = '<p class="muted">İkon kütüphanesi yüklenemedi. Bağlantını kontrol edip tekrar dene.</p>';
  } finally {
    if (run === iconRender) iconGrid.classList.remove('loading');
  }
}

let searchTimer = 0;
iconSearch.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => { iconLimit = PAGE; libLimit = LIB_PAGE; renderIconSource(); }, 120);
});
$('icon-weight').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
  if (!b) return;
  iconWeight = b.dataset.v as IconWeight;
  renderIcons();
});
$('icon-cats').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
  if (!b) return;
  iconCategory = b.dataset.cat || null;
  iconLimit = PAGE;
  renderIcons();
});
const setIconColor = (v: string) => {
  iconColor.value = v;
  iconHex.value = v.toUpperCase();
  iconGrid.style.color = v;
};
iconColor.addEventListener('input', () => setIconColor(iconColor.value));
iconHex.addEventListener('change', () => {
  const v = iconHex.value.trim().replace(/^#?/, '#');
  setIconColor(/^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : iconColor.value);
});

iconGrid.addEventListener('click', async (e) => {
  const el = e.target as HTMLElement;
  if (el.closest('#icons-more')) { iconLimit += PAGE; renderIcons(); return; }
  const btn = el.closest<HTMLButtonElement>('[data-icon-name]');
  const name = btn?.dataset.iconName;
  if (!btn || !name) return;
  try {
    // Use the weight the clicked icon was drawn in, even if the style changed since.
    const svg = (await loadWeight((btn.dataset.weight as IconWeight) ?? iconWeight)).get(name);
    if (!svg) return;
    if (editing) cancelText();
    editor.importSVG(withColor(svg, iconColor.value), { fit: 0.56, fill: { type: 'solid', color: iconColor.value, color2: '#ffffff', angle: 90 }, name: trLabel(name) });
  } catch (err) {
    showError(err);
    return;
  }
  if (!(e as MouseEvent).shiftKey) iconsDialog.close();
  toast('İkon eklendi. Rengini Dolgu’dan değiştir ya da diğer şekillerle seçip birleştir.');
});

function openIcons() {
  // Start from the current fill colour so the icon matches the rest of the design.
  const f = editor.selection.length ? null : editor.newFill;
  if (f && f.type !== 'none') setIconColor(f.color);
  else setIconColor(iconColor.value);
  iconsDialog.showModal();
  iconSearch.focus();
  iconSearch.select();
  showIconSource();
}
$('icons-btn').addEventListener('click', openIcons);
/** Şeritteki Kitaplık: ikon penceresini doğrudan Kitaplığım sekmesinde açar. */
function openMyLibrary() {
  iconSource = 'lib';
  try { localStorage.setItem('icon:iconsrc', 'lib'); } catch { /* yok say */ }
  openIcons();
}
$('empty-icons').addEventListener('click', openIcons);

// ---------------------------------------------------------------- vektöre çevir

const vecDialog = $<HTMLDialogElement>('vector-dialog');
const vecOut = $<HTMLImageElement>('vec-out');
let vecOpts: TraceOptions = (() => {
  try { return { ...VEC_DEFAULTS, ...JSON.parse(localStorage.getItem('icon:vec') ?? '{}') }; } catch { return { ...VEC_DEFAULTS }; }
})();
let vecSource: { img: Img; blob: Blob; name: string } | null = null;
let vecResult: TraceResult | null = null;
let vecRun = 0;
let vecTimer = 0;

function syncVecControls() {
  $('vec-mode').querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.classList.toggle('on', b.dataset.v === vecOpts.mode));
  vecDialog.querySelector<HTMLElement>('.vec-mono')!.hidden = vecOpts.mode !== 'mono';
  vecDialog.querySelector<HTMLElement>('.vec-color-opts')!.hidden = vecOpts.mode !== 'color';
  $<HTMLInputElement>('vec-threshold').value = String(vecOpts.threshold);
  $('vec-threshold-val').textContent = String(vecOpts.threshold);
  $<HTMLInputElement>('vec-invert').checked = vecOpts.invert;
  $<HTMLInputElement>('vec-color').value = vecOpts.color;
  $<HTMLInputElement>('vec-hex').value = vecOpts.color.toUpperCase();
  $<HTMLInputElement>('vec-colors').value = String(vecOpts.colors);
  $('vec-colors-val').textContent = String(vecOpts.colors);
  $<HTMLInputElement>('vec-bg').checked = vecOpts.removeBg;
  $<HTMLInputElement>('vec-detail').value = String(vecOpts.detail);
  $('vec-detail-val').textContent = `%${vecOpts.detail}`;
}

function setVec(patch: Partial<TraceOptions>) {
  vecOpts = { ...vecOpts, ...patch };
  try { localStorage.setItem('icon:vec', JSON.stringify(vecOpts)); } catch { /* yok say */ }
  syncVecControls();
  clearTimeout(vecTimer);
  vecTimer = window.setTimeout(runVector, 220);
}

async function runVector() {
  if (!vecSource) return;
  const run = ++vecRun;
  const started = performance.now();
  $('vec-busy').hidden = false;
  $<HTMLButtonElement>('vec-go').disabled = true;
  try {
    const r = await trace(vecSource.img, vecOpts);
    if (run !== vecRun) return;
    vecResult = r;
    vecOut.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(r.svg);
    const secs = ((performance.now() - started) / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
    $('vec-status').textContent = r.shapes
      ? `${r.shapes} şekil (renk başına bir şekil), ${r.parts} parça · ${secs} sn`
      : 'Hiç şekil çıkmadı. Tek renk modunda sınırı kaydır ya da “açık kısımları çiz”i dene.';
    $<HTMLButtonElement>('vec-go').disabled = !r.shapes;
  } catch (err) {
    if (run !== vecRun) return;
    console.error(err);
    $('vec-status').textContent = 'Bu resim çevrilemedi.';
  } finally {
    if (run === vecRun) $('vec-busy').hidden = true;
  }
}

/** Pencereyi bir resimle açar (dosya, Kitaplığım ya da referans resim). */
async function openVector(src: Blob | string, name: string) {
  let loaded: { img: Img; preview: string };
  let blob: Blob;
  try {
    blob = typeof src === 'string' ? await (await fetch(src)).blob() : src;
    loaded = await loadPixels(blob);
  } catch {
    toast('Bu resim okunamadı. PNG, JPG ya da WebP dene.');
    return;
  }
  vecSource = { img: loaded.img, blob, name: name.replace(/\.[a-z0-9]+$/i, '') || 'Vektör çizim' };
  vecResult = null;
  $<HTMLImageElement>('vec-src').src = loaded.preview;
  vecOut.removeAttribute('src');
  $('vec-status').textContent = '';
  syncVecControls();
  if (!vecDialog.open) vecDialog.showModal();
  runVector();
}

for (const id of ['vec-file', 'vec-file2']) {
  $<HTMLInputElement>(id).addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
      toast(file.type === 'image/svg+xml' ? 'Bu zaten bir SVG: Ekle → “SVG dosyası” ile ekle.' : 'PNG, JPG ya da WebP bir resim seç.');
      return;
    }
    openVector(file, file.name);
  });
}
$('ref-vector').addEventListener('click', () => {
  closeMenus();
  if (!editor.reference.src) { toast('Önce bir referans resim ekle.'); return; }
  openVector(editor.reference.src, 'Referans çizim');
});
$('vec-mode').addEventListener('click', (e) => {
  const v = (e.target as HTMLElement).closest<HTMLButtonElement>('button')?.dataset.v;
  if (v === 'mono' || v === 'color') setVec({ mode: v });
});
$<HTMLInputElement>('vec-threshold').addEventListener('input', (e) => setVec({ threshold: Number((e.target as HTMLInputElement).value) }));
$<HTMLInputElement>('vec-invert').addEventListener('change', (e) => setVec({ invert: (e.target as HTMLInputElement).checked }));
$<HTMLInputElement>('vec-color').addEventListener('change', (e) => setVec({ color: (e.target as HTMLInputElement).value }));
$<HTMLInputElement>('vec-hex').addEventListener('change', (e) => {
  const v = (e.target as HTMLInputElement).value.trim().replace(/^#?/, '#');
  if (/^#[0-9a-f]{6}$/i.test(v)) setVec({ color: v.toLowerCase() });
  else syncVecControls();
});
$<HTMLInputElement>('vec-colors').addEventListener('input', (e) => setVec({ colors: Number((e.target as HTMLInputElement).value) }));
$<HTMLInputElement>('vec-bg').addEventListener('change', (e) => setVec({ removeBg: (e.target as HTMLInputElement).checked }));
$<HTMLInputElement>('vec-detail').addEventListener('input', (e) => setVec({ detail: Number((e.target as HTMLInputElement).value) }));

$('vec-go').addEventListener('click', () => {
  if (!vecResult?.shapes || !vecSource) return;
  try {
    if (editing) cancelText();
    editor.importSVG(vecResult.svg, { fit: 0.72, name: vecSource.name });
  } catch (err) {
    showError(err);
    return;
  }
  vecDialog.close();
  toast(vecResult.shapes > 1
    ? `${vecResult.shapes} şekil grup olarak eklendi. Renkleri tek tek değiştirmek için önce Grubu çöz (Ctrl+Shift+G).`
    : 'Şekil eklendi. Nokta düzenle (A) ile inceltebilir, rengini Dolgu’dan değiştirebilirsin.');
});
$('vec-as-ref').addEventListener('click', async () => {
  if (!vecSource) return;
  vecDialog.close();
  await setReferenceFile(new File([vecSource.blob], vecSource.name, { type: vecSource.blob.type || 'image/png' }));
});

// ---------------------------------------------------------------- kitaplığım

let iconSource: 'phosphor' | 'lib' = (() => { try { return localStorage.getItem('icon:iconsrc') === 'lib' ? 'lib' : 'phosphor'; } catch { return 'phosphor'; } })();
const libGrid = $('lib-grid');
let libSet: string | null = null; // null: tümü
let libSets: IconSet[] = [];
let libItems: LibItem[] = [];
let libEditing = false;
const libSelected = new Set<string>();
/** Büyük setlerde ikonlar parça parça çizilir; tablet yavaşlamasın. */
const LIB_PAGE = 240;
let libLimit = LIB_PAGE;
const libThumbs = new Map<string, string>();

function renderIconSource() {
  if (iconSource === 'lib') renderLib();
  else renderIcons();
}

function showIconSource() {
  $('icon-src').querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.classList.toggle('on', b.dataset.v === iconSource));
  $('phosphor-pane').hidden = iconSource !== 'phosphor';
  $('lib-pane').hidden = iconSource !== 'lib';
  iconSearch.placeholder = iconSource === 'lib' ? 'Kitaplığında ara…' : '1.500 ikonda ara: kalp, para, kamera, sohbet…';
  renderIconSource();
}
$('icon-src').addEventListener('click', (e) => {
  const v = (e.target as HTMLElement).closest<HTMLButtonElement>('button')?.dataset.v;
  if (v !== 'lib' && v !== 'phosphor') return;
  iconSource = v;
  try { localStorage.setItem('icon:iconsrc', v); } catch { /* yok say */ }
  showIconSource();
});

/** SVG'yi <img> ile göster: tarayıcı resim içindeki betikleri hiç çalıştırmaz. Tek renkliler seçili renkte görünür. */
function libThumb(it: LibItem) {
  if (it.kind === 'image') return it.data;
  const color = $<HTMLInputElement>('lib-keep').checked || it.multi ? '' : iconColor.value;
  const key = `${it.id}:${color}`;
  let url = libThumbs.get(key);
  if (!url) {
    // data: adresi her yerde çalışır (masaüstü programı dahil); blob: adresleri app:// içinde güvenilir değil.
    if (libThumbs.size > 3000) libThumbs.clear();
    url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(color ? recolor(it.data, color) : it.data);
    libThumbs.set(key, url);
  }
  return url;
}

/** Okunan setler bellekte tutulur; her aramada ve set değişiminde binlerce ikon yeniden okunmasın. */
const libCache = new Map<string, LibItem[]>();
const libChanged = () => libCache.clear();
async function cachedItems(setId: string | null) {
  const key = setId ?? '*';
  let items = libCache.get(key);
  if (!items) {
    items = await listItems(setId);
    libCache.set(key, items);
  }
  return items;
}

let libRender = 0;
async function renderLib() {
  const run = ++libRender;
  try {
    const [sets, items] = await Promise.all([listSets(), cachedItems(libSet)]);
    if (run !== libRender) return;
    libSets = sets;
    if (libSet && !sets.some((x) => x.id === libSet)) { libSet = null; return renderLib(); }
    libItems = items;
  } catch {
    libGrid.innerHTML = '<p class="muted">Kitaplık açılamadı. Bu tarayıcı yerel depolamaya izin vermiyor olabilir.</p>';
    return;
  }
  const set = libSets.find((x) => x.id === libSet);
  $('lib-sets').innerHTML =
    `<button type="button" class="chip${libSet ? '' : ' on'}" data-set="">Tümü</button>` +
    libSets.map((x) => `<button type="button" class="chip${x.id === libSet ? ' on' : ''}" data-set="${x.id}">${esc(x.name)}</button>`).join('') +
    '<button type="button" class="chip add" data-set="+">+ Yeni set</button>';
  $<HTMLButtonElement>('lib-export').disabled = !set;
  $('lib-edit').classList.toggle('on', libEditing);
  $('lib-edit').setAttribute('aria-pressed', String(libEditing));
  $('lib-editbar').hidden = !libEditing;
  $<HTMLInputElement>('lib-set-name').closest('label')!.hidden = !set;
  $<HTMLButtonElement>('lib-del-set').hidden = !set;
  if (set) $<HTMLInputElement>('lib-set-name').value = set.name;
  for (const id of [...libSelected]) if (!libItems.some((i) => i.id === id)) libSelected.delete(id);
  $('lib-count').textContent = `${libSelected.size} seçili`;
  $('lib-move').innerHTML = '<option value="">Şuraya taşı…</option>' + libSets.filter((x) => x.id !== libSet).map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('');
  const matched = filterItems(libItems, iconSearch.value);
  const shown = matched.slice(0, libLimit);
  libGrid.classList.toggle('editing', libEditing);
  libGrid.innerHTML = shown.length
    ? shown
        .map(
          (it) => `<button type="button" class="ic lib-ic${libSelected.has(it.id) ? ' sel' : ''}" data-lib="${it.id}" title="${esc(it.name)}${it.kind === 'image' ? ' (resim: vektöre çevir)' : ''}" role="option">
            <img src="${libThumb(it)}" alt="" draggable="false">${it.kind === 'image' ? '<em>resim</em>' : ''}<span>${esc(it.name)}</span></button>`,
        )
        .join('') +
      (matched.length > shown.length
        ? `<button type="button" class="more-icons" id="lib-more">Daha fazla göster (${matched.length - shown.length} kaldı)</button>`
        : '')
    : libItems.length
      ? `<p class="muted">“${esc(iconSearch.value)}” ile eşleşen ikon yok.</p>`
      : `<p class="muted lib-empty">${set ? 'Bu set boş.' : 'Kitaplığın boş.'} <b>Yükle</b> ile SVG, PNG ya da içi ikon dolu bir ZIP ekle.</p>`;
}

$('lib-sets').addEventListener('click', async (e) => {
  const v = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-set]')?.dataset.set;
  if (v === undefined) return;
  if (v === '+') {
    try {
      const taken = new Set(libSets.map((x) => x.name));
      let n = 1;
      while (taken.has(`Yeni set ${n}`)) n++;
      const set = await createSet(`Yeni set ${n}`);
      libSet = set.id;
      libEditing = true; // adını hemen değiştirebilsin
      await renderLib();
      $<HTMLInputElement>('lib-set-name').select();
    } catch { toast('Set oluşturulamadı.'); }
    return;
  }
  libSet = v || null;
  libSelected.clear();
  libLimit = LIB_PAGE;
  renderLib();
});

$<HTMLInputElement>('lib-upload').addEventListener('change', async (e) => {
  const input = e.target as HTMLInputElement;
  const files = [...(input.files ?? [])];
  input.value = '';
  if (!files.length) return;
  try {
    // "Tümü" açıkken yükleme yeni bir sete gider: tek ZIP ise ZIP'in adıyla.
    let target = libSet;
    if (!target && files.some((f) => !/\.iconset$/i.test(f.name))) {
      const zip = files.length === 1 && /\.zip$/i.test(files[0].name) ? files[0].name.replace(/\.zip$/i, '') : null;
      const existing = !zip && libSets.find((x) => x.name === 'Yüklenenler');
      target = existing ? existing.id : (await createSet(zip ?? 'Yüklenenler')).id;
    }
    toast('Yükleniyor…');
    const r = await addFiles(target ?? '', files, (done, total) => toast(`Yükleniyor… ${done} / ${total}`));
    libChanged();
    if (!libSet) libSet = r.newSets.length === 1 && files.length === 1 ? r.newSets[0].id : target;
    await renderLib();
    toast(r.added ? `${r.added} ikon eklendi.${r.skipped.length ? ` ${r.skipped.length} dosya atlandı (desteklenmeyen tür ya da çok büyük).` : ''}` : 'Eklenebilecek ikon bulunamadı. SVG, PNG, JPG, ZIP ya da .iconset seç.');
  } catch (err) {
    console.error(err);
    toast('Yüklenemedi: depolama dolu ya da dosya bozuk olabilir.');
  }
});

libGrid.addEventListener('click', async (e) => {
  if ((e.target as HTMLElement).closest('#lib-more')) { libLimit += LIB_PAGE; renderLib(); return; }
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-lib]');
  const it = libItems.find((x) => x.id === btn?.dataset.lib);
  if (!btn || !it) return;
  if (libEditing) {
    if (libSelected.has(it.id)) libSelected.delete(it.id);
    else libSelected.add(it.id);
    btn.classList.toggle('sel', libSelected.has(it.id));
    $('lib-count').textContent = `${libSelected.size} seçili`;
    return;
  }
  try {
    if (it.kind === 'image') {
      // Resim: vektöre çevir penceresi açılır; oradan referans resim de yapılabilir.
      iconsDialog.close();
      await openVector(it.data, it.name);
      return;
    }
    if (editing) cancelText();
    const keep = $<HTMLInputElement>('lib-keep').checked || it.multi;
    editor.importSVG(keep ? it.data : recolor(it.data, iconColor.value), { fit: 0.56, name: it.name });
  } catch (err) {
    showError(err);
    return;
  }
  if (!(e as MouseEvent).shiftKey) iconsDialog.close();
  toast(it.multi ? 'İkon kendi renkleriyle eklendi.' : 'İkon eklendi.');
});

$<HTMLInputElement>('lib-keep').addEventListener('change', (e) => {
  try { localStorage.setItem('icon:libkeep', (e.target as HTMLInputElement).checked ? '1' : ''); } catch { /* yok say */ }
  renderLib();
});
// Renk değişince kitaplıktaki tek renkli ikonlar da o renkte görünsün.
let libColorTimer = 0;
for (const el of [iconColor, iconHex]) el.addEventListener('change', () => { if (iconSource === 'lib' && iconsDialog.open) renderLib(); });
iconColor.addEventListener('input', () => {
  clearTimeout(libColorTimer);
  libColorTimer = window.setTimeout(() => { if (iconSource === 'lib' && iconsDialog.open) renderLib(); }, 200);
});
try { $<HTMLInputElement>('lib-keep').checked = localStorage.getItem('icon:libkeep') === '1'; } catch { /* yok say */ }

$('lib-edit').addEventListener('click', () => {
  libEditing = !libEditing;
  libSelected.clear();
  renderLib();
});
$<HTMLInputElement>('lib-set-name').addEventListener('change', async (e) => {
  if (!libSet) return;
  await renameSet(libSet, (e.target as HTMLInputElement).value);
  renderLib();
});
$<HTMLInputElement>('lib-set-name').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLInputElement).blur(); }
});
$('lib-move-go').addEventListener('click', async () => {
  const to = $<HTMLSelectElement>('lib-move').value;
  if (!to || !libSelected.size) { toast(libSelected.size ? 'Önce taşınacak seti seç.' : 'Önce ikonlara dokunarak seç.'); return; }
  await moveItems([...libSelected], to);
  libChanged();
  const n = libSelected.size;
  libSelected.clear();
  await renderLib();
  toast(`${n} ikon taşındı.`);
});
let libConfirm = '';
function confirmTwice(key: string, msg: string) {
  if (libConfirm === key) { libConfirm = ''; return true; }
  libConfirm = key;
  toast(msg);
  setTimeout(() => { if (libConfirm === key) libConfirm = ''; }, 4000);
  return false;
}
$('lib-del-sel').addEventListener('click', async () => {
  if (!libSelected.size) { toast('Önce ikonlara dokunarak seç.'); return; }
  if (!confirmTwice('items', `${libSelected.size} ikon silinsin mi? Silmek için tekrar dokun.`)) return;
  const n = libSelected.size;
  await deleteItems([...libSelected]);
  libChanged();
  libSelected.clear();
  await renderLib();
  toast(`${n} ikon silindi.`);
});
$('lib-del-set').addEventListener('click', async () => {
  const set = libSets.find((x) => x.id === libSet);
  if (!set) return;
  if (!confirmTwice(`set:${set.id}`, `“${set.name}” seti ve içindeki tüm ikonlar silinsin mi? Silmek için tekrar dokun.`)) return;
  await deleteSet(set.id);
  libChanged();
  libSet = null;
  libEditing = false;
  await renderLib();
  toast(`“${set.name}” silindi.`);
});
$('lib-export').addEventListener('click', async () => {
  const set = libSets.find((x) => x.id === libSet);
  if (!set) return;
  try {
    const blob = await setFile(set);
    const file = new File([blob], `${slug(set.name)}.iconset`, { type: 'application/json' });
    if (canShareFiles && navigator.canShare?.({ files: [file] })) {
      try { await shareFile(file); return; } catch (err) { if ((err as Error).name === 'AbortError') return; }
    }
    download(file, file.name);
  } catch {
    toast('Set dışa aktarılamadı.');
  }
});


// ---------------------------------------------------------------- help + snap

const helpDialog = $<HTMLDialogElement>('help-dialog');
$('help').addEventListener('click', () => helpDialog.showModal());
$('empty-help').addEventListener('click', () => helpDialog.showModal());
window.addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement;
  if (e.key === '?' && !t.closest('input, textarea, select, [contenteditable], dialog[open]')) helpDialog.showModal();
});

const snapBtn = $('snap');
snapBtn.addEventListener('click', () => {
  editor.snapOn = !editor.snapOn;
  snapBtn.classList.toggle('on', editor.snapOn);
  snapBtn.setAttribute('aria-pressed', String(editor.snapOn));
  $('snap-item-state').textContent = editor.snapOn ? 'Açık: şekiller alana ve birbirine yapışır' : 'Kapalı: şekiller serbest hareket eder';
});

// ---------------------------------------------------------------- panel tabs + layers

const layersEl = $('layers');
let showingLayers = false;
function setTab(layers: boolean) {
  showingLayers = layers;
  $('tab-design').classList.toggle('on', !layers);
  $('tab-layers').classList.toggle('on', layers);
  $('tab-design').setAttribute('aria-selected', String(!layers));
  $('tab-layers').setAttribute('aria-selected', String(layers));
  $('design-pane').hidden = layers;
  $('layers-pane').hidden = !layers;
  syncLayers();
}
$('tab-design').addEventListener('click', () => setTab(false));
$('tab-layers').addEventListener('click', () => setTab(true));

function layerName(item: paper.Item): string {
  if (typeof item.data?.label === 'string' && item.data.label) return item.data.label;
  if (item.name) return item.name;
  if (isText(item)) return `“${(item.data.text as TextSpec).content.split('\n')[0].slice(0, 24)}”`;
  if (item instanceof paper.Group) return `Grup (${item.children.length})`;
  if (item instanceof paper.CompoundPath) return 'Bileşik şekil';
  if (item instanceof paper.Path) return item.closed ? 'Şekil' : 'Çizgi';
  return item.className;
}

function layerKind(item: paper.Item) {
  return isText(item) ? 'text' : item instanceof paper.Group ? 'group' : item instanceof paper.Path && !item.closed ? 'line' : 'shape';
}

const KIND_ICON: Record<string, string> = { text: 'text', group: 'node', line: 'line', shape: 'polygon' };
function esc(t: string) {
  return t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

const KIND_LABEL: Record<string, string> = { text: 'Yazı', group: 'Grup', line: 'Çizgi', shape: 'Şekil' };

/** Katmanın küçük resmi: türünün simgesi, şeklin kendi renginde. */
function layerColor(item: paper.Item): string {
  try {
    const f = readFill(item);
    if (f.type !== 'none') return f.color;
  } catch { /* gruplar vb. */ }
  const s = item.strokeColor;
  return s ? s.toCSS(true) : '#9a9a9a';
}

let openSwipe: string | null = null;

function syncLayers() {
  const items = editor.layers();
  $('layer-count').textContent = items.length ? String(items.length) : '';
  $('layers-foot').hidden = editor.selection.length < 2;
  if (!showingLayers || layersEl.querySelector('[contenteditable]') || layerDrag) return;
  if (openSwipe && !items.some((i) => String(i.id) === openSwipe)) openSwipe = null;
  layersEl.innerHTML = items.length
    ? items
        .map((it) => {
          const kind = layerKind(it);
          const sub = it.locked ? 'Kilitli' : !it.visible ? 'Gizli' : KIND_LABEL[kind];
          return `<li data-id="${it.id}" class="${editor.selection.includes(it) ? 'on' : ''} ${it.visible ? '' : 'off'} ${it.locked ? 'locked' : ''} ${openSwipe === String(it.id) ? 'swiped' : ''}">
            <div class="l-acts">
              <button type="button" data-act="dup" tabindex="-1">${icon('copy')}Çoğalt</button>
              <button type="button" data-act="del" tabindex="-1">${icon('trash')}Sil</button>
            </div>
            <div class="l-row">
              <span class="grip" title="Sürükleyerek sırasını değiştir" aria-hidden="true">${icon('grip')}</span>
              <i class="thumb" style="color:${esc(layerColor(it))}">${icon(KIND_ICON[kind])}</i>
              <span class="meta"><span class="name">${esc(layerName(it))}</span><small>${sub}</small></span>
              <button type="button" class="l-btn" data-act="vis" title="${it.visible ? 'Gizle' : 'Göster'}" aria-label="${it.visible ? 'Gizle' : 'Göster'}">${icon(it.visible ? 'eye' : 'eyeOff')}</button>
              <button type="button" class="l-btn" data-act="lock" title="${it.locked ? 'Kilidi aç' : 'Kilitle'}" aria-label="${it.locked ? 'Kilidi aç' : 'Kilitle'}">${icon(it.locked ? 'lock' : 'unlock')}</button>
            </div>
          </li>`;
        })
        .join('')
    : '<li class="none">Henüz katman yok. Çalışma alanına bir şey çiz.</li>';
}

const itemById = (id: string | undefined) => editor.layers().find((i) => String(i.id) === id);

function toggleInSelection(item: paper.Item) {
  if (!item.visible || item.locked) { toast('Seçmek için bu katmanı göster ve kilidini aç.'); return; }
  editor.select(editor.selection.includes(item) ? editor.selection.filter((i) => i !== item) : [...editor.selection, item]);
}

/** Bir dokunuş kaydırma, uzun basma ya da sürükleme ile bittiyse ardından gelen tıklama yok sayılır. */
let swallowClick = false;

layersEl.addEventListener('click', (e) => {
  if (swallowClick) { swallowClick = false; return; }
  const el = e.target as HTMLElement;
  const li = el.closest<HTMLLIElement>('li[data-id]');
  const item = itemById(li?.dataset.id);
  if (!item || !li) return;
  const act = el.closest<HTMLButtonElement>('[data-act]')?.dataset.act;
  if (act === 'vis') return editor.setItemVisible(item, !item.visible);
  if (act === 'lock') return editor.setItemLocked(item, !item.locked);
  if (act === 'dup' || act === 'del') {
    openSwipe = null;
    if (item.locked) { toast('Önce kilidini aç.'); syncLayers(); return; }
    editor.select([item]);
    if (act === 'dup') editor.duplicate();
    else { editor.remove(); toast('Katman silindi. Geri almak için Geri al’a bas.'); }
    return;
  }
  if (openSwipe) { openSwipe = null; syncLayers(); return; }
  if (e.shiftKey) return toggleInSelection(item);
  if (!item.visible || item.locked) { toast('Seçmek için bu katmanı göster ve kilidini aç.'); return; }
  editor.select([item]);
});

layersEl.addEventListener('dblclick', (e) => {
  const name = (e.target as HTMLElement).closest<HTMLElement>('.name');
  const li = name?.closest<HTMLLIElement>('li[data-id]');
  const item = itemById(li?.dataset.id);
  if (!name || !item || name.isContentEditable) return;
  name.contentEditable = 'plaintext-only';
  if (name.contentEditable !== 'plaintext-only') name.contentEditable = 'true'; // older Firefox
  name.focus();
  getSelection()?.selectAllChildren(name);
  const finish = (save: boolean) => {
    name.removeAttribute('contenteditable');
    if (save) editor.renameItem(item, name.textContent ?? '');
    else syncLayers();
  };
  name.addEventListener('keydown', (k) => {
    k.stopPropagation();
    if (k.key === 'Enter') { k.preventDefault(); name.blur(); }
    if (k.key === 'Escape') { name.dataset.cancel = '1'; name.blur(); }
  });
  name.addEventListener('blur', () => finish(!name.dataset.cancel), { once: true });
});

// Satırda parmak hareketleri: tutamaçtan sürükle (sıra), sola kaydır (Çoğalt/Sil), uzun bas (seçime ekle).
let layerDrag: { item: paper.Item; li: HTMLLIElement; ghost: HTMLElement; hole: HTMLElement; startY: number; top: number; slot: number } | null = null;
let layerGesture: { li: HTMLLIElement; id: string; x: number; y: number; mode: 'wait' | 'swipe' | 'scroll'; wasOpen: boolean; offset: number; timer: number } | null = null;

layersEl.addEventListener('pointerdown', (e) => {
  const el = e.target as HTMLElement;
  const li = el.closest<HTMLLIElement>('li[data-id]');
  if (!li || e.button > 0 || el.closest('[contenteditable]')) return;
  const item = itemById(li.dataset.id);
  if (!item) return;
  if (el.closest('.grip')) {
    e.preventDefault();
    startLayerDrag(e, li, item);
    return;
  }
  if (el.closest('[data-act]')) return;
  const id = li.dataset.id!;
  if (openSwipe && openSwipe !== id) { openSwipe = null; layersEl.querySelectorAll('li.swiped').forEach((x) => x.classList.remove('swiped')); }
  layerGesture = {
    li, id, x: e.clientX, y: e.clientY, mode: 'wait', wasOpen: openSwipe === id, offset: 0,
    timer: window.setTimeout(() => {
      // Uzun basış: kıpırdamadan yarım saniye tutunca seçime ekler / çıkarır.
      if (layerGesture?.mode !== 'wait') return;
      layerGesture = null;
      swallowClick = true;
      navigator.vibrate?.(15);
      toggleInSelection(item);
    }, 500),
  };
});

layersEl.addEventListener('pointermove', (e) => {
  if (layerDrag) return moveLayerDrag(e);
  const g = layerGesture;
  if (!g) return;
  const dx = e.clientX - g.x;
  const dy = e.clientY - g.y;
  if (g.mode === 'wait') {
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
    clearTimeout(g.timer);
    g.mode = Math.abs(dx) > Math.abs(dy) ? 'swipe' : 'scroll';
    if (g.mode === 'swipe') {
      g.li.setPointerCapture(e.pointerId);
      g.li.classList.add('swiping');
    }
  }
  if (g.mode !== 'swipe') return;
  g.offset = swipeOffset(dx, g.wasOpen);
  // Satır yerinde kalır; Çoğalt ve Sil sağdan kayarak göz ve kilidin üstüne gelir.
  g.li.querySelector<HTMLElement>('.l-acts')!.style.transform = `translateX(${SWIPE_WIDTH + g.offset}px)`;
});

function endLayerGesture() {
  const g = layerGesture;
  layerGesture = null;
  if (!g) return;
  clearTimeout(g.timer);
  if (g.mode !== 'swipe') return;
  swallowClick = true;
  setTimeout(() => (swallowClick = false), 400);
  g.li.querySelector<HTMLElement>('.l-acts')!.style.transform = '';
  g.li.classList.remove('swiping');
  const open = swipeSettles(g.offset);
  openSwipe = open ? g.id : null;
  g.li.classList.toggle('swiped', open);
}

layersEl.addEventListener('pointerup', (e) => { if (layerDrag) endLayerDrag(e); else endLayerGesture(); });
layersEl.addEventListener('pointercancel', () => { if (layerDrag) cancelLayerDrag(); else endLayerGesture(); });

function startLayerDrag(e: PointerEvent, li: HTMLLIElement, item: paper.Item) {
  const r = li.getBoundingClientRect();
  const list = layersEl.getBoundingClientRect();
  const ghost = li.cloneNode(true) as HTMLElement;
  ghost.classList.add('ghost');
  ghost.style.width = `${r.width}px`;
  const hole = document.createElement('li');
  hole.className = 'hole';
  hole.textContent = 'Buraya bırak';
  hole.style.height = `${r.height}px`;
  li.after(hole);
  li.hidden = true;
  layersEl.append(ghost);
  layersEl.setPointerCapture(e.pointerId);
  layerDrag = { item, li, ghost, hole, startY: e.clientY, top: r.top - list.top + layersEl.scrollTop, slot: -1 };
  openSwipe = null;
  moveLayerDrag(e);
}

function moveLayerDrag(e: PointerEvent) {
  const d = layerDrag!;
  const maxTop = Math.max(0, layersEl.scrollHeight - d.li.offsetHeight - 8);
  d.ghost.style.transform = `translateY(${Math.max(4, Math.min(maxTop, d.top + e.clientY - d.startY))}px) rotate(-1deg)`;
  const rows = [...layersEl.querySelectorAll<HTMLLIElement>('li[data-id]:not(.ghost)')].filter((x) => x !== d.li);
  const slot = dropSlot(rows.map((x) => { const r = x.getBoundingClientRect(); return r.top + r.height / 2; }), e.clientY);
  if (slot === d.slot) return;
  d.slot = slot;
  if (slot < rows.length) rows[slot].before(d.hole);
  else rows[rows.length - 1]?.after(d.hole);
}

function finishLayerDrag() {
  const d = layerDrag!;
  layerDrag = null;
  d.ghost.remove();
  d.hole.remove();
  d.li.hidden = false;
  swallowClick = true;
  setTimeout(() => (swallowClick = false), 400);
  return d;
}

function endLayerDrag(_e: PointerEvent) {
  const d = finishLayerDrag();
  const others = editor.layers().length - 1;
  editor.moveItem(d.item, slotToStackIndex(d.slot, others));
  syncLayers();
}

function cancelLayerDrag() {
  finishLayerDrag();
  syncLayers();
}

// Başka yere dokununca açık kaydırma kapanır.
document.addEventListener('pointerdown', (e) => {
  if (openSwipe && !(e.target as HTMLElement).closest?.(`#layers li[data-id="${openSwipe}"]`)) {
    openSwipe = null;
    layersEl.querySelectorAll('li.swiped').forEach((x) => x.classList.remove('swiped'));
  }
});

// ---------------------------------------------------------------- reference image

const REF_KEY = 'iconprism:ref';
const refOpacity = $<HTMLInputElement>('ref-opacity');
const refShow = $<HTMLInputElement>('ref-show');

function syncReference() {
  const has = !!editor.reference.src;
  $('ref-btn').querySelector<HTMLElement>('.dot')!.hidden = !has;
  $('add-dot').hidden = !has;
  if (!has) closeMenus();
  refOpacity.value = String(editor.reference.opacity);
  $('ref-opacity-val').textContent = `${Math.round(editor.reference.opacity * 100)}%`;
  refShow.checked = editor.reference.visible;
  $('ref-bar').hidden = !editor.refEditing;
  $('ref-move').classList.toggle('on', editor.refEditing);
}

function saveReference() {
  try {
    if (editor.reference.src) localStorage.setItem(REF_KEY, JSON.stringify(editor.reference));
    else localStorage.removeItem(REF_KEY);
  } catch {
    toast('Referans resim, sayfa yenilendikten sonra saklanamayacak kadar büyük ama şimdi kullanabilirsin.');
  }
}

/** Reads an image and shrinks it to at most 1600 px as WebP, so it fits in browser storage. */
async function readImage(file: File): Promise<string> {
  const original = await readDataUrl(file);
  try {
    const img = new Image();
    img.src = original;
    await img.decode();
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * scale));
    c.height = Math.max(1, Math.round(img.naturalHeight * scale));
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    const small = c.toDataURL('image/webp', 0.85);
    return small.startsWith('data:image/webp') && small.length < original.length ? small : original;
  } catch {
    return original;
  }
}

function readDataUrl(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(file);
  });
}

async function setReferenceFile(file: File | undefined) {
  if (!file) return;
  if (!file.type.startsWith('image/')) { toast('Bir resim dosyası seç (PNG, JPG, WebP, GIF veya SVG).'); return; }
  let src: string;
  try {
    src = await readImage(file);
  } catch {
    toast('Bu resim okunamadı.');
    return;
  }
  editor.setReference(src);
  saveReference();
  // Open the controls right away so opacity, move and resize are easy to find.
  const menu = $('ref-menu');
  closeMenus(menu);
  menu.hidden = false;
  $('ref-btn').setAttribute('aria-expanded', 'true');
}

editor.onReference = syncReference;
editor.onReferenceChange = saveReference;
$('ref-move').addEventListener('click', () => {
  closeMenus();
  editor.editReference(!editor.refEditing);
});
$('ref-done').addEventListener('click', () => editor.editReference(false));
$('ref-fit').addEventListener('click', () => editor.fitReference('contain'));
$('ref-fill').addEventListener('click', () => editor.fitReference('cover'));
for (const id of ['ref-file', 'ref-replace']) {
  $<HTMLInputElement>(id).addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    setReferenceFile(input.files?.[0]).catch(showError);
    input.value = '';
  });
}
refOpacity.addEventListener('input', () => { editor.setReferenceStyle(Number(refOpacity.value), refShow.checked); });
refOpacity.addEventListener('change', saveReference);
refShow.addEventListener('change', () => { editor.setReferenceStyle(Number(refOpacity.value), refShow.checked); saveReference(); });
$('ref-remove').addEventListener('click', () => { editor.setReference(null); saveReference(); });

try {
  const saved = JSON.parse(localStorage.getItem(REF_KEY) ?? 'null');
  if (saved?.src) {
    editor.setReferenceStyle(saved.opacity ?? 0.4, saved.visible ?? true);
    editor.setReference(saved.src, Array.isArray(saved.matrix) ? saved.matrix : null);
  }
} catch { /* ignore a broken saved reference */ }
syncReference();

// ---------------------------------------------------------------- drag and drop

const drop = $('drop');
let dragDepth = 0;
const hasFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
window.addEventListener('dragenter', (e) => { if (hasFiles(e)) { dragDepth++; drop.hidden = false; } });
window.addEventListener('dragleave', (e) => { if (hasFiles(e) && --dragDepth <= 0) { dragDepth = 0; drop.hidden = true; } });
window.addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
window.addEventListener('drop', async (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  dragDepth = 0;
  drop.hidden = true;
  const file = e.dataTransfer?.files[0];
  if (!file) return;
  if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
    try {
      editor.importSVG(await file.text());
      toast(`${file.name} içe aktarıldı`);
    } catch (err) {
      toast((err as Error).message);
    }
  } else if (/\.(ttf|otf|woff)$/i.test(file.name)) {
    toast('Bir yazı tipini kullanmak için metin aracını seç ve Yazı tipi yükle’ye bas.');
  } else {
    setReferenceFile(file).catch(showError);
  }
});

// ---------------------------------------------------------------- AI

const aiDialog = $<HTMLDialogElement>('ai-dialog');
const aiSettingsDialog = $<HTMLDialogElement>('ai-settings');
const aiPrompt = $<HTMLTextAreaElement>('ai-prompt');
const aiGo = $<HTMLButtonElement>('ai-go');
const aiStatus = $('ai-status');
let aiSettings: AiSettings | null = loadSettings();
let aiMode: 'generate' | 'edit' = 'generate';
let aiRun: AbortController | null = null;
let aiResult: string | null = null;
let openAiAfterSettings = false;

const providerOf = (id: string) => PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0];

function syncAiDialog() {
  $('ai-mode').querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.classList.toggle('on', b.dataset.v === aiMode));
  const empty = editor.layers().length === 0;
  $('ai-mode').querySelector<HTMLButtonElement>('[data-v="edit"]')!.disabled = empty;
  aiPrompt.placeholder =
    aiMode === 'edit'
      ? 'Neyin değişeceğini yaz, örn. mavi geçişli yap, köşeleri yuvarla, şimşeği büyüt'
      : 'İkonu tarif et, örn. şimşekli sevimli bir bulut, mavi geçişli';
  aiGo.textContent = aiRun ? 'Vazgeç' : aiMode === 'edit' ? 'Değişikliği uygula' : 'Oluştur';
  aiGo.classList.toggle('primary', !aiRun);
  $('ai-model-line').innerHTML = aiSettings
    ? `Model: <b>${esc(aiSettings.model)}</b> (${esc(providerOf(aiSettings.provider).name)} üzerinden). Her istek sağlayıcın tarafından senin hesabına faturalanır.`
    : '';
}

$('ai-examples').innerHTML = EXAMPLES.map((e) => `<button type="button" class="chip">${esc(e)}</button>`).join('');
$('ai-examples').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (!b) return;
  aiMode = 'generate';
  aiPrompt.value = b.textContent ?? '';
  syncAiDialog();
  aiPrompt.focus();
});
$('ai-mode').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
  if (!b || b.disabled) return;
  aiMode = b.dataset.v as 'generate' | 'edit';
  syncAiDialog();
});

async function runAi() {
  if (aiRun) { aiRun.abort(); return; }
  if (!isReady(aiSettings)) { openAiSettings(true); return; }
  const request = aiPrompt.value.trim();
  if (!request) { toast(aiMode === 'edit' ? 'Önce neyin değişeceğini yaz.' : 'Önce ikonu tarif et.'); aiPrompt.focus(); return; }
  const settings = aiSettings;
  if (insecureKeyUrl(settings)) { aiStatus.textContent = INSECURE; return; }
  aiRun = new AbortController();
  $('ai-result').hidden = true;
  const started = Date.now();
  const tick = window.setInterval(() => (aiStatus.textContent = `Çiziliyor… ${Math.round((Date.now() - started) / 1000)} sn. Bu bir dakika kadar sürebilir.`), 500);
  aiStatus.textContent = 'Çiziliyor…';
  syncAiDialog();
  try {
    const messages = buildMessages(aiMode, request, aiMode === 'edit' ? editor.toSVG() : undefined);
    // Give up after three minutes; Cancel aborts sooner.
    const reply = await chat(settings, messages, AbortSignal.any([aiRun.signal, AbortSignal.timeout(180000)]));
    const svg = extractSvg(reply);
    if (!svg) throw new Error('Model SVG olmadan yanıt verdi. Tekrar dene ya da YZ ayarlarından daha güçlü bir model seç.');
    aiResult = sanitizeSvg(svg);
    // Shown through <img> so nothing in the SVG can run, even after sanitising.
    const holder = $('ai-preview');
    const img = new Image();
    img.alt = '';
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(aiResult);
    holder.replaceChildren(img);
    $('ai-result').hidden = false;
    $('ai-add').hidden = aiMode === 'edit';
    aiStatus.textContent = `${Math.round((Date.now() - started) / 1000)} sn’de bitti.`;
  } catch (err) {
    aiStatus.textContent = (err as Error).name === 'AbortError' ? 'İptal edildi.' : (err as Error).message;
  } finally {
    clearInterval(tick);
    aiRun = null;
    syncAiDialog();
  }
}

aiGo.addEventListener('click', runAi);
aiPrompt.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); runAi(); }
});
$('ai-retry').addEventListener('click', runAi);

function useAiResult(mode: 'replace' | 'add') {
  if (!aiResult) return;
  if (editing) cancelText();
  try {
    editor.placeIconSvg(aiResult, mode);
    aiDialog.close();
    toast(mode === 'replace' ? 'İkon yerleştirildi. Geri al önceki hâlini getirir.' : 'Çizim üste eklendi.');
  } catch (err) {
    toast((err as Error).message);
  }
}
$('ai-apply').addEventListener('click', () => useAiResult('replace'));
$('ai-add').addEventListener('click', () => useAiResult('add'));

function openAi() {
  if (!isReady(aiSettings)) { openAiSettings(true); return; }
  if (editor.layers().length === 0) aiMode = 'generate';
  syncAiDialog();
  aiDialog.showModal();
  aiPrompt.focus();
}
$('ai-btn').addEventListener('click', openAi);
$('ai-settings-btn').addEventListener('click', () => { aiDialog.close(); openAiSettings(true); });
aiDialog.addEventListener('close', () => {
  aiRun?.abort();
  const img = $('ai-preview').querySelector('img');
  if (img) URL.revokeObjectURL(img.src);
  $('ai-preview').replaceChildren();
  $('ai-result').hidden = true;
  aiResult = null;
});

// AI settings
const aiProvider = $<HTMLSelectElement>('ai-provider');
const aiBase = $<HTMLInputElement>('ai-base');
const aiKey = $<HTMLInputElement>('ai-key');
const aiModel = $<HTMLInputElement>('ai-model');
const aiRemember = $<HTMLInputElement>('ai-remember');
const aiTestStatus = $('ai-test-status');
aiProvider.innerHTML = PROVIDERS.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('');

/** Keys typed for each provider in this dialog, so switching provider never carries a key across. */
const keysByProvider = new Map<string, string>();
let modelsRequest = 0;

/** A key may only travel over HTTPS, except to this computer. */
function insecureKeyUrl(s: AiSettings): boolean {
  if (!s.apiKey) return false;
  try {
    const u = new URL(s.baseUrl);
    return u.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
  } catch {
    return false;
  }
}
const INSECURE = 'Bu adres http:// kullanıyor, anahtarın şifresiz gider. https:// adresi kullan ya da anahtarı kaldır.';

function formSettings(): AiSettings {
  return { provider: aiProvider.value, baseUrl: aiBase.value.trim(), apiKey: aiKey.value.trim(), model: aiModel.value.trim(), remember: aiRemember.checked };
}

function syncProvider(resetUrl: boolean) {
  const p = providerOf(aiProvider.value);
  $('ai-provider-note').textContent = p.note;
  if (resetUrl) aiBase.value = p.baseUrl;
  $('ai-base-field').hidden = !!p.baseUrl && p.id !== 'custom' && !p.baseUrl.includes('localhost');
  const link = $<HTMLAnchorElement>('ai-key-link');
  link.hidden = !p.keyUrl;
  if (p.keyUrl) link.href = p.keyUrl;
  aiKey.placeholder = p.needsKey ? 'API anahtarını yapıştır' : 'Bu sağlayıcı için gerekmez';
}

function openAiSettings(thenOpenAi: boolean) {
  openAiAfterSettings = thenOpenAi;
  const s = aiSettings;
  aiProvider.value = s?.provider ?? 'openrouter';
  syncProvider(!s);
  keysByProvider.clear();
  if (s) {
    aiBase.value = s.baseUrl;
    aiKey.value = s.apiKey;
    aiModel.value = s.model;
    aiRemember.checked = s.remember;
    keysByProvider.set(s.provider, s.apiKey);
  } else {
    aiKey.value = '';
    aiModel.value = '';
    aiRemember.checked = false;
  }
  aiTestStatus.textContent = '';
  aiSettingsDialog.showModal();
  // OpenRouter lists its models without a key, so the model box can fill in right away.
  if (!s && aiProvider.value === 'openrouter') loadModels(true);
}

let lastProvider = '';
aiProvider.addEventListener('focus', () => (lastProvider = aiProvider.value));
aiProvider.addEventListener('change', () => {
  // Park the key under the provider it was typed for; show only this provider's key.
  if (lastProvider) keysByProvider.set(lastProvider, aiKey.value.trim());
  aiKey.value = keysByProvider.get(aiProvider.value) ?? '';
  lastProvider = aiProvider.value;
  syncProvider(true);
  aiModel.value = '';
  $('ai-models').innerHTML = '';
  aiTestStatus.textContent = '';
  if (aiProvider.value === 'openrouter') loadModels(true);
});

async function loadModels(quiet = false) {
  const s = formSettings();
  if (insecureKeyUrl(s)) { aiTestStatus.textContent = INSECURE; return; }
  const request = ++modelsRequest;
  aiTestStatus.textContent = 'Modeller yükleniyor…';
  try {
    // The automatic list (OpenRouter) needs no key, so none is sent.
    const ids = await listModels(quiet ? { ...s, apiKey: '' } : s);
    // A newer request, or a provider switch, makes this answer stale.
    if (request !== modelsRequest || s.provider !== aiProvider.value) return;
    $('ai-models').innerHTML = ids.map((id) => `<option value="${esc(id)}"></option>`).join('');
    if (!aiModel.value) aiModel.value = suggestModel(ids);
    aiTestStatus.textContent = `${ids.length} model var. Listede aramak için yaz.`;
  } catch (err) {
    if (request === modelsRequest) aiTestStatus.textContent = quiet ? '' : (err as Error).message;
  }
}
$('ai-load-models').addEventListener('click', () => loadModels());

$('ai-test').addEventListener('click', async () => {
  const s = formSettings();
  if (!isReady(s)) { aiTestStatus.textContent = 'Önce anahtarı ve modeli doldur.'; return; }
  if (insecureKeyUrl(s)) { aiTestStatus.textContent = INSECURE; return; }
  aiTestStatus.textContent = 'Deneniyor…';
  try {
    await chat(s, [{ role: 'user', content: 'Reply with the single word: ok' }], AbortSignal.timeout(30000));
    aiTestStatus.textContent = 'Bağlandı.';
  } catch (err) {
    aiTestStatus.textContent = (err as Error).message;
  }
});

$('ai-save').addEventListener('click', (e) => {
  e.preventDefault();
  const s = formSettings();
  const p = providerOf(s.provider);
  if (!s.baseUrl) { aiTestStatus.textContent = 'Temel adresi (Base URL) gir.'; return; }
  if (p.needsKey && !s.apiKey) { aiTestStatus.textContent = 'API anahtarını yapıştır.'; return; }
  if (!s.model) { aiTestStatus.textContent = 'Bir model seç (Modelleri yükle’ye bas).'; return; }
  if (insecureKeyUrl(s)) { aiTestStatus.textContent = INSECURE; return; }
  aiSettings = s;
  saveSettings(s);
  aiSettingsDialog.close();
  if (openAiAfterSettings) openAi();
});

// ---------------------------------------------------------------- top bar menus

// Phone menu: each item clicks the real control, so behaviour stays in one place.
// Registered before the generic menu handlers so it can stop them closing a panel it just opened.
for (const id of ['more-menu', 'add-menu'])
  $(id).addEventListener('click', (e) => {
    const item = (e.target as HTMLElement).closest<HTMLElement>('[data-proxy]');
    if (!item) return;
    e.stopImmediatePropagation();
    closeMenus();
    document.getElementById(item.dataset.proxy!)?.click();
  });

function closeMenus(except?: HTMLElement) {
  document.querySelectorAll<HTMLElement>('.menu').forEach((m) => {
    if (m === except) return;
    m.hidden = true;
    document.querySelector(`[data-menu="${m.id}"]`)?.setAttribute('aria-expanded', 'false');
    if (m.id === 'ref-menu') $('ref-btn').setAttribute('aria-expanded', 'false');
  });
}
document.querySelectorAll<HTMLButtonElement>('[data-menu]').forEach((btn) =>
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const menu = $(btn.dataset.menu!);
    closeMenus(menu);
    menu.hidden = !menu.hidden;
    btn.setAttribute('aria-expanded', String(!menu.hidden));
  }),
);
// Picking an item (or a file) closes the menu; clicks elsewhere and Esc do too.
document.querySelectorAll('.menu').forEach((m) => {
  m.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('button')) closeMenus(); });
  m.addEventListener('change', (e) => { if ((e.target as HTMLInputElement).type === 'file') closeMenus(); });
  m.addEventListener('keydown', (e) => {
    const k = e as KeyboardEvent;
    if ((k.key === 'Enter' || k.key === ' ') && (k.target as HTMLElement).matches('label')) {
      k.preventDefault();
      (k.target as HTMLElement).querySelector('input')?.click();
    }
  });
});
document.addEventListener('click', (e) => { if (!(e.target as HTMLElement).closest('.menu')) closeMenus(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenus(); });
$('dl-set').addEventListener('click', () => $('export').click());

// No reference yet: the button picks a file. With one: it opens Show, Fade, Replace and Remove.
$('ref-btn').addEventListener('click', (e) => {
  e.stopPropagation();
  if (!editor.reference.src) { $<HTMLInputElement>('ref-file').click(); return; }
  const menu = $('ref-menu');
  closeMenus(menu);
  menu.hidden = !menu.hidden;
  $('ref-btn').setAttribute('aria-expanded', String(!menu.hidden));
});

// ---------------------------------------------------------------- projelerim

const projectsDialog = $<HTMLDialogElement>('projects-dialog');
const projectsList = $('projects-list');
let projectId = '';
let saveTimer = 0;

const thumb = () => {
  try {
    return $<HTMLCanvasElement>('mini-ios').toDataURL('image/png');
  } catch {
    return undefined;
  }
};

/** O anki projeyi hemen kaydeder (proje değiştirmeden önce de çağrılır). */
function flushProject() {
  clearTimeout(saveTimer);
  if (!projectId) return;
  try {
    saveProject(projectId, editor.snapshot(), thumb());
  } catch {
    toast('Proje kaydedilemedi: bu cihazın depolaması dolu. Eski projeleri silmeyi ya da .icon olarak yedeklemeyi dene.');
  }
}
function scheduleProjectSave() {
  clearTimeout(saveTimer);
  // Küçük resim, önizleme çizildikten sonra alınsın.
  saveTimer = window.setTimeout(flushProject, 900);
}

/** Uygulama adı alanları proje adını izler. */
function showProjectName() {
  const name = projectMeta(projectId)?.name ?? 'İkonum';
  $('project-name').textContent = name;
  $<HTMLInputElement>('x-name').value = name;
  $<HTMLInputElement>('device-name').value = name;
}

function openProject(id: string) {
  const snap = readProject(id);
  if (!snap) { toast('Bu proje açılamadı.'); return; }
  flushProject();
  try {
    if (editing) cancelText();
    editor.openSnapshot(snap);
  } catch (err) {
    showError(err);
    return;
  }
  projectId = id;
  setCurrentProject(id);
  showProjectName();
}

function addProject(name: string, snap: string): boolean {
  flushProject();
  try {
    const meta = createProject(name, snap);
    if (editing) cancelText();
    editor.openSnapshot(snap);
    projectId = meta.id;
    setCurrentProject(meta.id);
    showProjectName();
    return true;
  } catch {
    toast('Yeni proje için yer yok: bu cihazın depolaması dolu. Eski projeleri silmeyi dene.');
    return false;
  }
}

function newProject() {
  projectsDialog.close();
  if (addProject(freeName(), BLANK)) openTemplates(false);
}

function renderProjects() {
  const list = listProjects();
  const date = (ms: number) => new Date(ms).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  projectsList.innerHTML = list
    .map(
      (p) => `<li class="${p.id === projectId ? 'on' : ''}" data-id="${p.id}">
        <button type="button" class="p-open" data-act="open" title="Aç">${p.thumb ? `<img src="${p.thumb}" alt="">` : '<span class="p-empty"></span>'}</button>
        <div class="p-info">
          <input class="p-name" value="${esc(p.name)}" maxlength="60" aria-label="Proje adı" spellcheck="false">
          <small>${p.id === projectId ? 'Açık · ' : ''}${date(p.updated)}</small>
        </div>
        <div class="p-acts">
          <button type="button" class="icon-btn mini" data-act="save" title=".icon olarak kaydet">${icon('download')}</button>
          <button type="button" class="icon-btn mini" data-act="dup" title="Çoğalt">${icon('copy')}</button>
          <button type="button" class="icon-btn mini danger" data-act="del" title="Sil">${icon('trash')}</button>
        </div>
      </li>`,
    )
    .join('');
}

function openProjects() {
  flushProject();
  renderProjects();
  projectsDialog.showModal();
}
$('project-chip').addEventListener('click', openProjects);
$('brand-btn').addEventListener('click', openProjects);

let pendingDelete = '';
projectsList.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
  const li = (e.target as HTMLElement).closest<HTMLElement>('li[data-id]');
  if (!b || !li) return;
  const id = li.dataset.id!;
  const meta = projectMeta(id);
  if (!meta) return;
  switch (b.dataset.act) {
    case 'open':
      if (id !== projectId) openProject(id);
      projectsDialog.close();
      break;
    case 'save': {
      if (id === projectId) flushProject();
      const snap = readProject(id);
      if (snap) download(projectFile(meta.name, snap), `${slug(meta.name)}.icon`);
      break;
    }
    case 'dup':
      if (id === projectId) flushProject();
      if (!duplicateProject(id)) toast('Çoğaltılamadı.');
      renderProjects();
      break;
    case 'del':
      // İkinci dokunuşta siler: yanlışlıkla silmeye karşı.
      if (pendingDelete !== id) {
        pendingDelete = id;
        toast(`“${meta.name}” silinsin mi? Silmek için çöp kutusuna tekrar dokun.`);
        setTimeout(() => { if (pendingDelete === id) pendingDelete = ''; }, 4000);
        return;
      }
      pendingDelete = '';
      deleteProject(id);
      if (id === projectId) {
        projectId = '';
        const next = listProjects()[0];
        if (next) openProject(next.id);
        else addProject(freeName(), BLANK);
      }
      renderProjects();
      toast(`“${meta.name}” silindi.`);
      break;
  }
});
projectsList.addEventListener('change', (e) => {
  const input = (e.target as HTMLElement).closest<HTMLInputElement>('.p-name');
  const id = input?.closest<HTMLElement>('li[data-id]')?.dataset.id;
  if (!input || !id) return;
  renameProject(id, input.value);
  if (id === projectId) showProjectName();
  renderProjects();
});
projectsList.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.target as HTMLElement).matches('.p-name')) { e.preventDefault(); (e.target as HTMLInputElement).blur(); }
});
$('p-new').addEventListener('click', newProject);
$<HTMLInputElement>('p-open-file').addEventListener('change', async (e) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    const { name, snap } = parseProjectFile(await file.text(), file.name.replace(/\.(icon|json)$/i, ''));
    if (addProject(freeName(name), snap)) {
      projectsDialog.close();
      toast(`“${name}” açıldı.`);
    }
  } catch (err) {
    toast((err as Error).message);
  }
});
// Uygulama adı değişince proje adı da değişsin.
for (const id of ['x-name', 'device-name']) {
  $<HTMLInputElement>(id).addEventListener('change', (e) => {
    const v = (e.target as HTMLInputElement).value.trim();
    if (v && projectId) { renameProject(projectId, v); showProjectName(); }
  });
}

// İlk açılış: projeler yoksa o anki çalışma "İkonum" olur; varsa son açık proje.
(() => {
  const list = listProjects();
  const cur = currentProject();
  try {
    if (cur && list.some((p) => p.id === cur)) projectId = cur;
    else if (list.length) {
      projectId = list[0].id;
      const snap = readProject(projectId);
      if (snap) editor.openSnapshot(snap);
    } else projectId = createProject(freeName(), editor.snapshot()).id;
    setCurrentProject(projectId);
  } catch {
    projectId = '';
  }
  showProjectName();
})();

// ---------------------------------------------------------------- paletler

const paletteDialog = $<HTMLDialogElement>('palette-dialog');
const palSelect = $<HTMLSelectElement>('pal-select');
const palName = $<HTMLInputElement>('pal-name');
const palPick = $<HTMLInputElement>('pal-pick');
const palHex = $<HTMLInputElement>('pal-hex');

function renderPaletteDialog() {
  const p = activePalette();
  const preset = isPreset(p.id);
  const opt = (x: { id: string; name: string }) => `<option value="${x.id}"${x.id === p.id ? ' selected' : ''}>${esc(x.name)}</option>`;
  palSelect.innerHTML = `<optgroup label="Paletlerim">${listPalettes().map(opt).join('')}</optgroup><optgroup label="Hazır paletler">${PRESETS.map(opt).join('')}</optgroup>`;
  palName.value = p.name;
  palName.disabled = preset;
  $('pal-preset-note').hidden = !preset;
  $('pal-copy').hidden = !preset;
  $<HTMLButtonElement>('pal-add').disabled = preset;
  $('pal-colors').innerHTML = p.colors.length
    ? p.colors.map((c) => preset
        ? `<span class="sw big" style="--c:${c}" title="${c}"></span>`
        : `<button type="button" class="sw big" data-c="${c}" style="--c:${c}" title="${c} rengini sil"><span>×</span></button>`).join('')
    : '<p class="muted small">Bu palette henüz renk yok.</p>';
  $<HTMLButtonElement>('pal-delete').disabled = preset || listPalettes().length <= 1;
  renderGenerator();
}

// Palet üretici: ana renk + uyum + renk sayısı.
const genBase = $<HTMLInputElement>('gen-base');
const genHex = $<HTMLInputElement>('gen-hex');
const genHarmony = $<HTMLSelectElement>('gen-harmony');
const genCount = $<HTMLInputElement>('gen-count');
genHarmony.innerHTML = HARMONIES.map((h) => `<option value="${h.id}">${h.label}</option>`).join('');
genHarmony.value = 'analog';
let genColors: string[] = [];
function renderGenerator() {
  genColors = generatePalette(genBase.value, genHarmony.value as Harmony, Number(genCount.value));
  $('gen-count-val').textContent = genCount.value;
  $('gen-preview').innerHTML = genColors.map((c) => `<span class="sw big" style="--c:${c}" title="${c}"></span>`).join('');
}
genBase.addEventListener('input', () => { genHex.value = genBase.value; renderGenerator(); });
genHex.addEventListener('change', () => {
  const v = genHex.value.trim().replace(/^#?/, '#');
  if (/^#[0-9a-f]{6}$/i.test(v)) genBase.value = v.toLowerCase();
  genHex.value = genBase.value;
  renderGenerator();
});
genHarmony.addEventListener('change', renderGenerator);
genCount.addEventListener('input', renderGenerator);
$('gen-random').addEventListener('click', () => {
  const h = Math.floor(Math.random() * 360);
  const c = document.createElement('canvas').getContext('2d')!;
  c.fillStyle = `hsl(${h} ${55 + Math.random() * 30}% ${40 + Math.random() * 20}%)`;
  genBase.value = c.fillStyle as string;
  genHex.value = genBase.value;
  renderGenerator();
});
$('gen-save').addEventListener('click', () => {
  const label = HARMONIES.find((h) => h.id === genHarmony.value)?.label.split(' (')[0] ?? 'Üretilen';
  savePalette(`${label} ${genColors.length}`, genColors);
  toast('Palet kaydedildi ve etkin yapıldı. Renk kutularının altında görünüyor.');
});
$('pal-copy').addEventListener('click', () => {
  if (copyPalette(activePalette().id)) toast('Kopya Paletlerim’e eklendi; artık düzenleyebilirsin.');
});

// Arka plan için hazır geçişler.
/** Arka plan için hazır seçenekler: iki düz renk ve hazır geçişler. Hepsi aynı boyutta küçük kutular. */
const BG_SOLIDS = [{ name: 'Beyaz', color: '#ffffff' }, { name: 'Siyah', color: '#111111' }];
$('bg-presets').innerHTML =
  BG_SOLIDS.map((c, i) => `<button type="button" class="bg-preset" data-s="${i}" title="${c.name}" aria-label="${c.name}" style="--a:${c.color};--b:${c.color}"></button>`).join('') +
  BG_GRADIENTS.map(
    (g, i) => `<button type="button" class="bg-preset" data-i="${i}" title="${esc(g.name)}" aria-label="${esc(g.name)}" style="--a:${g.colors[0]};--b:${g.colors[1]}"></button>`,
  ).join('');
$('bg-presets').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.bg-preset');
  if (!b) return;
  const cur = editor.background.fill;
  if (b.dataset.s) {
    editor.setBackground({ enabled: true, fill: { ...cur, type: 'solid', color: BG_SOLIDS[Number(b.dataset.s)].color } });
    return;
  }
  const g = BG_GRADIENTS[Number(b.dataset.i)];
  const angle = cur.type === 'linear' ? cur.angle : 90;
  editor.setBackground({ enabled: true, fill: { type: 'linear', color: g.colors[0], color2: g.colors[1], angle } });
});
/** Şu anki arka plana uyan hazır kutuyu işaretler. */
function syncBgPresets() {
  const bg = editor.background;
  const f = bg.fill;
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  $('bg-presets').querySelectorAll<HTMLButtonElement>('.bg-preset').forEach((b) => {
    let on = false;
    if (bg.enabled && b.dataset.s) on = f.type === 'solid' && same(f.color, BG_SOLIDS[Number(b.dataset.s)].color);
    else if (bg.enabled && b.dataset.i) {
      const g = BG_GRADIENTS[Number(b.dataset.i)];
      on = (f.type === 'linear' || f.type === 'radial') && same(f.color, g.colors[0]) && same(f.color2, g.colors[1]);
    }
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
}
$('bg-custom-btn').addEventListener('click', () => {
  const el = $('bg-fill');
  el.hidden = !el.hidden;
  $('bg-custom-btn').setAttribute('aria-expanded', String(!el.hidden));
  $('bg-custom-btn').textContent = el.hidden ? 'Özel renk…' : 'Özel rengi gizle';
});
// Uygulamanın kendi renk seçicisi: tüm renk kutuları bunu açar.
initColorPicker({
  iconColors: () => { try { return colorsInSvg(editor.toSVG()); } catch { return []; } },
  palette: () => activePalette(),
  openPalettes: () => openPalettes(),
});
function openPalettes() {
  renderPaletteDialog();
  paletteDialog.showModal();
}
onPalettesChange(() => { if (paletteDialog.open) renderPaletteDialog(); });
palSelect.addEventListener('change', () => setActivePalette(palSelect.value));
palName.addEventListener('change', () => renamePalette(activePalette().id, palName.value));
$('pal-colors').addEventListener('click', (e) => {
  const c = (e.target as HTMLElement).closest<HTMLElement>('[data-c]')?.dataset.c;
  if (c) removeColor(activePalette().id, c);
});
palPick.addEventListener('input', () => { palHex.value = palPick.value; });
palHex.addEventListener('change', () => {
  const v = palHex.value.trim().replace(/^#?/, '#');
  if (/^#[0-9a-f]{6}$/i.test(v)) palPick.value = v.toLowerCase();
  palHex.value = palPick.value;
});
$('pal-add').addEventListener('click', () => {
  if (!addColor(activePalette().id, palPick.value)) toast(activePalette().colors.length >= MAX_COLORS ? `Bir palette en fazla ${MAX_COLORS} renk olabilir.` : 'Bu renk palette zaten var.');
});
$('pal-new').addEventListener('click', () => {
  createPalette(`Palet ${listPalettes().length + 1}`);
  palName.focus();
  palName.select();
});
$('pal-delete').addEventListener('click', () => deletePalette(activePalette().id));

// ---------------------------------------------------------------- wiring

const zoomLabel = $('zoom-fit');
editor.onChange = () => { syncPanel(); schedulePreview(); scheduleProjectSave(); };
editor.onLive = () => { syncPanel(); schedulePreview(); };
editor.onSelect = () => { syncPanel(); syncReference(); };
editor.onTool = () => { syncTool(); syncTextPanel(); syncContext(); };
editor.onView = () => {
  zoomLabel.textContent = `${Math.round(paper.view.zoom * 100)}%`;
  syncSelBar();
  editor.refreshFx();
  if (editing) styleTextEditor().catch((err) => toast(err.message));
};
editor.onBeforeHistory = () => { if (editing) cancelText(); };
// Clicking the canvas while typing finishes the text first.
canvas.addEventListener('pointerdown', () => { if (editing && !textEl.hidden) commitText(); }, true);
editor.onEditText = (req) => { openTextEditor(req); };
editor.onNotice = toast;

const stage = $('stage');
new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  editor.resize(width, height);
  editor.fit();
}).observe(stage);

syncTool();
syncPanel();
renderPreviews();
if (!editor.hadSavedDoc) openTemplates(true);

if (import.meta.env.DEV) Object.assign(window, { editor, paper, buildZip, svgs });

// ---------------------------------------------------------------- tablet / PWA

declare const __BUILD__: string;
// Yayındaki sitede (https) internetsiz çalışma için service worker kaydı.
// Geliştirme sunucusunda ve masaüstü programında (app://) kaydedilmez.
if (import.meta.env.PROD && location.protocol === 'https:' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`./sw.js?v=${__BUILD__}`).catch(() => { /* çevrimdışı çalışma olmadan devam */ });
  });
}

// ---------------------------------------------------------------- İCON: alt paneli çekerek büyüt (dar ekran / dik tablet)

const appEl = document.querySelector<HTMLElement>('.app')!;
const grip = $('panel-grip');
const PANEL_DEF = 300;
const narrow = window.matchMedia('(max-width: 900px)');
function panelMax() { return Math.max(160, appEl.clientHeight - 140); }
function setPanelH(h: number | null, save = true) {
  if (h == null) appEl.style.removeProperty('--panel-h');
  else appEl.style.setProperty('--panel-h', `${Math.round(Math.min(panelMax(), Math.max(120, h)))}px`);
  if (save) {
    try {
      if (h == null) localStorage.removeItem('icon:panelh');
      else localStorage.setItem('icon:panelh', String(Math.round(h)));
    } catch { /* yok say */ }
  }
}
try { const h = Number(localStorage.getItem('icon:panelh')); if (h) setPanelH(h, false); } catch { /* yok say */ }

let gripStart: { y: number; h: number; moved: boolean } | null = null;
let lastTap = 0;
grip.addEventListener('pointerdown', (e) => {
  if (!narrow.matches) return;
  e.preventDefault();
  grip.setPointerCapture(e.pointerId);
  const panel = document.querySelector<HTMLElement>('.panel')!;
  gripStart = { y: e.clientY, h: panel.getBoundingClientRect().height, moved: false };
  grip.classList.add('drag');
});
grip.addEventListener('pointermove', (e) => {
  if (!gripStart) return;
  const dy = gripStart.y - e.clientY;
  if (Math.abs(dy) > 4) gripStart.moved = true;
  if (gripStart.moved) setPanelH(gripStart.h + dy, false);
});
const gripEnd = () => {
  if (!gripStart) return;
  const { moved } = gripStart;
  gripStart = null;
  grip.classList.remove('drag');
  const panel = document.querySelector<HTMLElement>('.panel')!;
  if (moved) { setPanelH(panel.getBoundingClientRect().height); return; }
  // Çift dokunma: büyük ↔ varsayılan
  const now = Date.now();
  if (now - lastTap < 350) {
    const big = panel.getBoundingClientRect().height > PANEL_DEF + 40;
    setPanelH(big ? PANEL_DEF : appEl.clientHeight * 0.62);
    lastTap = 0;
  } else lastTap = now;
};
grip.addEventListener('pointerup', gripEnd);
grip.addEventListener('pointercancel', gripEnd);
window.addEventListener('resize', () => {
  const v = appEl.style.getPropertyValue('--panel-h');
  if (v && parseFloat(v) > panelMax()) setPanelH(panelMax(), false);
});

// ---------------------------------------------------------------- İCON: ayarlar

const settingsDialog = $<HTMLDialogElement>('settings-dialog');
const isDesktopApp = location.protocol === 'app:';
const buildDate = (() => {
  const t = parseInt(__BUILD__, 36);
  return Number.isFinite(t) && t > 1e12 ? new Date(t).toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' }) : 'geliştirme sürümü';
})();

function fmtBytes(n: number) {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / 1024 / 1024).toFixed(n < 100 * 1024 * 1024 ? 1 : 0)} MB`;
}

function openSettings() {
  $<HTMLInputElement>('set-snap').checked = editor.snapOn;
  $('set-ai-state').textContent = aiSettings
    ? `${providerOf(aiSettings.provider).name} · ${aiSettings.model}`
    : 'Bağlı değil. Yapay zekâ ile ikon çizmek için kendi anahtarını ekleyebilirsin.';
  $('set-version').textContent = `Derleme: ${buildDate}${isDesktopApp ? ' · Masaüstü programı' : ''}`;
  $('set-update').hidden = isDesktopApp;
  const st = $('set-storage');
  st.textContent = 'Hesaplanıyor…';
  if (navigator.storage?.estimate) {
    navigator.storage.estimate().then(({ usage, quota }) => {
      st.textContent = usage != null
        ? `${fmtBytes(usage)} kullanılıyor${quota ? ` (en çok ${fmtBytes(quota)})` : ''}. Projeler, Kitaplığım ve çevrimdışı dosyalar dahil.`
        : 'Bilinmiyor.';
    }).catch(() => { st.textContent = 'Bilinmiyor.'; });
  } else st.textContent = 'Bu cihaz alanı bildirmiyor.';
  $('settings-btn').classList.remove('has-update');
  document.querySelector('[data-rail="settings-btn"]')?.classList.remove('has-update');
  settingsDialog.showModal();
}

/** Yayındaki index.html'in kullandığı betik, şu an çalışandan farklıysa yeni sürüm vardır. */
async function newerVersion(): Promise<boolean> {
  if (isDesktopApp || location.protocol !== 'https:') return false;
  const html = await (await fetch(`./index.html?t=${Date.now()}`, { cache: 'no-store' })).text();
  const live = html.match(/src="([^"]*assets\/index-[^"]+\.js)"/)?.[1];
  const mine = [...document.scripts].map((s) => s.getAttribute('src') || '').find((s) => /assets\/index-.+\.js/.test(s));
  return !!live && !!mine && live.replace(/^\.\//, '') !== mine.replace(/^\.\//, '');
}

async function applyUpdate() {
  try {
    for (const k of await caches.keys()) if (k.startsWith('icon-') && k !== 'icon-fonts') await caches.delete(k);
    const reg = await navigator.serviceWorker?.getRegistration();
    await reg?.unregister();
  } catch { /* yok say */ }
  flushProject();
  location.reload();
}

$('settings-btn').addEventListener('click', openSettings);
$('set-snap').addEventListener('change', (e) => {
  if ((e.target as HTMLInputElement).checked !== editor.snapOn) $('snap').click();
});
$('set-panel-reset').addEventListener('click', () => { setPanelH(null); toast('Panel yüksekliği varsayılana döndü.'); });
$('set-ai').addEventListener('click', () => { settingsDialog.close(); openAiSettings(false); });
$('set-projects').addEventListener('click', () => { settingsDialog.close(); openProjects(); });
$('set-update').addEventListener('click', async () => {
  const b = $<HTMLButtonElement>('set-update');
  b.disabled = true;
  b.textContent = 'Denetleniyor…';
  try {
    if (await newerVersion()) { toast('Yeni sürüm yükleniyor…'); await applyUpdate(); return; }
    toast('En güncel sürümü kullanıyorsun.');
  } catch {
    toast('Denetlenemedi. İnternet bağlantını kontrol et.');
  } finally {
    b.disabled = false;
    b.textContent = 'Güncellemeyi denetle';
  }
});

// Açılışta sessizce denetle; yeni sürüm varsa ayarlar düğmesinde nokta ve kısa bir bildirim.
window.setTimeout(() => {
  newerVersion().then((yes) => {
    if (!yes) return;
    $('settings-btn').classList.add('has-update');
    document.querySelector('[data-rail="settings-btn"]')?.classList.add('has-update');
    toast('Yeni sürüm hazır: Ayarlar → Güncellemeyi denetle');
  }).catch(() => { /* çevrimdışı */ });
}, 4000);
