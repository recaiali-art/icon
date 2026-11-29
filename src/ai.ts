/**
 * Bring-your-own-key AI, provider neutral. Every provider here speaks the OpenAI-compatible
 * chat completions API, called straight from the browser: no server in between.
 */

export interface Provider {
  id: string;
  name: string;
  baseUrl: string;
  needsKey: boolean;
  keyUrl?: string;
  note: string;
}

export const PROVIDERS: Provider[] = [
  {
    id: 'openrouter',
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    needsKey: true,
    keyUrl: 'https://openrouter.ai/keys',
    note: 'Anthropic, OpenAI, Google, Meta ve diğerlerinin yüzlerce modeli için tek anahtar. Başlamak için en kolay yer.',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    needsKey: true,
    keyUrl: 'https://platform.openai.com/api-keys',
    note: 'OpenAI API anahtarıyla GPT modelleri.',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    needsKey: true,
    keyUrl: 'https://aistudio.google.com/apikey',
    note: 'Google’ın OpenAI uyumlu adresi üzerinden Gemini modelleri.',
  },
  {
    id: 'ollama',
    name: 'Ollama (bu bilgisayarda)',
    baseUrl: 'http://localhost:11434/v1',
    needsKey: false,
    note: 'Ücretsiz ve gizli. Tarayıcının erişebilmesi için Ollama’yı OLLAMA_ORIGINS bu siteye ayarlı olarak başlat.',
  },
  {
    id: 'lmstudio',
    name: 'LM Studio (bu bilgisayarda)',
    baseUrl: 'http://localhost:1234/v1',
    needsKey: false,
    note: 'Ücretsiz ve gizli. LM Studio’da yerel sunucuyu ve CORS’u aç.',
  },
  {
    id: 'custom',
    name: 'Diğer (OpenAI uyumlu)',
    baseUrl: '',
    needsKey: false,
    note: 'OpenAI uyumlu /chat/completions adresi olan herhangi bir servis.',
  },
];

export interface AiSettings {
  provider: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  /** Keep the key in localStorage; otherwise sessionStorage, gone when the tab closes. */
  remember: boolean;
}

const SETTINGS_KEY = 'iconprism:ai';
const KEY_KEY = 'iconprism:ai-key';

export function loadSettings(): AiSettings | null {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Omit<AiSettings, 'apiKey'>;
    const apiKey = (s.remember ? localStorage.getItem(KEY_KEY) : sessionStorage.getItem(KEY_KEY)) ?? '';
    return { ...s, apiKey };
  } catch {
    return null;
  }
}

export function saveSettings(s: AiSettings) {
  const { apiKey, ...rest } = s;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(rest));
    localStorage.removeItem(KEY_KEY);
    sessionStorage.removeItem(KEY_KEY);
    if (apiKey) (s.remember ? localStorage : sessionStorage).setItem(KEY_KEY, apiKey);
  } catch {
    /* storage blocked: settings last for this page only */
  }
}

export function isReady(s: AiSettings | null): s is AiSettings {
  if (!s || !s.baseUrl || !s.model) return false;
  const p = PROVIDERS.find((x) => x.id === s.provider);
  return !p?.needsKey || !!s.apiKey;
}

function headers(s: AiSettings): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (s.apiKey) h.Authorization = `Bearer ${s.apiKey}`;
  if (s.provider === 'openrouter') {
    // Optional attribution headers OpenRouter shows in its dashboard.
    h['HTTP-Referer'] = location.origin;
    h['X-Title'] = 'iconprism';
  }
  return h;
}

const trimSlash = (u: string) => u.trim().replace(/\/+$/, '');

/** Explains the common failures in plain words. */
async function failure(res: Response): Promise<Error> {
  let detail = '';
  try {
    const body = await res.json();
    detail = body?.error?.message ?? body?.message ?? '';
  } catch {
    /* not JSON */
  }
  const hint =
    res.status === 401 || res.status === 403
      ? 'Sağlayıcı anahtarı reddetti. YZ ayarlarından kontrol et.'
      : res.status === 402
        ? 'Sağlayıcı hesabında kredi kalmamış.'
        : res.status === 404
          ? 'Model veya adres bulunamadı. YZ ayarlarından model adını kontrol et.'
          : res.status === 429
            ? 'Çok fazla istek. Biraz bekleyip tekrar dene.'
            : `Sağlayıcı hata verdi (${res.status}).`;
  return new Error(detail ? `${hint} ${detail}` : hint);
}

