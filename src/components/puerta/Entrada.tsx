"use client";
import { useEffect, useRef, useState } from 'react';
import { API_URL, getAuthToken, refreshSession } from '@/lib/session';
import { extractScanToken, postScan } from '@/lib/scan-client';
import { isPassPayload } from '@/lib/pass';
import { clock } from '@/lib/puerta';
import Contar from './Contar';
import Danada from './Danada';
import { Big, Manilla, NumberField, OfflineBar, Sheet, buzz } from './comunes';

type Result = { ok: true; name: string; color: string; dni: string | null; personal: boolean } | { ok: false; title: string; text: string; retry?: string };

/** Entrada: solo quien compró en línea. Lee el QR y pone la manilla que dice la pantalla. No recibe plata. */
export default function Entrada({ eventId, d, offline, reload }: { eventId: string; d: any; offline: boolean; reload: () => void }) {
  const [result, setResult] = useState<Result | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const [counting, setCounting] = useState(false);
  const [asking, setAsking] = useState(false);
  const busy = useRef(false);
  const colors = useRef({ qr: d.qr_color, courtesy: d.courtesy_color });
  colors.current = { qr: d.qr_color, courtesy: d.courtesy_color || d.qr_color };

  // El mismo celular sigue frente a la cámara después de «Siguiente»: no es alguien repitiendo la entrada.
  // Si el QR sale de la vista y vuelve a aparecer, entonces sí se lee otra vez (y dirá que ya entró).
  const seen = useRef({ token: '', at: 0 });

  const scan = async (raw: string, again = false) => {
    const token = extractScanToken(raw);
    if (!token) return;
    const still = token === seen.current.token && Date.now() - seen.current.at < 2500;
    seen.current = { token, at: Date.now() };
    if (busy.current || (still && !again)) return;
    busy.current = true;
    setReading(true);
    const show = (r: Result, pattern: number | number[]) => { buzz(pattern); setResult(r); setReading(false); };
    if (isPassPayload(token)) return show({ ok: false, title: 'Es un carné', text: 'Léelo con el lector de siempre.' }, [200, 100, 200]);
    read({ url: `${API_URL}/qrs/scan`, body: { token, event_id: eventId } }, raw);
  };

  /** Quien compró en línea y no encuentra su QR: con la cédula, que igual tiene que mostrar, se lee la misma entrada. */
  const byId = async (dni: string) => {
    busy.current = true;
    setReading(true);
    setAsking(false);
    // Sin repetir solo tras un corte: la cédula no distingue un reintento de una segunda entrada a su nombre.
    read({ url: `${API_URL}/qrs/scan-by-dni`, body: { dni, event_id: eventId }, autoRetryUnsafe: false });
  };

  const read = async (req: { url: string; body: any; autoRetryUnsafe?: boolean }, raw?: string) => {
    const show = (r: Result, pattern: number | number[]) => { buzz(pattern); setResult(r); setReading(false); };
    const r = await postScan({
      ...req, getToken: getAuthToken,
      refreshToken: async () => { const f = await refreshSession(); return f.ok ? f.token : null; },
    });
    if (r.kind === 'ok') {
      const kind = r.data.courtesy_kind;
      return show({ ok: true, name: r.data.attendee_name || 'Asistente', color: kind ? colors.current.courtesy : colors.current.qr, dni: r.data.attendee_dni ?? null, personal: kind === 'PERSONAL' && !!raw }, 120);
    }
    if (r.kind === 'already_used') return show({ ok: false, title: 'Ya entró', text: `Esa entrada se usó${r.usedAt ? ` a las ${clock(r.usedAt)}` : ''}${r.usedBy ? `, la leyó ${r.usedBy}` : ''}. No entra otra vez.` }, [200, 100, 200]);
    if (r.kind === 'wrong_event') return show({ ok: false, title: 'Es de otra fiesta', text: 'Esa entrada no es para hoy.' }, [200, 100, 200]);
    if (r.kind === 'invalid') return show(raw ? { ok: false, title: 'No sirve', text: 'Ese QR no es una entrada pagada. Mándalo a la caja.' } : { ok: false, title: 'No aparece', text: 'No hay entrada con esa cédula. Mira bien el número; si está bien, mándalo a la caja.' }, [200, 100, 200]);
    if (r.kind === 'session_expired') return show({ ok: false, title: 'Se cerró tu sesión', text: 'Vuelve a entrar con tu cuenta.' }, [300, 100, 300]);
    show({ ok: false, title: 'Sin señal', text: raw ? 'No se sabe si quedó leída. Intenta otra vez: si ya estaba, sale bien.' : 'No se sabe si quedó leída. Busca otra vez: si dice que entró hace un momento, es la misma persona.', retry: raw }, [300, 100, 300]);
  };
  const scanRef = useRef(scan);
  scanRef.current = scan;
  const close = () => { setResult(null); busy.current = false; reload(); };

  // Lo verde se quita solo, para tener las dos manos libres con la manilla. Lo rojo, y pedir la cédula, esperan un toque.
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!result?.ok || result.personal) return;
    const id = setTimeout(() => closeRef.current(), 3000);
    return () => clearTimeout(id);
  }, [result]);

  // La cámara se abre una vez y se queda abierta: nada de botones entre persona y persona
  useEffect(() => {
    let cam: any = null;
    let dead = false;
    import('html5-qrcode').then(({ Html5Qrcode }) => {
      if (dead) return;
      cam = new Html5Qrcode('puerta-camara', { verbose: false } as any);
      cam.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 230, height: 230 } }, (t: string) => scanRef.current(t), () => {})
        .then(() => { if (dead) cam.stop().catch(() => {}); })
        .catch(() => setError('La cámara no abrió. Dale permiso en el navegador y recarga.'));
    });
    return () => { dead = true; try { cam?.stop?.().catch(() => {}); } catch { /* no alcanzó a abrir */ } };
  }, []);

  return (
    <div className="flex-1 flex flex-col">
      <OfflineBar show={offline} />
      {d.check.length > 0 && <button type="button" onClick={() => setCounting(true)} className="bg-white text-black font-black text-lg px-4 py-4">{d.check.every((c: any) => c.numbered) ? '¿Qué número de manilla sigue?' : 'Juan pidió contar las manillas'} →</button>}
      <div className="p-4 max-w-md mx-auto w-full flex flex-col gap-4">
        <div className="rounded-3xl overflow-hidden border-2 border-zinc-700 bg-black h-[340px] flex items-center"><div id="puerta-camara" className="w-full" /></div>
        <p className="text-center text-base font-bold text-zinc-300">{reading ? 'Leyendo…' : 'Apunta al QR de la entrada'}</p>
        {error && <p role="alert" className="text-red-300 font-bold">{error}</p>}
        <button type="button" onClick={() => setAsking(true)} className="min-h-[48px] text-lg font-bold text-zinc-300 underline">Sin QR: buscar por cédula</button>
        <Danada eventId={eventId} color={d.qr_color} reload={reload} />
      </div>

      {asking && <Cedula onSearch={byId} onClose={() => setAsking(false)} />}
      {counting && d.check.length > 0 && <Contar eventId={eventId} colors={d.check} onClose={() => { setCounting(false); reload(); }} />}

      {result && (
        <div role="alertdialog" aria-label={result.ok ? 'Pasa' : result.title} className={`fixed inset-0 z-40 flex flex-col items-center justify-center gap-5 p-6 text-center ${result.ok ? 'bg-neon-green text-black' : 'bg-red-600 text-white'}`}>
          {result.ok ? (
            <>
              <p className="text-7xl font-black">Pasa</p>
              <p className="text-2xl font-black break-words max-w-full">{result.name}</p>
              <Manilla color={result.color} big />
              {result.personal && <p className="bg-black text-white text-xl font-black rounded-2xl px-5 py-3">Pide la cédula{result.dni ? `: ${result.dni}` : ''}</p>}
            </>
          ) : (
            <>
              <p className="text-6xl font-black leading-none">{result.title}</p>
              <p className="text-xl font-bold max-w-xs">{result.text}</p>
            </>
          )}
          <div className="w-full max-w-sm mt-4 flex flex-col gap-3">
            {!result.ok && result.retry && <Big tone="white" onClick={() => { const t = result.retry!; setResult(null); busy.current = false; scan(t, true); }}>Intentar otra vez</Big>}
            <Big tone={result.ok ? 'white' : 'dark'} onClick={close}>Siguiente</Big>
          </div>
        </div>
      )}
    </div>
  );
}

function Cedula({ onSearch, onClose }: { onSearch: (dni: string) => void; onClose: () => void }) {
  const [dni, setDni] = useState('');
  return (
    <Sheet title="Número de la cédula" onClose={onClose}>
      <NumberField label="Cópialo de la cédula, no de lo que te digan" value={dni} onChange={setDni} autoFocus max={12} />
      <Big onClick={() => onSearch(dni)} disabled={dni.length < 6}>Buscar</Big>
    </Sheet>
  );
}
