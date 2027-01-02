"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { changeFor, clock, flushQueue, inMinutes, newId, parseMoney, pesos, stageAt, type QueuedSale } from '@/lib/puerta';
import Danada from './Danada';
import { Big, Manilla, Note, NumberField, OfflineBar, Sheet, buzz, doorFetch, errorText, isRefusal } from './comunes';

type Receipt = { people: number; color: string; from: number | null; offline?: boolean };

/** «la 147», «la 147 y la 148» o «de la 147 a la 150». */
const numeros = (from: number | null, n: number) => (from === null ? '' : n === 1 ? `la ${from}` : n === 2 ? `la ${from} y la ${from + 1}` : `de la ${from} a la ${from + n - 1}`);

/**
 * Caja en dos toques: cuántos son y cómo pagan. El precio lo pone la hora, el vuelto ya sale hecho y la pantalla
 * vuelve sola al principio. No hay nada que escribir.
 */
export default function Caja({ eventId, d, offline, reload }: { eventId: string; d: any; offline: boolean; reload: () => void }) {
  /** null = escogiendo cuántos son; 0 = «más de cuatro». */
  const [people, setPeople] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [waitId, setWaitId] = useState<string | null>(null);
  const [cutOpen, setCutOpen] = useState(false);
  const [voiding, setVoiding] = useState<any>(null);
  const [queue, setQueue] = useState<QueuedSale[]>([]);
  const [clockNow, setClockNow] = useState(() => Date.now());
  const key = `puerta_cola_${eventId}`;

  useEffect(() => { const id = setInterval(() => setClockNow(Date.now()), 5000); return () => clearInterval(id); }, []);

  // ── Cobros guardados sin internet ──
  useEffect(() => { try { setQueue(JSON.parse(localStorage.getItem(key) || '[]')); } catch { /* nada guardado */ } }, [key]);
  const saveQueue = useCallback((q: QueuedSale[]) => { setQueue(q); try { localStorage.setItem(key, JSON.stringify(q)); } catch { /* sin espacio */ } }, [key]);
  const flushing = useRef(false);
  useEffect(() => {
    if (!queue.length || offline || flushing.current) return;
    flushing.current = true;
    flushQueue(queue, async (q) => {
      try { await doorFetch(`/door/${eventId}/sales`, { ...q, method: 'CASH', offline: true }); return 'ok'; }
      catch (e) { return isRefusal(e) ? 'rejected' : 'retry'; }
    }).then(({ left, rejected }) => {
      saveQueue(left);
      if (rejected.length) setError(`${rejected.length} cobros guardados no se pudieron registrar. Avísale a Juan ya.`);
      reload();
    }).finally(() => { flushing.current = false; });
  }, [queue, offline, eventId, saveQueue, reload]);

  const stage = (offline ? stageAt(d.stages, clockNow) : d.stage) ?? d.stage;
  const total = stage.price * (people || 0);
  const waiting = waitId ? d.sales.find((s: any) => s.id === waitId) : null;

  const done = (r: Receipt) => { buzz(120); setReceipt(r); setPeople(null); setError(''); };

  // El recibo se quita solo: con la fila encima, un toque menos por cada cobro
  useEffect(() => {
    if (!receipt || receipt.offline) return;
    const id = setTimeout(() => setReceipt(null), 3500);
    return () => clearTimeout(id);
  }, [receipt]);

  useEffect(() => { if (waiting?.status === 'VOID') setWaitId(null); }, [waiting?.status]);

  /** Llegó la transferencia y ya les puso las manillas. */
  const placed = async (x: any) => { try { await doorFetch(`/door/${eventId}/sales/${x.id}/admit`, {}); buzz(120); } catch (e) { setError(errorText(e)); } setWaitId(null); reload(); };

  const sell = async (method: 'CASH' | 'TRANSFER') => {
    if (busy || !people) return;
    setBusy(true); setError('');
    const client_id = newId();
    try {
      const s = await doorFetch(`/door/${eventId}/sales`, { client_id, people, method, price: stage.price });
      if (s.status === 'PAID') done({ people: s.people, color: s.color, from: s.band_from ?? null });
      else { setWaitId(s.id); setPeople(null); }
      reload();
    } catch (e: any) {
      if (isRefusal(e)) {
        if (e.data?.code === 'CUT_REQUIRED') setCutOpen(true); else setError(e.message);
        reload();
      } else if (method === 'CASH') {
        // Ya recibió el billete: el cobro queda guardado aquí y se manda solo cuando vuelva la señal.
        saveQueue([...queue, { client_id, people, price: stage.price, color: stage.color, sold_at: new Date().toISOString() }]);
        done({ people, color: stage.color, from: null, offline: true });
      } else setError('Sin internet no se puede confirmar una transferencia. Solo efectivo.');
    } finally { setBusy(false); }
  };

  if (!d.base_ok) return <Base eventId={eventId} reload={reload} />;
  if (d.cut.locked || cutOpen) return <Arqueo eventId={eventId} forced={d.cut.locked} surprise={d.cut.surprise} onClose={() => { setCutOpen(false); reload(); }} />;

  if (receipt) {
    return (
      <button type="button" onClick={() => setReceipt(null)} className="flex-1 w-full bg-neon-green text-black flex flex-col items-center justify-center gap-4 p-6 text-center">
        <Pon people={receipt.people} color={receipt.color} from={receipt.from} />
        {receipt.offline && <span className="text-lg font-bold max-w-[18rem]">No hay internet. Queda guardado en este celular.</span>}
      </button>
    );
  }

  // La transferencia se pone en verde sola cuando el banco avisa
  if (waiting?.status === 'PAID' && !waiting.admitted) {
    return (
      <div className="flex-1 bg-neon-green text-black flex flex-col items-center justify-center gap-4 p-6 text-center">
        <span className="text-3xl font-black">Llegó la plata</span>
        <Pon people={waiting.people} color={waiting.color} from={waiting.band_from ?? null} />
        <div className="w-full max-w-sm mt-6"><Big tone="white" onClick={() => placed(waiting)}>Ya las puse</Big></div>
      </div>
    );
  }

  if (waiting?.status === 'PENDING') {
    const options = d.payments.filter((p: any) => p.amount === waiting.total);
    return (
      <div className="flex-1 flex flex-col p-4 max-w-md mx-auto w-full gap-4">
        <div className="rounded-3xl bg-amber-400 text-black p-6 flex flex-col items-center text-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin" />
          <p className="text-5xl font-black">{pesos(waiting.total)}</p>
          <p className="text-xl font-black">No ha llegado</p>
          <p className="text-lg font-bold">Un pantallazo no sirve. Esta pantalla se pone verde cuando entre la plata.</p>
        </div>
        {options.length > 0 && (
          <div className="flex flex-col gap-3">
            <p className="text-lg font-bold text-white">Llegaron estos pagos por el mismo valor. ¿Cuál es?</p>
            {options.map((p: any) => (
              <button key={p.id} type="button" onClick={async () => { try { await doorFetch(`/door/${eventId}/sales/${waiting.id}/assign`, { payment_id: p.id }); } catch (e) { setError(errorText(e)); } reload(); }}
                className="rounded-2xl bg-white text-black p-4 text-left active:scale-[0.98]">
                <span className="block text-xl font-black">{p.payer}</span>
                <span className="block font-bold text-zinc-600">{pesos(p.amount)} · {clock(p.paid_at)}</span>
              </button>
            ))}
          </div>
        )}
        {error && <Note>{error}</Note>}
        <div className="mt-auto flex flex-col gap-3">
          <Big tone="dark" onClick={() => setWaitId(null)}>Atender a otro mientras llega</Big>
          <button type="button" onClick={async () => { try { await doorFetch(`/door/${eventId}/sales/${waiting.id}/void-ask`, {}); setWaitId(null); } catch (e) { setError(errorText(e)); } reload(); }} className="min-h-[48px] text-zinc-300 font-bold underline">Mejor paga en efectivo</button>
        </div>
      </div>
    );
  }

  const pendings = d.sales.filter((s: any) => s.status === 'PENDING');
  const last = d.sales.find((s: any) => s.status === 'PAID' && !s.void_asked);
  const ready = d.sales.filter((s: any) => s.status === 'PAID' && !s.admitted);
  const canUndo = last && last.method === 'CASH' && clockNow - Date.parse(last.sold_at) < 85000;

  // ── Segundo toque: cómo pagan ──
  if (people !== null && people > 0) {
    return (
      <div className="flex-1 flex flex-col p-4 max-w-md mx-auto w-full gap-4">
        <OfflineBar show={offline} queued={queue.length} />
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          <p className="text-2xl font-black text-zinc-300">{people} {people === 1 ? 'persona' : 'personas'}</p>
          <p className="text-7xl font-black text-white tabular-nums leading-tight">{pesos(total)}</p>
          <div className="text-xl font-bold text-amber-300 mt-2">{changeFor(total).map((c) => <p key={c.bill}>De {pesos(c.bill)}, devuelves {pesos(c.change)}</p>)}</div>
        </div>
        {error && <Note>{error}</Note>}
        <button type="button" onClick={() => sell('CASH')} disabled={busy} className="min-h-[120px] rounded-3xl bg-neon-green text-black text-4xl font-black active:scale-[0.98] disabled:opacity-50">{busy ? 'Un momento…' : 'Efectivo'}</button>
        <button type="button" onClick={() => sell('TRANSFER')} disabled={busy || offline} className="min-h-[120px] rounded-3xl bg-[#da0081] text-white text-4xl font-black active:scale-[0.98] disabled:opacity-40">Nequi</button>
        <button type="button" onClick={() => { setPeople(null); setError(''); }} className="min-h-[52px] text-lg font-bold text-zinc-300">← Volver</button>
      </div>
    );
  }

  // ── Primer toque: cuántos son ──
  return (
    <div className="flex-1 flex flex-col">
      <OfflineBar show={offline} queued={queue.length} />
      {d.cut.due && <button type="button" onClick={() => setCutOpen(true)} className="bg-white text-black font-black text-lg px-4 py-4">{d.cut.surprise ? 'Juan pidió contar la caja' : 'Ahora que bajó la fila, cuenta la caja'} →</button>}
      <div className="flex-1 flex flex-col p-4 max-w-md mx-auto w-full gap-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-2xl font-black text-white whitespace-nowrap">¿Cuántos son?</p>
          <Manilla color={stage.color}>{stage.color}{d.next_no ? ` ${d.next_no}` : ''}</Manilla>
        </div>
        {d.next?.from && Date.parse(d.next.from) - clockNow < 60 * 60000 && <p className="text-lg font-bold text-amber-300 -mt-2">Sube a {pesos(d.next.price)} en {inMinutes(d.next.from, clockNow)}</p>}
        {error && <Note>{error}</Note>}
        {ready.map((s: any) => (
          <button key={s.id} type="button" onClick={() => setWaitId(s.id)} className="rounded-2xl bg-neon-green text-black font-black text-lg p-4 text-left">Llegó la de {pesos(s.total)}: pon {s.people} {s.color} →</button>
        ))}
        {pendings.map((s: any) => (
          <button key={s.id} type="button" onClick={() => setWaitId(s.id)} className="rounded-2xl bg-amber-400 text-black font-black text-lg p-4 text-left">Falta que llegue {pesos(s.total)}, turno {s.number}</button>
        ))}
        {people === 0 ? (
          <div className="flex-1 grid grid-cols-3 gap-3" role="group" aria-label="Más de cuatro personas">
            {[5, 6, 7, 8, 9, 10, 12, 15, 20].map((n) => <button key={n} type="button" onClick={() => setPeople(n)} className="rounded-3xl bg-zinc-800 text-white text-4xl font-black active:scale-95 min-h-[90px]">{n}</button>)}
          </div>
        ) : (
          <div className="flex-1 grid grid-cols-2 gap-3" role="group" aria-label="Cuántas personas">
            {[1, 2, 3, 4].map((n) => (
              <button key={n} type="button" onClick={() => setPeople(n)} className="rounded-3xl bg-white text-black active:scale-95 min-h-[130px] flex flex-col items-center justify-center">
                <span className="text-7xl font-black leading-none">{n}</span>
                <span className="text-xl font-bold mt-1">{pesos(stage.price * n)}</span>
              </button>
            ))}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setPeople(people === 0 ? null : 0)} className="min-h-[60px] rounded-2xl bg-zinc-800 text-white text-lg font-black">{people === 0 ? 'Cuatro o menos' : 'Más de 4'}</button>
          {canUndo ? (
            <button type="button" onClick={async () => { try { await doorFetch(`/door/${eventId}/sales/${last.id}/void-ask`, { reason: 'Lo deshizo' }); } catch (e) { setError(errorText(e)); } reload(); }} className="min-h-[60px] rounded-2xl border-2 border-zinc-500 text-white text-lg font-black">Deshacer {last.people} {last.color}</button>
          ) : last ? (
            <button type="button" onClick={() => setVoiding(last)} className="min-h-[60px] rounded-2xl text-zinc-300 text-lg font-bold underline">Me equivoqué</button>
          ) : <span />}
        </div>
        <Danada eventId={eventId} color={stage.color} reload={reload} />
      </div>
      {voiding && <Anular eventId={eventId} sale={voiding} onClose={() => { setVoiding(null); reload(); }} />}
    </div>
  );
}

function Pon({ people, color, from }: { people: number; color: string; from: number | null }) {
  return (
    <>
      <span className="text-2xl font-black">Pon</span>
      <span className="text-[9rem] font-black leading-none -my-2">{people}</span>
      <Manilla color={color} big />
      {from !== null && <span className="text-2xl font-black">{numeros(from, people)}</span>}
    </>
  );
}

function Base({ eventId, reload }: { eventId: string; reload: () => void }) {
  const [v, setV] = useState('');
  const [error, setError] = useState('');
  const send = async () => { try { await doorFetch(`/door/${eventId}/base-ok`, { counted: parseMoney(v) }); reload(); } catch (e) { setError(errorText(e)); } };
  return (
    <Sheet title="Cuenta la plata con la que arrancas">
      <NumberField label="Hay en la caja" value={v} onChange={setV} money autoFocus />
      {error && <Note>{error}</Note>}
      <Big onClick={send} disabled={parseMoney(v) === null}>Esto hay</Big>
    </Sheet>
  );
}

/** El arqueo es a ciegas: la pantalla no dice cuánto debería haber, ni antes ni después. */
function Arqueo({ eventId, forced, surprise, onClose }: { eventId: string; forced: boolean; surprise: boolean; onClose: () => void }) {
  const [counted, setCounted] = useState('');
  const [out, setOut] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const c = parseMoney(counted);
  const w = parseMoney(out) ?? 0;
  const send = async () => {
    setBusy(true); setError('');
    try { await doorFetch(`/door/${eventId}/cuts`, { counted: c, withdrawn: w }); buzz(120); onClose(); }
    catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Sheet title="Cuenta la caja" onClose={forced ? undefined : onClose}>
      {(forced || surprise) && <p className="text-lg font-bold text-amber-300 -mt-2">{forced ? 'Van dos horas sin contar. El efectivo está en pausa hasta que lo hagas.' : 'Juan pidió contarla.'}</p>}
      <NumberField label="Toda la plata que hay, con la base" value={counted} onChange={setCounted} money autoFocus />
      <NumberField label="¿Cuánta metes en la caja con candado?" value={out} onChange={setOut} money hint={c !== null ? `Te quedan ${pesos(Math.max(0, c - w))} para dar vueltas` : 'Deja solo lo de dar vueltas. En un sobre, con la hora'} />
      {error && <Note>{error}</Note>}
      <Big onClick={send} disabled={c === null || w > (c ?? 0) || busy}>{busy ? 'Un momento…' : 'Listo'}</Big>
    </Sheet>
  );
}

const MOTIVOS = ['Puse mal cuántas personas eran', 'Pagó de otra forma', 'Se arrepintió y le devolví'];

function Anular({ eventId, sale, onClose }: { eventId: string; sale: any; onClose: () => void }) {
  const [error, setError] = useState('');
  const send = async (reason: string) => { try { await doorFetch(`/door/${eventId}/sales/${sale.id}/void-ask`, { reason }); onClose(); } catch (e) { setError(errorText(e)); } };
  return (
    <Sheet title={`¿Qué pasó con el turno ${sale.number}?`} onClose={onClose}>
      <p className="text-lg font-bold text-zinc-300">Juan lo aprueba desde su celular.</p>
      {MOTIVOS.map((m) => <Big key={m} tone="dark" onClick={() => send(m)}>{m}</Big>)}
      {error && <Note>{error}</Note>}
    </Sheet>
  );
}
