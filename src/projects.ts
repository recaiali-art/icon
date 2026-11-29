/**
 * Projelerim: birden fazla ikonu bu cihazda ayrı ayrı saklar.
 * Her projenin belgesi kendi anahtarında, listesi (ad, tarih, küçük resim) ayrı bir anahtarda durur.
 */

export interface ProjectMeta {
  id: string;
  name: string;
  /** Son değişiklik zamanı (ms). */
  updated: number;
  /** 96 px PNG küçük resim (data URL). */
  thumb?: string;
}

const INDEX = 'icon:projects';
const CURRENT = 'icon:current';
const doc = (id: string) => `icon:project:${id}`;

/** Boş belge: beyaz arka plan, hiç şekil yok. */
export const BLANK = JSON.stringify({
  v: 1,
  background: { enabled: true, fill: { type: 'solid', color: '#ffffff', color2: '#e4e4e9', angle: 90 } },
  content: ['Layer', { applyMatrix: true }],
});

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: string) {
  localStorage.setItem(key, value);
}

/** Projeler, en son değişen en üstte. */
export function listProjects(): ProjectMeta[] {
  const list = read<ProjectMeta[]>(INDEX, []);
  return Array.isArray(list) ? [...list].sort((a, b) => b.updated - a.updated) : [];
}

function saveIndex(list: ProjectMeta[]) {
  write(INDEX, JSON.stringify(list));
}

export function currentProject(): string | null {
  try {
    return localStorage.getItem(CURRENT);
  } catch {
    return null;
  }
}

export function setCurrentProject(id: string) {
  try {
    write(CURRENT, id);
  } catch {
    /* depolama kapalı */
  }
}

export function projectMeta(id: string): ProjectMeta | undefined {
  return listProjects().find((p) => p.id === id);
}

export function readProject(id: string): string | null {
  try {
    return localStorage.getItem(doc(id));
  } catch {
    return null;
  }
}

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** "İkonum", "İkonum 2", "İkonum 3"… arasından boş olanı. */
export function freeName(base = 'İkonum'): string {
  const taken = new Set(listProjects().map((p) => p.name));
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base} ${i}`)) return `${base} ${i}`;
}

/** Yeni proje oluşturur. Depolama doluysa hata fırlatır. */
export function createProject(name: string, snap: string, thumb?: string): ProjectMeta {
  const meta: ProjectMeta = { id: newId(), name: name.trim() || freeName(), updated: Date.now(), thumb };
  write(doc(meta.id), snap);
  saveIndex([...listProjects(), meta]);
  return meta;
}

/** Projenin belgesini ve küçük resmini günceller. Depolama doluysa hata fırlatır. */
export function saveProject(id: string, snap: string, thumb?: string) {
  write(doc(id), snap);
  const list = listProjects();
  const meta = list.find((p) => p.id === id);
  if (!meta) return;
  meta.updated = Date.now();
  if (thumb) meta.thumb = thumb;
  saveIndex(list);
}

export function renameProject(id: string, name: string) {
  const list = listProjects();
  const meta = list.find((p) => p.id === id);
  if (!meta || !name.trim()) return;
  meta.name = name.trim().slice(0, 60);
  saveIndex(list);
}

export function deleteProject(id: string) {
  try {
    localStorage.removeItem(doc(id));
  } catch {
    /* yok say */
  }
  saveIndex(listProjects().filter((p) => p.id !== id));
}

export function duplicateProject(id: string): ProjectMeta | null {
  const meta = projectMeta(id);
  const snap = readProject(id);
  if (!meta || !snap) return null;
  return createProject(freeName(`${meta.name} kopyası`), snap, meta.thumb);
}

// ---------------------------------------------------------------- .icon dosyası

const FORMAT = 'icon-project';

/** Projeyi başka bir cihaza taşımak ya da yedeklemek için .icon dosyası. */
export function projectFile(name: string, snap: string): Blob {
  const body = { format: FORMAT, v: 1, name, saved: new Date().toISOString(), doc: JSON.parse(snap) };
  return new Blob([JSON.stringify(body)], { type: 'application/json' });
}

/** .icon dosyasını okur; tanınmıyorsa hata fırlatır. */
export function parseProjectFile(text: string, fallbackName: string): { name: string; snap: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Bu bir İCON proje dosyası değil.');
  }
  const d = data as { format?: string; name?: string; doc?: { v?: number; background?: unknown; content?: unknown } };
  const docData = d?.format === FORMAT ? d.doc : (data as typeof d.doc);
  if (!docData || docData.v !== 1 || !docData.background || !Array.isArray(docData.content))
    throw new Error('Bu bir İCON proje dosyası değil.');
  const name = typeof d.name === 'string' && d.name.trim() ? d.name.trim().slice(0, 60) : fallbackName;
  return { name, snap: JSON.stringify(docData) };
}
