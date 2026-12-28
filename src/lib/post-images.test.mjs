import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { postImageAbsoluteUrl, withOwnImages } from './post-images.ts';
import { sanitizeHtml } from './sanitize-html.ts';

const BASE = 'https://snbqdxtrlvymswgqhxky.supabase.co/storage/v1/object/public/posts/';
const PUBLICADAS = [
  'covers/1792872881565_cnywf2c8e16.png',
  'content/1792767262249_ari488mn4r4.JPG',
  'covers/1780898022793_2gotwiq49uf.png',
  'gallery/1780899571727_9qwzqgbqs3h.jpg',
  'gallery/1780899593817_stz6clfcyc.jpg',
  'gallery/1780899625062_0kw67az682nj.png',
];

test('las imágenes publicadas salen del propio sitio y el archivo existe', () => {
  for (const f of PUBLICADAS) {
    const src = withOwnImages(BASE + f);
    assert.match(src, /^\/publicaciones\/[\w-]+\.jpg$/);
    assert.ok(existsSync(new URL(`../../public${src}`, import.meta.url)), src);
    assert.equal(postImageAbsoluteUrl(BASE + f), `https://kasadelsol.co${src}`);
  }
});

test('dentro del texto se cambia solo la imagen y pasa la limpieza', () => {
  const html = `<p>Hola</p><img src="${BASE}${PUBLICADAS[1]}" alt="IMG_8451.JPG"><p>Chao</p>`;
  assert.equal(
    sanitizeHtml(withOwnImages(html)),
    '<p>Hola</p><img src="/publicaciones/gota-de-acido-andhray.jpg" alt="IMG_8451.JPG" loading="lazy"><p>Chao</p>',
  );
});

test('una imagen nueva, otra dirección o nada quedan tal cual', () => {
  const nueva = `${BASE}covers/1800000000000_abc.png`;
  assert.equal(withOwnImages(nueva), nueva);
  assert.equal(postImageAbsoluteUrl(nueva), nueva);
  assert.equal(withOwnImages('https://x.co/a.png'), 'https://x.co/a.png');
  assert.equal(withOwnImages(null), '');
});
