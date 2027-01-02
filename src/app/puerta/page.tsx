"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getAuthToken, refreshSession } from '@/lib/session';
import Caja from '@/components/puerta/Caja';
import Entrada from '@/components/puerta/Entrada';
import { Big, Note, NumberField, Sheet, doorFetch, errorText, isRefusal, usePoll, useWakeLock } from '@/components/puerta/comunes';
import { clock } from '@/lib/puerta';

const PUESTO: Record<string, string> = { CAJA: 'Caja', PUERTA: 'Entrada' };

/** La pantalla del equipo en la puerta. Cada quien entra con su cuenta y solo ve su puesto. */
export default function PuertaPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [eventId, setEventId] = useState<string | null>(null);
  useWakeLock();

  useEffect(() => {
    if (!getAuthToken()) { router.push('/login?redirect=/puerta'); return; }
    refreshSession().then((r) => { if (!r.ok && r.reason === 'expired') router.push('/login?redirect=/puerta'); else setReady(true); });
  }, [router]);

  const nights = usePoll<any[]>(ready && !eventId ? '/door/mine' : null, 8000);
  const mine = (nights.data ?? []).filter((n) => n.role && n.role !== 'DUENO');
  useEffect(() => { if (!eventId && mine.length === 1) setEventId(mine[0].event_id); }, [eventId, mine]);

  const post = usePoll<any>(eventId ? `/door/${eventId}/post` : null, 4000);
  const d = post.data;

  const shell = (children: React.ReactNode, title = 'Puerta') => (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col">
      <header className="flex items-center justify-between px-4 h-14 border-b border-zinc-800 bg-black">
        <span className="font-black text-lg">{title}</span>
        {d?.name && <span className="text-zinc-300 font-bold text-sm truncate max-w-[50%]">{d.name}</span>}
      </header>
      {children}
    </div>
  );
  const message = (title: string, text: string, extra?: React.ReactNode) =>
    shell(<div className="flex-1 flex flex-col items-center justify-center gap-4 p-8 text-center max-w-md mx-auto"><p className="text-3xl font-black">{title}</p><p className="text-lg font-bold text-zinc-300">{text}</p>{extra}</div>);

  if (!ready) return message('Un momento…', 'Revisando tu cuenta.');
  if (!eventId) {
    if (!nights.data) return nights.error ? message('No abre', errorText(nights.error)) : message('Un momento…', 'Buscando la fiesta.');
    if (!mine.length) {
      const owner = nights.data.some((n) => n.role === 'DUENO');
      return message('No tienes puesto hoy', owner ? 'Tú manejas la puerta desde tu panel.' : 'Pídele a Juan que te ponga en la puerta.', owner ? <Link href="/admin/puerta" className="bg-neon-green text-black font-black rounded-2xl px-6 py-4">Ir a mi panel</Link> : null);
    }
    return shell(<div className="p-4 max-w-md mx-auto w-full flex flex-col gap-3"><p className="text-2xl font-black">¿Cuál fiesta?</p>{mine.map((n) => <Big key={n.event_id} tone="dark" onClick={() => setEventId(n.event_id)}>{n.title}</Big>)}</div>);
  }
  if (!d) return post.error ? message('No abre', errorText(post.error)) : message('Un momento…', 'Abriendo tu puesto.');
  if (isRefusal(post.error)) return message('Ya no tienes este puesto', errorText(post.error));
  if (d.bands.length) return <Recibir key={d.bands[0].id} eventId={eventId} band={d.bands[0]} reload={post.reload} />;
  // Antes de abrir, quien cobra ya puede contar y confirmar su base
  if (d.status === 'PREP' && !(d.role === 'CAJA' && !d.base_ok)) return message('Todo listo de tu parte', `Cuando Juan abra, esta pantalla cambia sola.${d.next?.from ? ` El precio sube a las ${clock(d.next.from)}.` : ''}`);
  if (d.status === 'CLOSED') return message('La puerta ya cerró', 'Gracias. Ya puedes cerrar esta pantalla.');
  const p = { eventId, d, offline: post.offline, reload: post.reload };
  return shell(d.role === 'CAJA' ? <Caja {...p} /> : <Entrada {...p} />, PUESTO[d.role]);
}

/** No se le dice cuántas anotó Juan: si cada uno cuenta por su lado, el error aparece ahí mismo y no al final. */
function Recibir({ eventId, band, reload }: { eventId: string; band: any; reload: () => void }) {
  const [qty, setQty] = useState('');
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [error, setError] = useState('');
  const send = async () => { try { await doorFetch(`/door/${eventId}/bands/${band.id}/receive`, band.numbered ? { first: Number(first), last: Number(last) } : { qty: Number(qty) }); reload(); } catch (e) { setError(errorText(e)); } };
  return (
    <Sheet title={`Te entregaron manillas ${band.color}`}>
      <p className="text-lg font-bold text-zinc-300">{band.numbered ? 'Mira el primer número y el último. Ponlas siempre en orden.' : 'Cuéntalas antes de recibirlas. Desde aquí respondes tú por ellas.'}</p>
      {band.numbered
        ? <div className="grid grid-cols-2 gap-3"><NumberField label="Primera" value={first} onChange={setFirst} autoFocus /><NumberField label="Última" value={last} onChange={setLast} /></div>
        : <NumberField label="Conté" value={qty} onChange={setQty} autoFocus />}
      {error && <Note>{error}</Note>}
      <Big onClick={send} disabled={band.numbered ? !first || !last : !qty}>Las recibo</Big>
    </Sheet>
  );
}
