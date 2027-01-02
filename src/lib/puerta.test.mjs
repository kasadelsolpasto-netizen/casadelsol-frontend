import test from 'node:test';
import assert from 'node:assert/strict';
import { changeFor, flushQueue, isoToNightTime, nightTimeToIso, parseMoney, pesos, stageAt, swatch } from './puerta.ts';

test('la plata se escribe como salga y se lee igual', () => {
  assert.equal(parseMoney('$ 1.250.000'), 1250000);
  assert.equal(parseMoney('50000'), 50000);
  assert.equal(parseMoney(''), null);
  assert.equal(parseMoney('cincuenta'), null);
  assert.equal(pesos(-20000), '−$20.000');
});

test('las horas de la madrugada son del día siguiente al evento', () => {
  const ev = '2027-01-06T02:00:00.000Z'; // martes 5, 9 pm en Pasto
  assert.equal(nightTimeToIso(ev, '23:00'), '2027-01-06T04:00:00.000Z');
  assert.equal(nightTimeToIso(ev, '00:30'), '2027-01-06T05:30:00.000Z');
  assert.equal(isoToNightTime('2027-01-06T04:00:00.000Z'), '23:00');
  assert.equal(nightTimeToIso(ev, 'once'), null);
  assert.equal(nightTimeToIso('2027-01-06T21:00:00.000Z', '19:00'), '2027-01-07T00:00:00.000Z'); // La Pagana, 4 pm
  assert.equal(nightTimeToIso('2027-01-02T05:05:00.000Z', '00:50'), '2027-01-02T05:50:00.000Z'); // empieza después de medianoche
});

test('el vuelto sale hecho', () => {
  assert.deepEqual(changeFor(40000), [{ bill: 50000, change: 10000 }, { bill: 100000, change: 60000 }]);
  assert.deepEqual(changeFor(120000), []);
});

test('sin internet manda el precio de la hora', () => {
  const s = [{ id: 'a', name: '', price: 1, from: null, color: 'x' }, { id: 'b', name: '', price: 2, from: '2027-01-06T04:00:00.000Z', color: 'y' }];
  assert.equal(stageAt(s, Date.parse('2027-01-06T03:59:00Z')).price, 1);
  assert.equal(stageAt(s, Date.parse('2027-01-06T04:00:00Z')).price, 2);
});

test('un color raro no daña la pantalla', () => {
  assert.equal(swatch('Rosada'), '#f472b6');
  assert.equal(swatch('tornasol'), '#a1a1aa');
});

test('los cobros guardados salen en orden, y un corte no los pierde', async () => {
  const q = ['a', 'b', 'c'].map((client_id) => ({ client_id, people: 1, price: 1, color: 'x', sold_at: '' }));
  const sent = [];
  const r = await flushQueue(q, async (s) => {
    if (s.client_id === 'c') return 'retry';
    sent.push(s.client_id);
    return s.client_id === 'b' ? 'rejected' : 'ok';
  });
  assert.deepEqual(sent, ['a', 'b']);
  assert.deepEqual(r.left.map((x) => x.client_id), ['c']);
  assert.deepEqual(r.rejected.map((x) => x.client_id), ['b']);
});
