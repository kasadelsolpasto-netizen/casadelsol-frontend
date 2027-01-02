/** Piezas de la pantalla «Puerta» que no dependen de React ni del navegador: se prueban en Node. */

export interface Stage { id: string; name: string; price: number; from: string | null; color: string }

export const pesos = (n: number): string =>
  `${n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;

/** «50.000», «$50000» o «50 000» → 50000. Vacío o con letras → null. */
export function parseMoney(raw: string): number | null {
  const t = raw.replace(/[$.\s,]/g, '');
  return /^\d{1,9}$/.test(t) ? Number(t) : null;
}

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

const SWATCHES: Record<string, string> = {
  verde: '#22c55e', rosada: '#f472b6', rosado: '#f472b6', fucsia: '#e11d8f', naranja: '#fb923c', amarilla: '#facc15', amarillo: '#facc15',
  azul: '#3b82f6', roja: '#ef4444', rojo: '#ef4444', morada: '#a855f7', morado: '#a855f7', blanca: '#f4f4f5', blanco: '#f4f4f5',
  negra: '#3f3f46', negro: '#3f3f46', dorada: '#d4a017', dorado: '#d4a017', plateada: '#a1a1aa', gris: '#a1a1aa', cafe: '#92400e', celeste: '#7dd3fc',
};
/** Color de la manilla para pintarla en la pantalla. Lo que no se reconoce sale gris, nunca falla. */
export const swatch = (name: string): string => SWATCHES[plain(name).split(/\s+/)[0]] ?? '#a1a1aa';
/** Letra legible encima de ese color. */
export const inkOn = (name: string): string => (['#3f3f46', '#92400e', '#3b82f6', '#a855f7', '#e11d8f', '#ef4444'].includes(swatch(name)) ? '#fff' : '#000');

/** El vuelto con los billetes más comunes, para no hacer cuentas con la fila encima. */
export function changeFor(total: number, bills = [20000, 50000, 100000]): Array<{ bill: number; change: number }> {
  return bills.filter((b) => b > total).slice(0, 2).map((b) => ({ bill: b, change: b - total }));
}

const DAY = 86400000;
const BOGOTA = 5 * 3600000; // Colombia no cambia de hora

/** «23:00» de la noche del evento → ISO: la primera vez que el reloj marca esa hora desde seis horas antes de empezar. */
export function nightTimeToIso(eventDate: string, hhmm: string): string | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) return null;
  const from = Date.parse(eventDate) - 6 * 3600000 - BOGOTA; // en hora de Colombia
  let t = Math.floor(from / DAY) * DAY + (Number(m[1]) * 60 + Number(m[2])) * 60000;
  if (t < from) t += DAY;
  return new Date(t + BOGOTA).toISOString();
}

export function isoToNightTime(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(Date.parse(iso) - BOGOTA);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export const clock = (iso: string | Date): string =>
  new Date(iso).toLocaleTimeString('es-CO', { timeZone: 'America/Bogota', hour: 'numeric', minute: '2-digit' });

export function inMinutes(iso: string, now: number): string {
  const m = Math.max(0, Math.round((Date.parse(iso) - now) / 60000));
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}`.trim() : `${m} min`;
}

/** Precio que rige según el plan que ya se descargó: para seguir cobrando si se va el internet. */
export function stageAt(stages: Stage[], at: number): Stage | null {
  let s = stages[0] ?? null;
  for (const x of stages) if (!x.from || Date.parse(x.from) <= at) s = x;
  return s;
}

export const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

// ── Cobros hechos sin internet ──
export interface QueuedSale { client_id: string; people: number; price: number; color: string; sold_at: string }

/**
 * Manda los cobros guardados, en orden. Lo que el servidor recibe sale de la lista; un corte de red la deja como está
 * para el próximo intento. Un rechazo definitivo (4xx) se aparta para que no tape a los demás.
 */
export async function flushQueue(
  queue: QueuedSale[],
  send: (q: QueuedSale) => Promise<'ok' | 'retry' | 'rejected'>,
): Promise<{ left: QueuedSale[]; rejected: QueuedSale[] }> {
  const rejected: QueuedSale[] = [];
  for (let i = 0; i < queue.length; i++) {
    const r = await send(queue[i]);
    if (r === 'retry') return { left: queue.slice(i), rejected };
    if (r === 'rejected') rejected.push(queue[i]);
  }
  return { left: [], rejected };
}
