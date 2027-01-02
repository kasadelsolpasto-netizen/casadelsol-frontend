"use client";
import { useState } from 'react';
import { Big, Manilla, Note, NumberField, Sheet, buzz, doorFetch, errorText } from './comunes';

/** Con manillas numeradas son dos segundos: se lee el número de la que sigue. A ciegas: no dice cuál debería ser. */
export default function Contar({ eventId, colors, onClose }: { eventId: string; colors: Array<{ color: string; numbered: boolean }>; onClose: () => void }) {
  const [v, setV] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const send = async () => {
    try {
      await doorFetch(`/door/${eventId}/bands-check`, { counts: colors.map((c) => ({ color: c.color, [c.numbered ? 'next' : 'left']: Number(v[c.color]) })) });
      buzz(120); onClose();
    } catch (e) { setError(errorText(e)); }
  };
  return (
    <Sheet title={colors.every((c) => c.numbered) ? '¿Qué número sigue?' : 'Cuenta las manillas'} onClose={onClose}>
      {colors.map((c, i) => (
        <div key={c.color} className="flex flex-col gap-2"><Manilla color={c.color} /><NumberField label={c.numbered ? 'El número de la próxima' : 'Cuántas quedan'} value={v[c.color] ?? ''} onChange={(x) => setV({ ...v, [c.color]: x })} autoFocus={i === 0} /></div>
      ))}
      {error && <Note>{error}</Note>}
      <Big onClick={send} disabled={colors.some((c) => !v[c.color])}>Listo</Big>
    </Sheet>
  );
}
