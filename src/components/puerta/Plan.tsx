"use client";
import { useState } from 'react';
import { isoToNightTime, nightTimeToIso, parseMoney, swatch } from '@/lib/puerta';
import { Big, Note, doorFetch, errorText } from './comunes';

const COLORES = ['Verde', 'Rosada', 'Naranja', 'Azul', 'Amarilla', 'Morada', 'Roja', 'Blanca', 'Negra', 'Dorada'];
const inp = 'w-full bg-black border border-zinc-600 focus:border-neon-green rounded-xl px-3 h-12 text-white font-bold outline-none';

function Color({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className="w-6 h-6 rounded-full shrink-0 border border-white/30" style={{ background: value ? swatch(value) : 'transparent' }} />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={inp}>
        <option value="">Color…</option>
        {Array.from(new Set([...COLORES, value].filter(Boolean))).map((c) => <option key={c}>{c}</option>)}
      </select>
    </span>
  );
}

/** Lo que se decide antes: precios con su hora y su color, y quién hace qué. */
export default function Plan({ eventId, eventDate, night, people, team, onSaved }: { eventId: string; eventDate: string; night: any; people: any[]; team: any[]; onSaved: () => void }) {
  const [stages, setStages] = useState<Array<{ id: string; price: string; time: string; color: string }>>(
    night?.stages?.map((s: any) => ({ id: s.id, price: String(s.price), time: isoToNightTime(s.from), color: s.color })) ?? [{ id: 'p1', price: '', time: '', color: '' }],
  );
  const [qr, setQr] = useState(night?.qr_color ?? '');
  const [courtesy, setCourtesy] = useState(night?.courtesy_color ?? '');
  const [every, setEvery] = useState(String(night?.cut_every_min ?? 60));
  const [limit, setLimit] = useState(String(night?.cash_limit ?? 300000));
  const of = (r: string) => people.find((p) => p.role === r);
  const [caja, setCaja] = useState(of('CAJA')?.user_id ?? '');
  const [base, setBase] = useState(String(of('CAJA')?.base_cash ?? ''));
  const [puerta, setPuerta] = useState(of('PUERTA')?.user_id ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (i: number, k: string, v: string) => setStages(stages.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  const who = (value: string, onChange: (v: string) => void, label: string, none: string) => (
    <label className="block"><span className="block font-bold text-zinc-300 mb-1">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inp}><option value="">{none}</option>{team.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
  );

  const save = async () => {
    setBusy(true); setError('');
    const list = [
      caja && { user_id: caja, role: 'CAJA', base_cash: parseMoney(base) ?? 0 },
      puerta && { user_id: puerta, role: 'PUERTA' },
    ].filter(Boolean);
    try {
      await doorFetch(`/door/${eventId}/plan`, {
        stages: stages.map((s, i) => ({ id: s.id, name: `Precio ${i + 1}`, price: parseMoney(s.price) ?? -1, from: s.time ? nightTimeToIso(eventDate, s.time) : null, color: s.color })),
        qr_color: qr, courtesy_color: courtesy, cut_every_min: Number(every), cash_limit: parseMoney(limit) ?? 300000, people: list,
      }, 'PUT');
      onSaved();
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };

  return (
    <div className="flex flex-col gap-7">
      <section>
        <h3 className="text-xl font-black mb-1">Precios de puerta</h3>
        <p className="text-zinc-300 font-bold mb-3">Un color de manilla por precio. La pantalla de la caja cambia sola a esa hora.</p>
        <div className="flex flex-col gap-3">
          {stages.map((s, i) => (
            <div key={s.id} className="rounded-2xl bg-zinc-900 border border-zinc-700 p-3 grid grid-cols-2 gap-3">
              <label><span className="block text-sm font-bold text-zinc-300 mb-1">Precio</span><input inputMode="numeric" value={s.price ? Number(s.price).toLocaleString('es-CO').replace(/,/g, '.') : ''} onChange={(e) => set(i, 'price', e.target.value.replace(/\D/g, ''))} className={inp} /></label>
              <label><span className="block text-sm font-bold text-zinc-300 mb-1">{i === 0 ? 'Desde que se abre' : 'Desde las'}</span><input type="time" disabled={i === 0} value={i === 0 ? '' : s.time} onChange={(e) => set(i, 'time', e.target.value)} className={`${inp} disabled:opacity-40`} /></label>
              <div className="col-span-2 flex items-center gap-3"><div className="flex-1"><Color label={`Manilla del precio ${i + 1}`} value={s.color} onChange={(v) => set(i, 'color', v)} /></div>
                {stages.length > 1 && i > 0 && <button type="button" onClick={() => setStages(stages.filter((_, j) => j !== i))} className="h-12 px-4 rounded-xl border border-zinc-600 font-bold">Quitar</button>}</div>
            </div>
          ))}
          {stages.length < 6 && <button type="button" onClick={() => setStages([...stages, { id: `p${Date.now()}`, price: '', time: '', color: '' }])} className="h-12 rounded-xl border border-dashed border-zinc-500 font-bold">Agregar otro precio</button>}
        </div>
      </section>
      <section className="grid grid-cols-2 gap-3">
        <h3 className="col-span-2 text-xl font-black">Las otras manillas</h3>
        <div><span className="block font-bold text-zinc-300 mb-1">Entrada en línea</span><Color label="Manilla de entrada en línea" value={qr} onChange={setQr} /></div>
        <div><span className="block font-bold text-zinc-300 mb-1">Cortesía</span><Color label="Manilla de cortesía" value={courtesy} onChange={setCourtesy} /></div>
      </section>
      <section className="flex flex-col gap-3">
        <h3 className="text-xl font-black">Quién hace qué</h3>
        {who(puerta, setPuerta, 'Entrada: lee el QR y pone la manilla de quien compró en línea', 'Nadie todavía')}
        {who(caja, setCaja, 'Caja: cobra y pone la manilla en el acto', 'Nadie: solo entra quien compró en línea')}
        {caja && <label className="block"><span className="block font-bold text-zinc-300 mb-1">Con cuánta base arranca la caja</span><input inputMode="numeric" value={base ? Number(base).toLocaleString('es-CO').replace(/,/g, '.') : ''} onChange={(e) => setBase(e.target.value.replace(/\D/g, ''))} className={inp} /></label>}
      </section>
      <section className="grid grid-cols-2 gap-3">
        <h3 className="col-span-2 text-xl font-black">La caja</h3>
        <label><span className="block font-bold text-zinc-300 mb-1">Contarla cada</span><select value={every} onChange={(e) => setEvery(e.target.value)} className={inp}>{[30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m} minutos</option>)}</select></label>
        <label><span className="block font-bold text-zinc-300 mb-1">Avisarme si pasa de</span><input inputMode="numeric" value={limit ? Number(limit).toLocaleString('es-CO').replace(/,/g, '.') : ''} onChange={(e) => setLimit(e.target.value.replace(/\D/g, ''))} className={inp} /></label>
      </section>
      {error && <Note>{error}</Note>}
      <Big onClick={save} disabled={busy}>{busy ? 'Guardando…' : 'Guardar el plan'}</Big>
    </div>
  );
}
