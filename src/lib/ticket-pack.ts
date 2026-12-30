/**
 * Combos: una etapa cuyo nombre empieza por «Combo N» («Combo 4 entradas») se vende de N en N.
 *
 * El precio de la etapa es POR PERSONA, porque el servidor cobra y emite un QR por asistente:
 * «Combo 4 entradas» a $25.000 cobra $100.000 y entrega cuatro entradas.
 *
 * Sin dependencias de React ni del navegador (se puede probar en Node).
 */

export const MAX_PACK = 20;

/** Entradas por combo: 4 para «Combo 4 entradas», 1 para cualquier etapa normal. */
export function packSize(t: { name?: string | null } | null | undefined): number {
  const m = /^\s*combo\s*(?:de\s+|x\s*)?(\d{1,2})(?!\d)/i.exec(t?.name ?? '');
  const n = m ? Number(m[1]) : 1;
  return n >= 2 && n <= MAX_PACK ? n : 1;
}

export const isPack = (t: { name?: string | null } | null | undefined): boolean => packSize(t) > 1;

/** Entradas que se pueden vender sin partir un combo: con 10 cupos y combos de 4, son 8. */
export function sellable(t: { name?: string | null; available?: number | null }): number {
  const size = packSize(t);
  return Math.floor(Math.max(0, Number(t.available) || 0) / size) * size;
}

/**
 * Etapas para el precio «desde»: el de una sola entrada. El precio por persona de un combo no se
 * anuncia como si se pudiera comprar suelto. Si solo hay combos, se devuelven tal cual.
 */
export function singlesFirst<T extends { name?: string | null }>(tickets: T[]): T[] {
  const singles = tickets.filter((t) => !isPack(t));
  return singles.length > 0 ? singles : tickets;
}
