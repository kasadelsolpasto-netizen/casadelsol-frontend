import test from 'node:test';
import assert from 'node:assert/strict';
import { pickHeroEvents } from './hero-events.ts';

const NOW = new Date('2026-12-28T17:00:00Z').getTime();
const FOSFENO = { id: 'fosfeno', date: '2026-12-31T02:00:00.000Z' };
const FIESTA_NEGRA = { id: 'fiesta-negra', date: '2027-01-06T02:00:00.000Z' };
const PASADO = { id: 'pasado', date: '2026-12-01T02:00:00.000Z' };
const ids = (events) => events.map((e) => e.id);

test('salen todos los eventos publicados, del más próximo al más lejano', () => {
  assert.deepEqual(ids(pickHeroEvents([FIESTA_NEGRA, FOSFENO], NOW)), ['fosfeno', 'fiesta-negra']);
});

test('los que ya pasaron no salen', () => {
  assert.deepEqual(ids(pickHeroEvents([PASADO, FIESTA_NEGRA, FOSFENO], NOW)), ['fosfeno', 'fiesta-negra']);
});

test('un evento sigue visible durante su noche y se quita a las 12 horas', () => {
  const inicio = new Date(FOSFENO.date).getTime();
  assert.deepEqual(ids(pickHeroEvents([FOSFENO, FIESTA_NEGRA], inicio + 6 * 3600e3)), ['fosfeno', 'fiesta-negra']);
  assert.deepEqual(ids(pickHeroEvents([FOSFENO, FIESTA_NEGRA], inicio + 13 * 3600e3)), ['fiesta-negra']);
});

test('sin eventos no falla, y si todos pasaron queda uno', () => {
  assert.deepEqual(pickHeroEvents([], NOW), []);
  assert.deepEqual(pickHeroEvents(null, NOW), []);
  assert.deepEqual(ids(pickHeroEvents([PASADO], NOW)), ['pasado']);
});
