"use client";
import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Circle } from 'lucide-react';
import Plan from '@/components/puerta/Plan';
import { Ronda } from '@/components/puerta/Ronda';
import { Big, Manilla, Note, NumberField, OfflineBar, Sheet, doorFetch, errorText, usePoll } from '@/components/puerta/comunes';
import { clock, inMinutes, isoToNightTime, nightTimeToIso, pesos } from '@/lib/puerta';

type Open = null | { kind: 'plan' | 'give' | 'other' | 'return' | 'hour' | 'close' | 'round' | 'bank'; color?: string };

const btn = 'min-h-[44px] px-4 rounded-xl font-black active:scale-95';
const Act = ({ onClick, children, main = false }: { onClick: () => void; children: React.ReactNode; main?: boolean }) => (
  <button type="button" onClick={onClick} className={`${btn} ${main ? 'bg-white text-black' : 'border border-zinc-500 text-white'}`}>{children}</button>
);

/** El panel de Juan: arriba, qué mirar ahora; abajo, las cuentas. Nadie más lo ve. */
export default function PuertaPanel({ params }: { params: { id: string } }) {
  const id = params.id;
  const { data: d, error, offline, reload } = usePoll<any>(`/door/${id}/panel`, 5000);
  const [open, setOpen] = useState<Open>(null);
  const [fail, setFail] = useState('');
  const act = async (path: string, body: any = {}) => { setFail(''); try { await doorFetch(`/door/${id}${path}`, body); setOpen(null); } catch (e: any) { setFail(e?.data?.missing ? `${e.message} ${e.data.missing.join('. ')}.` : errorText(e)); } reload(); };

  if (!d) return <div className="p-8 text-white font-bold">{error ? errorText(error) : 'Cargando…'}</div>;
  const n = d.night;
  const close = () => { setOpen(null); setFail(''); reload(); window.scrollTo(0, 0); };

  if (!n || open?.kind === 'plan') {
    return (
      <div className="p-5 max-w-xl mx-auto text-white pb-24">
        {n ? <button type="button" onClick={close} className="min-h-[44px] font-bold text-zinc-300">← Volver</button> : <Link href="/admin/puerta" className="min-h-[44px] inline-flex items-center font-bold text-zinc-300">← Otra fiesta</Link>}
        <h1 className="text-3xl font-black mt-2 mb-6">{d.event.title}</h1>
        <Plan eventId={id} eventDate={d.event.date} night={n} people={d.people ?? []} team={d.team} onSaved={close} />
      </div>
    );
  }

  const now = Date.parse(d.now);
  const t = d.totals;
  const red = d.alerts.some((a: any) => a.level === 'rojo');
  const head = n.status === 'CLOSED' ? { c: 'bg-zinc-800 text-white', t: 'Puerta cerrada' }
    : n.status === 'PREP' ? { c: 'bg-white text-black', t: 'Antes de abrir' }
    : !d.alerts.length ? { c: 'bg-neon-green text-black', t: 'Todo cuadra' }
    : red ? { c: 'bg-red-600 text-white', t: 'Mira esto ahora' } : { c: 'bg-amber-400 text-black', t: 'Cuando puedas, mira esto' };
  const checks = n.status === 'PREP' ? d.open_checks : [];

  return (
    <div className="text-white pb-24">
      <OfflineBar show={offline} />
      <div className={`${head.c} px-5 py-6`}>
        <div className="max-w-xl mx-auto">
          <p className="font-bold opacity-80">{d.event.title}</p>
          <h1 className="text-4xl font-black leading-tight">{head.t}</h1>
        </div>
      </div>
      <div className="max-w-xl mx-auto p-5 flex flex-col gap-8">
        {fail && <Note>{fail}</Note>}

        {n.status === 'PREP' && (
          <section className="flex flex-col gap-4">
            <ul className="flex flex-col gap-3">
              {checks.map((c: any) => (
                <li key={c.text} className="flex gap-3 items-start font-bold">{c.ok ? <CheckCircle2 className="w-6 h-6 text-neon-green shrink-0" /> : <Circle className="w-6 h-6 text-zinc-500 shrink-0" />}<span className={c.ok ? 'text-zinc-400' : 'text-white'}>{c.text}</span></li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3"><Act main onClick={() => setOpen({ kind: 'give' })}>Entregar manillas</Act><Act onClick={() => setOpen({ kind: 'plan' })}>Cambiar el plan</Act></div>
            <Big onClick={() => act('/open')}>Abrir la puerta</Big>
          </section>
        )}

        {d.alerts.length > 0 && (
          <ul className="flex flex-col gap-3">
            {d.alerts.map((a: any) => (
              <li key={a.key} className={`rounded-2xl p-4 border-2 ${a.level === 'rojo' ? 'border-red-500 bg-red-600/15' : 'border-amber-400/70 bg-amber-400/10'}`}>
                <p className="text-lg font-black leading-snug">{a.title}</p>
                <p className="font-bold text-zinc-200 mt-1">{a.action}</p>
              </li>
            ))}
          </ul>
        )}

        {(d.pending.length > 0 || d.void_asked.length > 0) && (
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-black">Esperan por ti</h2>
            {d.pending.map((s: any) => <div key={s.id} className="rounded-2xl bg-zinc-900 p-4 flex flex-col gap-3"><span className="font-black">Transferencia de {pesos(s.total)}{s.payer ? ` de ${s.payer}` : ''}, turno {s.number}</span><div className="flex gap-3"><Act main onClick={() => act(`/sales/${s.id}/confirm`)}>La veo en mi Nequi</Act><Act onClick={() => act(`/sales/${s.id}/void`)}>Anular</Act></div></div>)}
            {d.void_asked.map((s: any) => <div key={s.id} className="rounded-2xl bg-zinc-900 p-4 flex flex-col gap-3"><span className="font-black">Anular turno {s.number}, {pesos(s.total)}<span className="block font-bold text-zinc-300">{s.reason}{s.admitted ? '. Si ya tienen la manilla puesta, va a faltar en la cuenta.' : ''}</span></span><div className="flex gap-3"><Act main onClick={() => act(`/sales/${s.id}/void`)}>Anular</Act><Act onClick={() => act(`/sales/${s.id}/void`, { approve: false })}>No, dejarlo</Act></div></div>)}
          </section>
        )}

        {n.status !== 'PREP' && (
          <section>
            <h2 className="text-xl font-black mb-3">Gente</h2>
            <Num big={t.registered} label="han entrado con soporte" sub={`${t.qr_online} en línea · ${t.qr_courtesy} cortesías · ${t.registered - t.qr_online - t.qr_courtesy} en puerta`} />
            {d.last_round && <p className="font-bold text-zinc-300 mt-3">Última ronda, {clock(d.last_round.created_at)}: {d.last_round.bad ? `${d.last_round.bad} de ${d.last_round.people} sin la manilla correcta` : `las ${d.last_round.people} personas tenían la suya`}</p>}
            {n.status === 'OPEN' && <div className="mt-3"><Act onClick={() => setOpen({ kind: 'round' })}>Anotar una ronda adentro</Act></div>}
          </section>
        )}

        {n.status !== 'PREP' && (
          <section>
            <h2 className="text-xl font-black mb-3">Plata de la puerta</h2>
            <div className="grid grid-cols-2 gap-3"><Num big={pesos(t.cash)} label="en efectivo" /><Num big={pesos(t.transfer)} label="por transferencia, ya en tu cuenta" /></div>
            {d.withdrawals.length > 0 && <div className="mt-3 rounded-2xl bg-zinc-900 p-4"><p className="font-black text-lg">En la caja con candado: {pesos(d.withdrawals.reduce((a: number, w: any) => a + w.amount, 0))}</p><ul className="mt-1">{d.withdrawals.map((w: any) => <li key={w.id} className="font-bold text-zinc-300">Sobre de las {clock(w.at)}: {pesos(w.amount)}</li>)}</ul><div className="mt-3"><Act onClick={() => act('/cuts-received')}>La abrí y está todo</Act></div></div>}
            {d.people.filter((p: any) => p.role === 'CAJA').map((p: any) => (
              <div key={p.user_id} className="mt-3 rounded-2xl bg-zinc-900 p-4">
                <p className="font-black text-lg">En la caja de {p.name} debe haber {pesos(p.expected)}</p>
                <p className="font-bold text-zinc-300 mt-1">{p.last_cut ? `Último arqueo, ${clock(p.last_cut.created_at)}: ${p.last_cut.diff === 0 ? 'cuadró' : p.last_cut.diff < 0 ? `faltaron ${pesos(-p.last_cut.diff)}` : `sobraron ${pesos(p.last_cut.diff)}`}` : 'Todavía no se ha contado'}{p.cut_due_at && !p.cut_due ? `. El próximo, a las ${clock(p.cut_due_at)}` : ''}</p>
                {n.status === 'OPEN' && <div className="flex flex-wrap gap-3 mt-3"><Act main onClick={() => act('/ask-cut', { user_id: p.user_id })}>Pedir arqueo ya</Act>{p.cut_due && <Act onClick={() => act('/ask-cut', { user_id: p.user_id, snooze_min: 15 })}>Esperar 15 min</Act>}</div>}
              </div>
            ))}
          </section>
        )}

        {n.status !== 'CLOSED' && (
          <section>
            <h2 className="text-xl font-black mb-3">Transferencias</h2>
            <p className="font-bold">{!d.bank.linked ? 'El correo de Nequi no está conectado: cada transferencia la confirmas tú a mano.' : d.bank.ok ? 'Conectado al correo de Nequi. Se confirman solas cuando entra la plata.' : 'El correo de Nequi no contesta. Confirma tú, mirando la app de Nequi Negocios.'}</p>
            {d.loose.length > 0 && <div className="mt-3 rounded-2xl bg-zinc-900 p-4"><p className="font-black">Llegó plata que ningún turno reclama</p><ul className="mt-2 flex flex-col gap-1">{d.loose.map((p: any) => <li key={p.id} className="font-bold text-zinc-200">{pesos(p.amount)} de {p.payer}, {clock(p.paid_at)}</li>)}</ul></div>}
            {!d.bank.linked && <div className="mt-3"><Act onClick={() => setOpen({ kind: 'bank' })}>Conectar el correo</Act></div>}
          </section>
        )}

        <section>
          <div className="flex items-center justify-between gap-3 mb-3"><h2 className="text-xl font-black">Manillas</h2>{n.status === 'OPEN' && <Act onClick={() => act('/ask-check')}>Mirar cuántas van</Act>}</div>
          <ul className="flex flex-col gap-3">
            {d.colors.map((c: any) => (
              <li key={c.color} className="rounded-2xl bg-zinc-900 p-4">
                <div className="flex items-center justify-between gap-3"><Manilla color={c.color} /><span className="font-bold text-zinc-300">{c.use}</span></div>
                <dl className="grid grid-cols-3 gap-2 mt-3 text-center">
                  {[['entregadas', c.delivered - c.other], ['puestas', c.used], [c.returned === null ? 'deben quedar' : 'sobraron', c.returned ?? c.left]].map(([k, v]) => <div key={k as string} className="flex flex-col-reverse"><dt className="text-sm font-bold text-zinc-300">{k}</dt><dd className="text-2xl font-black tabular-nums">{v}</dd></div>)}
                </dl>
                {c.damaged > 0 && <p className="mt-3 font-bold text-zinc-300">{c.damaged === 1 ? '1 dañada' : `${c.damaged} dañadas`}: pídelas al cerrar.</p>}
                {c.missing !== null && <p className={`mt-3 font-black ${c.missing === 0 ? 'text-neon-green' : 'text-red-400'}`}>{c.returned === null && c.checked_at ? `A las ${clock(c.checked_at)}: ` : ''}{c.missing === 0 ? 'Cuadran' : c.missing > 0 ? `Faltan ${c.missing}${c.price ? `, son ${pesos(c.missing * c.price)}` : ''}` : `Sobran ${-c.missing}`}</p>}
                {n.status !== 'CLOSED' && <div className="flex flex-wrap gap-3 mt-3"><Act onClick={() => setOpen({ kind: 'give', color: c.color })}>Entregar</Act>{c.delivered > 0 && c.returned === null && n.status === 'OPEN' && <Act onClick={() => setOpen({ kind: 'return', color: c.color })}>Recoger</Act>}{c.delivered > 0 && !d.bands.some((b: any) => b.kind === 'DELIVERY' && b.color === c.color && b.last_no) && <Act onClick={() => setOpen({ kind: 'other', color: c.color })}>Poner aparte</Act>}</div>}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-black mb-3">Precio</h2>
          <p className="font-bold">Ahora {pesos(d.stage.price)}, manilla {d.stage.color}.</p>
          {d.next?.from && n.status !== 'CLOSED' && <><p className="font-bold text-amber-300 mt-1">Sube a {pesos(d.next.price)} a las {clock(d.next.from)}, en {inMinutes(d.next.from, now)}.</p><div className="mt-3"><Act onClick={() => setOpen({ kind: 'hour' })}>Correr la hora</Act></div></>}
        </section>

        {n.status === 'OPEN' && <Big tone="dark" onClick={() => setOpen({ kind: 'close' })}>Cerrar la puerta</Big>}
        {n.status === 'OPEN' && <button type="button" onClick={() => setOpen({ kind: 'plan' })} className="min-h-[44px] text-zinc-300 font-bold underline">Cambiar equipo o precios</button>}
        {n.status === 'CLOSED' && n.close_note && <p className="font-bold text-zinc-200">Tu nota: {n.close_note}</p>}

        <details>
          <summary className="min-h-[44px] flex items-center font-black text-xl cursor-pointer">Todo lo que ha pasado</summary>
          <ul className="divide-y divide-zinc-800">{d.log.map((l: any) => <li key={l.id} className="py-3 font-bold"><span className="text-zinc-400 tabular-nums mr-2">{clock(l.created_at)}</span>{l.user_id ? `${d.team.find((u: any) => u.id === l.user_id)?.name ?? 'Alguien'}: ` : ''}{l.detail}</li>)}</ul>
        </details>
      </div>

      {open && ['give', 'other', 'return'].includes(open.kind) && <MoverManillas key={open.kind + open.color} open={open} d={d} fail={fail} onClose={close} act={act} />}
      {open?.kind === 'bank' && <Conectar onClose={close} />}
      {open?.kind === 'hour' && <CorrerHora d={d} fail={fail} onClose={close} act={act} />}
      {open?.kind === 'close' && <Cerrar d={d} fail={fail} onClose={close} act={act} />}
      {open?.kind === 'round' && <Ronda eventId={id} onClose={close} />}
    </div>
  );
}

const Num = ({ big, label, sub }: { big: React.ReactNode; label: string; sub?: string }) => (
  <div className="rounded-2xl bg-zinc-900 p-4"><p className="text-3xl font-black tabular-nums">{big}</p><p className="font-bold text-zinc-200">{label}</p>{sub && <p className="text-sm font-bold text-zinc-400 mt-1">{sub}</p>}</div>
);

function MoverManillas({ open, d, fail, onClose, act }: any) {
  const [color, setColor] = useState<string>(open.color ?? '');
  // Las de pago van a quien cobra; las demás, a quien lee los QR
  const pays = d.night.stages.some((s: any) => s.color === color);
  const who = d.people.find((p: any) => p.role === (pays ? 'CAJA' : 'PUERTA'));
  const [qty, setQty] = useState('');
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [note, setNote] = useState('');
  const title = { give: 'Entregar manillas', other: 'Poner manillas aparte', return: 'Recoger manillas' }[open.kind as 'give'];
  const row = d.colors.find((c: any) => c.color === color);
  const byNumber = first && last ? Number(last) - Number(first) + 1 : null;
  // Al recoger las numeradas también basta el número que sigue
  const given = d.bands.filter((b: any) => b.kind === 'DELIVERY' && b.color === color);
  const lastNo: number | null = given.length === 1 ? given[0].last_no : null;
  const [next, setNext] = useState('');
  const n = open.kind === 'return' && lastNo !== null ? (next === '' ? null : lastNo - Number(next) + 1) : byNumber ?? (qty === '' ? null : Number(qty));
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="flex flex-wrap gap-3" role="group" aria-label="Color">
        {d.colors.map((c: any) => <button key={c.color} type="button" aria-pressed={color === c.color} onClick={() => setColor(c.color)} className={`rounded-full p-1 border-4 ${color === c.color ? 'border-white' : 'border-transparent'}`}><Manilla color={c.color} /></button>)}
      </div>
      {open.kind === 'give' && color && <p className="text-lg font-bold text-zinc-300">{who ? `Van todas a ${who.name}, ${pays ? 'que cobra y las pone en el acto' : 'que lee los QR'}. Si están numeradas, escribe solo la primera y la última.` : `En el plan falta quién ${pays ? 'cobra' : 'lee los QR'}.`}</p>}
      {open.kind === 'other' && <p className="text-lg font-bold text-zinc-300">Para artistas y equipo: salen de las que tiene {who?.name ?? 'la entrada'}.</p>}
      {open.kind === 'return' && row && <p className="text-lg font-bold text-zinc-300">Cuéntenlas los dos juntos.</p>}
      {open.kind === 'give' && (
        <div>
          <div className="grid grid-cols-2 gap-3"><NumberField label="Primera" value={first} onChange={setFirst} /><NumberField label="Última" value={last} onChange={setLast} /></div></div>
      )}
      {open.kind === 'return' && lastNo !== null
        ? <NumberField label="¿Qué número sigue?" value={next} onChange={setNext} hint={n !== null && n >= 0 ? `Sobraron ${n}` : undefined} autoFocus />
        : <NumberField label={open.kind === 'give' ? 'Sin número: cuántas son' : 'Cuántas son'} value={byNumber !== null && byNumber > 0 ? String(byNumber) : qty} onChange={setQty} />}
      {open.kind === 'other' && <label><span className="block font-bold text-zinc-300 mb-2">Para quién</span><input value={note} onChange={(e) => setNote(e.target.value)} className="w-full bg-black border-2 border-zinc-700 rounded-2xl px-4 py-4 text-xl font-bold outline-none focus:border-neon-green" /></label>}
      {fail && <Note>{fail}</Note>}
      <Big disabled={!color || n === null || n < 0 || (open.kind === 'give' && !who)} onClick={() => act('/bands', { kind: { give: 'DELIVERY', other: 'OTHER', return: 'RETURN' }[open.kind as 'give'], color, qty: n, first_no: first || undefined, last_no: last || undefined, note: note || undefined  })}>{title}</Big>
    </Sheet>
  );
}

function Conectar({ onClose }: { onClose: () => void }) {
  const [link, setLink] = useState('');
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const send = async () => { setBusy(true); setMsg(''); try { setOk((await doorFetch('/door/bank-feed', { link }, 'PUT')).last30days); } catch (e) { setMsg(errorText(e)); } setBusy(false); };
  if (ok !== null) return <Sheet title="Conectado"><p className="text-lg font-bold text-zinc-200">Encontró {ok} {ok === 1 ? 'pago recibido' : 'pagos recibidos'} en los últimos 30 días.</p><Big onClick={onClose}>Listo</Big></Sheet>;
  return (
    <Sheet title="Conectar el correo de Nequi" onClose={onClose}>
      <p className="text-lg font-bold text-zinc-300">Pega el enlace del programa que lee los avisos de Nequi.</p>
      <input aria-label="Enlace" value={link} onChange={(e) => setLink(e.target.value)} autoComplete="off" className="w-full bg-black border-2 border-zinc-700 rounded-2xl px-4 py-4 text-lg font-bold text-white outline-none focus:border-neon-green" />
      {msg && <Note>{msg}</Note>}
      <Big onClick={send} disabled={!link || busy}>{busy ? 'Probando…' : 'Probar y conectar'}</Big>
    </Sheet>
  );
}

function CorrerHora({ d, fail, onClose, act }: any) {
  const [time, setTime] = useState(isoToNightTime(d.next.from));
  const plus = (m: number) => setTime(isoToNightTime(new Date(Date.parse(d.next.from) + m * 60000).toISOString()));
  return (
    <Sheet title={`¿A qué hora sube a ${pesos(d.next.price)}?`} onClose={onClose}>
      <div className="grid grid-cols-2 gap-3"><Big tone="dark" onClick={() => plus(30)}>30 min más</Big><Big tone="dark" onClick={() => plus(60)}>1 hora más</Big></div>
      <input type="time" aria-label="Hora del cambio" value={time} onChange={(e) => setTime(e.target.value)} className="w-full bg-black border-2 border-zinc-700 rounded-2xl px-4 py-4 text-3xl font-black text-white outline-none focus:border-neon-green" />
      <p className="text-lg font-bold text-zinc-300">Le cambia a la caja y a la entrada al mismo tiempo, y queda anotado.</p>
      {fail && <Note>{fail}</Note>}
      <Big onClick={() => act('/stage-time', { stage_id: d.next.id, from: nightTimeToIso(d.event.date, time) })}>Dejarlo a esa hora</Big>
    </Sheet>
  );
}

function Cerrar({ d, fail, onClose, act }: any) {
  const [note, setNote] = useState('');
  const ok = d.close_checks.every((c: any) => c.ok);
  return (
    <Sheet title="Cerrar la puerta" onClose={onClose}>
      <ul className="flex flex-col gap-3">{d.close_checks.map((c: any) => <li key={c.text} className="flex gap-3 items-start text-lg font-bold">{c.ok ? <CheckCircle2 className="w-6 h-6 text-neon-green shrink-0 mt-0.5" /> : <Circle className="w-6 h-6 text-zinc-500 shrink-0 mt-0.5" />}<span className={c.ok ? 'text-zinc-400' : 'text-white'}>{c.text}</span></li>)}</ul>
      {d.colors.some((c: any) => c.damaged > 0) && <p className="text-lg font-bold text-amber-300">Pide las dañadas: {d.colors.filter((c: any) => c.damaged > 0).map((c: any) => `${c.damaged} ${c.color}`).join(', ')}. Si no las tienen, fueron puestas.</p>}
      <label><span className="block font-bold text-zinc-300 mb-2">Si algo no cuadró, qué pasó</span><textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="w-full bg-black border-2 border-zinc-700 rounded-2xl p-4 text-lg font-bold outline-none focus:border-neon-green" /></label>
      {fail && <Note>{fail}</Note>}
      <Big onClick={() => act('/close', { note })} disabled={!ok}>{ok ? 'Cerrar' : 'Todavía falta algo'}</Big>
    </Sheet>
  );
}
