"use client";
import { useState } from 'react';
import { Big, Note, Sheet, buzz, doorFetch, errorText } from './comunes';

/** Una manilla que se rompe corre la numeración: se anota para que al final no parezca que falta. */
export default function Danada({ eventId, color, reload }: { eventId: string; color: string; reload: () => void }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const send = async () => { try { await doorFetch(`/door/${eventId}/bands-damaged`, { color }); buzz(60); setOpen(false); reload(); } catch (e) { setError(errorText(e)); } };
  return (
    <>
      <button type="button" onClick={() => { setError(''); setOpen(true); }} className="min-h-[44px] text-base font-bold text-zinc-400 underline">Se dañó una manilla</button>
      {open && (
        <Sheet title={`¿Se dañó una ${color}?`} onClose={() => setOpen(false)}>
          <p className="text-lg font-bold text-zinc-300">Guárdala. Al final se la muestras a Juan.</p>
          {error && <Note>{error}</Note>}
          <Big onClick={send}>Sí, una</Big>
        </Sheet>
      )}
    </>
  );
}
