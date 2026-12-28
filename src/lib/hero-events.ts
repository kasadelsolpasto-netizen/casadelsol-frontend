/**
 * Eventos que se muestran en la primera pantalla de la portada: todos los publicados que no han pasado,
 * del más próximo al más lejano. Un evento sigue apareciendo hasta 12 horas después de su hora de inicio.
 * Si todos pasaron, queda solo el primero de la lista, para que la portada no salga vacía.
 */
const GRACE_MS = 12 * 60 * 60 * 1000;

export function pickHeroEvents<T extends { date: string }>(events: T[] | null | undefined, now: number = Date.now()): T[] {
  const sorted = [...(events ?? [])].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const upcoming = sorted.filter((e) => new Date(e.date).getTime() > now - GRACE_MS);
  return upcoming.length > 0 ? upcoming : sorted.slice(0, 1);
}
