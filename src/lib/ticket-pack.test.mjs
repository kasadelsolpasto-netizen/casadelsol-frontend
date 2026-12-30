import { test } from 'node:test';
import assert from 'node:assert/strict';
import { packSize, isPack, sellable, singlesFirst } from './ticket-pack.ts';

test('packSize lee el tamaño del nombre', () => {
  assert.equal(packSize({ name: 'Combo 4 entradas' }), 4);
  assert.equal(packSize({ name: '  COMBO x4' }), 4);
  assert.equal(packSize({ name: 'Combo de 6' }), 6);
});

test('una etapa normal no es combo', () => {
  for (const name of ['Segunda Etapa', 'Creyentes', 'Día del evento', 'Combo', 'Combo 1 entrada', 'Combo 100', 'Mi combo 4', '', null, undefined]) {
    assert.equal(packSize({ name }), 1, String(name));
  }
  assert.equal(packSize(null), 1);
  assert.equal(isPack({ name: 'Segunda Etapa' }), false);
});

test('sellable no parte combos', () => {
  assert.equal(sellable({ name: 'Combo 4 entradas', available: 10 }), 8);
  assert.equal(sellable({ name: 'Combo 4 entradas', available: 3 }), 0);
  assert.equal(sellable({ name: 'Segunda Etapa', available: 3 }), 3);
  assert.equal(sellable({ name: 'Segunda Etapa', available: null }), 0);
});

test('el precio «desde» sale de las entradas sueltas', () => {
  const combo = { name: 'Combo 4 entradas', price: 25000 };
  const etapa = { name: 'Segunda Etapa', price: 30000 };
  assert.deepEqual(singlesFirst([combo, etapa]), [etapa]);
  assert.deepEqual(singlesFirst([combo]), [combo]);
});
