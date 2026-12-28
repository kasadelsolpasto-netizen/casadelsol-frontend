/**
 * Imágenes de las publicaciones servidas desde el propio sitio (carpeta `public/publicaciones`).
 *
 * Mismo motivo que `flyers.ts`: Supabase deja de entregar imágenes cuando el proyecto pasa su cuota mensual de
 * descarga (error 402). Las copias van reducidas a 1600 px; las originales pesaban hasta 11 MB.
 *
 * La clave es el nombre del archivo en Supabase: si se sube otra imagen desde el panel, el nombre cambia y se
 * usa la nueva sin tocar esta lista.
 */
const SITE_URL = 'https://kasadelsol.co';

const OWN_IMAGES: Record<string, string> = {
  // Una gota de ácido
  '1792872881565_cnywf2c8e16.png': '/publicaciones/gota-de-acido-portada.jpg',
  '1792767262249_ari488mn4r4.JPG': '/publicaciones/gota-de-acido-andhray.jpg',
  // L I S S A
  '1780898022793_2gotwiq49uf.png': '/publicaciones/lissa-portada.jpg',
  '1780899571727_9qwzqgbqs3h.jpg': '/publicaciones/lissa-1.jpg',
  '1780899593817_stz6clfcyc.jpg': '/publicaciones/lissa-2.jpg',
  '1780899625062_0kw67az682nj.png': '/publicaciones/lissa-3.jpg',
};

const STORAGE_RE = /https:\/\/[\w.-]+\/storage\/v1\/object\/public\/posts\/(?:[\w-]+\/)*([\w.-]+)/g;

/** Cambia, en una dirección o en el HTML de una publicación, cada imagen que tenga copia propia. */
export function withOwnImages(text: string | null | undefined): string {
  return (text ?? '').replace(STORAGE_RE, (url, file: string) => OWN_IMAGES[file] || url);
}

/** Igual, para una sola imagen y con la dirección completa (vista previa al compartir el enlace y buscadores). */
export function postImageAbsoluteUrl(url: string | null | undefined): string {
  const src = withOwnImages(url);
  return src.startsWith('/') ? `${SITE_URL}${src}` : src;
}
