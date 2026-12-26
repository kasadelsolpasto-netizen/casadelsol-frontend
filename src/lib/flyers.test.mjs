import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { flyerAbsoluteUrl, flyerSrc } from './flyers.ts';

const BASE = 'https://snbqdxtrlvymswgqhxky.supabase.co/storage/v1/object/public/flyers/';
const FOSFENO = `${BASE}1798056581597_0.8242582856439433.jpg`;
const FIESTA_NEGRA = `${BASE}1797921670729_0.6921998137360285.jpg`;

test('los afiches en venta salen del propio sitio y el archivo existe', () => {
  assert.equal(flyerSrc(FOSFENO), '/afiches/fosfeno.jpg');
  assert.equal(flyerSrc(FIESTA_NEGRA), '/afiches/fiesta-negra.jpg');
  for (const url of [FOSFENO, FIESTA_NEGRA]) {
    assert.ok(existsSync(new URL(`../../public${flyerSrc(url)}`, import.meta.url)));
  }
});

test('un afiche nuevo subido desde el panel se usa tal cual', () => {
  const nuevo = `${BASE}1800000000000_0.5.jpg`;
  assert.equal(flyerSrc(nuevo), nuevo);
  assert.equal(flyerAbsoluteUrl(nuevo), nuevo);
});

test('sin afiche no se inventa uno', () => {
  assert.equal(flyerSrc(null), '');
  assert.equal(flyerSrc(undefined), '');
  assert.equal(flyerAbsoluteUrl(''), '');
});

test('al compartir el enlace va la dirección completa', () => {
  assert.equal(flyerAbsoluteUrl(FOSFENO), 'https://kasadelsol.co/afiches/fosfeno.jpg');
});
