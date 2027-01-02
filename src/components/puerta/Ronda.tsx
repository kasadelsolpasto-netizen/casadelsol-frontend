"use client";
import { useState } from 'react';
import { newId } from '@/lib/puerta';
import { Big, Note, NumberField, Sheet, doorFetch, errorText } from './comunes';

/** Mirar muñecas al azar: lo único que ve a quien entró sin manilla o con una de otro lado. */
export function Ronda({ eventId, onClose }: { eventId: string; onClose: () => void }) {
  const [people, setPeople] = useState('20');
  const [bad, setBad] = useState('');
  const [error, setError] = useState('');
  const send = async () => {
    try { await doorFetch(`/door/${eventId}/rounds`, { client_id: newId(), people: Number(people), bad: Number(bad || 0) }); onClose(); } catch (e) { setError(errorText(e)); }
  };
  return (
    <Sheet title="Ronda adentro" onClose={onClose}>
      <p className="text-lg font-bold text-zinc-300">Mira la muñeca de 20 personas al azar, en la pista y en la barra.</p>
      <NumberField label="Personas que miraste" value={people} onChange={setPeople} />
      <NumberField label="Sin manilla, o con una que no es de hoy" value={bad} onChange={setBad} hint="Si todas la tenían, déjalo vacío" />
      {error && <Note>{error}</Note>}
      <Big onClick={send} disabled={!Number(people)}>Guardar</Big>
    </Sheet>
  );
}