function networkError(err: unknown, s: AiSettings): Error {
  if ((err as Error)?.name === 'AbortError') return err as Error;
  const local = /localhost|127\.0\.0\.1/.test(s.baseUrl);
  return new Error(
    local
      ? 'Yerel modele ulaşılamadı. Çalışıyor mu, tarayıcı erişimine (CORS) izin verilmiş mi?'
      : 'Sağlayıcıya ulaşılamadı. Bağlantını ve temel adresi kontrol et; bazı sağlayıcılar tarayıcıdan gelen istekleri engeller.',
  );
}

/** Model ids the provider offers, newest first when it says when they were added. */
export async function listModels(s: AiSettings, signal?: AbortSignal): Promise<string[]> {
  let res: Response;
  try {
    res = await fetch(`${trimSlash(s.baseUrl)}/models`, { headers: headers(s), signal });
  } catch (err) {
    throw networkError(err, s);
  }
  if (!res.ok) throw await failure(res);
  const body = await res.json();
  const list: { id: string; created?: number }[] = Array.isArray(body?.data) ? body.data : Array.isArray(body?.models) ? body.models : [];
  return list
    .filter((m) => typeof m.id === 'string')
    .sort((a, b) => (b.created ?? 0) - (a.created ?? 0))
    .map((m) => m.id.replace(/^models\//, ''));
}

/** A reasonable first pick from a model list: a recent strong general model if there is one. */
export function suggestModel(ids: string[]): string {
  const prefer = [/^anthropic\/claude-(opus|sonnet)/, /^openai\/gpt-5/, /^google\/gemini-.*pro/, /^gpt-5/, /^gemini-.*pro/, /^anthropic\//, /^openai\//];
  for (const re of prefer) {
    const hit = ids.find((id) => re.test(id) && !/(free|preview|audio|image|embed|search|realtime|tts)/.test(id));
    if (hit) return hit;
  }
  return ids[0] ?? '';
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function chat(s: AiSettings, messages: ChatMessage[], signal?: AbortSignal): Promise<string> {
  let res: Response;
  try {
    res = await fetch(`${trimSlash(s.baseUrl)}/chat/completions`, {
      method: 'POST',
      headers: headers(s),
      body: JSON.stringify({ model: s.model, messages }),
      signal,
    });
  } catch (err) {
    throw networkError(err, s);
  }
  if (!res.ok) throw await failure(res);
  const body = await res.json();
  const content = body?.choices?.[0]?.message?.content;
  // Some providers return content as an array of parts.
  const text = Array.isArray(content) ? content.map((p: { text?: string }) => p?.text ?? '').join('') : content;
  if (typeof text !== 'string' || !text.trim()) throw new Error('Model boş yanıt döndü. Tekrar dene ya da başka bir model seç.');
  return text;
}

// ---------------------------------------------------------------- prompts

export const SYSTEM_PROMPT = `You are an expert app icon designer. You reply with exactly one SVG document and nothing else: no explanation, no Markdown.

Rules for the SVG:
- Root element: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">.
- The first child is the background: <rect x="0" y="0" width="1024" height="1024" fill="..."/>, a solid colour or a linearGradient. No rounded corners; phones apply their own mask.
- Use only: g, rect, circle, ellipse, polygon, polyline, path, line, linearGradient, radialGradient, stop, defs.
- No <text> (draw letters as paths if needed), no <image>, <style>, <script>, filters, masks, clipPath, or external references.
- Prefer filled shapes over strokes. Strokes only for simple lines, with stroke-linecap="round".
- Keep the main artwork inside a centred circle 820 units across, so circular masks never cut it.
- Design for small sizes: one clear idea, 1 to 4 main shapes, strong contrast, flat colours or one subtle gradient. Recognisable at 48 pixels.
- The user may write in Turkish or any other language; understand it and still reply with only the SVG.`;

export function buildMessages(mode: 'generate' | 'edit', request: string, currentSvg?: string): ChatMessage[] {
  const user =
    mode === 'edit' && currentSvg
      ? `Here is the current app icon:\n\n${currentSvg}\n\nChange it as follows: ${request}\n\nKeep everything I did not ask to change. Return the complete updated SVG.`
      : `Design an app icon: ${request}`;
  return [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: user },
  ];
}

export const EXAMPLES = [
  'Şimşekli sevimli bir bulut, mavi geçişli',
  'Bitki bakım uygulaması için sade bir yaprak, koyu yeşil',
  'Havalanan roket, canlı turuncu ve lacivert',
  'Dumanı tüten kahve fincanı, sıcak kahverengi',
  'Şifre yöneticisi için onay işaretli kalkan',
  'Konuşma balonunda nota, mor',
];

// ---------------------------------------------------------------- SVG safety

/** The SVG document in a reply, from the first <svg to the last </svg> (so nested <svg> survive). */
export function extractSvg(text: string): string | null {
  const start = text.search(/<svg[\s>]/i);
  const end = text.toLowerCase().lastIndexOf('</svg>');
  if (start < 0 || end < start) return null;
  let svg = text.slice(start, end + 6);
  // Models sometimes leave out the namespace, which would make every element unknown.
  if (!/^<svg[^>]*\sxmlns=/i.test(svg)) svg = svg.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  return svg;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Elements a drawing needs. Everything else (scripts, images, foreign content, styles, animation) is dropped. */
const ELEMENTS = new Set([
  'svg', 'g', 'defs', 'title', 'desc', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'path',
  'lineargradient', 'radialgradient', 'stop', 'use', 'clippath',
]);

/** Presentation and geometry attributes that are safe to keep, by local name. */
const ATTRIBUTES = new Set([
  'id', 'viewbox', 'width', 'height', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'fx', 'fy',
  'd', 'points', 'transform', 'fill', 'fill-opacity', 'fill-rule', 'clip-rule', 'clip-path', 'stroke',
  'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit',
  'stroke-dasharray', 'stroke-dashoffset', 'opacity', 'offset', 'stop-color', 'stop-opacity',
  'gradientunits', 'gradienttransform', 'spreadmethod', 'preserveaspectratio', 'visibility', 'display',
  'clippathunits', 'href',
]);

/** Only references to something inside this document. */
const safeValue = (v: string) => !/[\\]|url\s*\(\s*['"]?(?!#)|image-set|expression\s*\(|javascript:|data:/i.test(v);

/**
 * Keeps only drawing elements and attributes (an allowlist), so nothing in an AI reply can load,
 * run or link to anything. Inline `style` is turned into the plain attributes above, or dropped.
 */
export function sanitizeSvg(svg: string): string {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const root = doc.documentElement;
  if (root.namespaceURI !== SVG_NS || root.localName !== 'svg' || doc.getElementsByTagName('parsererror').length)
    throw new Error('Model geçerli bir SVG döndürmedi. Tekrar dene.');
  const walk = (el: Element) => {
    for (const child of [...el.children]) {
      if (child.namespaceURI !== SVG_NS || !ELEMENTS.has(child.localName.toLowerCase())) child.remove();
      else walk(child);
    }
    // Fold simple inline styles into attributes before the attribute pass.
    const style = el.getAttribute('style');
    if (style) {
      for (const decl of style.split(';')) {
        const i = decl.indexOf(':');
        if (i < 0) continue;
        const prop = decl.slice(0, i).trim().toLowerCase();
        const value = decl.slice(i + 1).trim();
        if (ATTRIBUTES.has(prop) && prop !== 'href' && safeValue(value) && !el.hasAttribute(prop)) el.setAttribute(prop, value);
      }
    }
    for (const attr of [...el.attributes]) {
      const name = attr.localName.toLowerCase();
      const value = attr.value.trim();
      const isXmlns = attr.name === 'xmlns' || attr.name.startsWith('xmlns:');
      if (isXmlns) continue;
      const keep = ATTRIBUTES.has(name) && (name === 'href' ? value.startsWith('#') : safeValue(value));
      if (!keep) el.removeAttributeNode(attr);
    }
  };
  walk(root);
  return new XMLSerializer().serializeToString(root);
}
