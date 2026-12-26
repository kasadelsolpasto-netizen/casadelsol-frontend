/**
 * Afiches servidos desde el propio sitio (carpeta `public/afiches`).
 *
 * El almacenamiento de Supabase deja de entregar imágenes cuando el proyecto pasa su cuota mensual de descarga
 * (error 402 `exceed_cached_egress_quota`, visto el 26-dic-2026). Los afiches de los eventos en venta se guardan
 * también aquí y se muestran desde aquí, sin gastar esa cuota.
 *
 * La clave es el nombre del archivo en Supabase: si se sube otro afiche desde el panel, el nombre cambia y se
 * usa el nuevo sin tocar esta lista.
 */
const SITE_URL = 'https://kasadelsol.co';

const OWN_FLYERS: Record<string, string> = {
  '1798056581597_0.8242582856439433.jpg': '/afiches/fosfeno.jpg',
  '1797921670729_0.6921998137360285.jpg': '/afiches/fiesta-negra.jpg',
};

/** Dirección para mostrar el afiche en la página: la copia propia si existe; si no, la original. */
export function flyerSrc(url: string | null | undefined): string {
  if (!url) return '';
  const match = /\/storage\/v1\/object\/public\/flyers\/([^/?#]+)/.exec(url);
  return (match && OWN_FLYERS[match[1]]) || url;
}

/** Igual que `flyerSrc`, pero con la dirección completa (vista previa al compartir el enlace y buscadores). */
export function flyerAbsoluteUrl(url: string | null | undefined): string {
  const src = flyerSrc(url);
  return src.startsWith('/') ? `${SITE_URL}${src}` : src;
}
