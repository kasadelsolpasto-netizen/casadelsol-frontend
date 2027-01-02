"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { WifiOff } from 'lucide-react';
import { ApiError, apiFetch } from '@/lib/kasa-api';
import { inkOn, parseMoney, swatch } from '@/lib/puerta';

/** Como apiFetch, pero no espera para siempre: en la puerta, doce segundos sin respuesta ya es «sin internet». */
export async function doorFetch<T = any>(path: string, body?: unknown, method?: string): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12000);
  try {
    return await apiFetch<T>(path, { method: method ?? (body !== undefined ? 'POST' : 'GET'), body, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

/** true si el servidor sí contestó y dijo que no; false si fue la red (o el servidor caído). */
export const isRefusal = (e: unknown): e is ApiError => e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 429;
export const errorText = (e: unknown) => (e instanceof ApiError ? e.message : 'Sin conexión. Intenta otra vez.');

/** Pregunta cada `ms`. Si la red falla conserva lo último que vio y lo dice. */
export function usePoll<T>(path: string | null, ms: number) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [lastOk, setLastOk] = useState(0);
  const busy = useRef(false);
  const load = useCallback(async () => {
    if (!path || busy.current) return;
    busy.current = true;
    try {
      setData(await doorFetch<T>(path));
      setError(null);
      setLastOk(Date.now());
    } catch (e) {
      setError(e);
    } finally {
      busy.current = false;
    }
  }, [path]);
  useEffect(() => {
    load();
    const id = setInterval(load, ms);
    const wake = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('online', wake);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', wake); window.removeEventListener('online', wake); };
  }, [load, ms]);
  return { data, error, offline: !!error && !isRefusal(error), lastOk, reload: load };
}

/** Que el celular no apague la pantalla en plena fila. */
export function useWakeLock() {
  useEffect(() => {
    let lock: any = null;
    const ask = async () => { try { lock = await (navigator as any).wakeLock?.request('screen'); } catch { /* no disponible */ } };
    ask();
    const again = () => { if (document.visibilityState === 'visible') ask(); };
    document.addEventListener('visibilitychange', again);
    return () => { document.removeEventListener('visibilitychange', again); try { lock?.release?.(); } catch { /* ya suelto */ } };
  }, []);
}

export const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* sin vibración */ } };

export function OfflineBar({ show, queued = 0 }: { show: boolean; queued?: number }) {
  if (!show && !queued) return null;
  return (
    <div role="status" className="bg-amber-400 text-black text-sm font-bold px-4 py-2 flex items-center justify-center gap-2">
      <WifiOff className="w-4 h-4 shrink-0" />
      {queued ? `${queued} ${queued === 1 ? 'cobro guardado' : 'cobros guardados'} en este celular. Se ${queued === 1 ? 'envía solo' : 'envían solos'}.` : 'Sin internet'}
    </div>
  );
}

/** La manilla pintada de su color, con el nombre escrito: no depende de distinguir colores con poca luz. */
export function Manilla({ color, big = false, children }: { color: string; big?: boolean; children?: ReactNode }) {
  return (
    <span
      style={{ background: swatch(color), color: inkOn(color) }}
      className={`inline-flex items-center justify-center gap-2 font-black uppercase rounded-full ${big ? 'px-8 py-4 text-3xl border-[6px] border-black outline outline-4 outline-white' : 'px-3 py-1 text-sm'}`}
    >
      {children ?? color}
    </span>
  );
}

export function Big({ onClick, disabled, tone = 'green', children, className = '' }: { onClick: () => void; disabled?: boolean; tone?: 'green' | 'white' | 'dark' | 'red'; children: ReactNode; className?: string }) {
  const c = { green: 'bg-neon-green text-black', white: 'bg-white text-black', dark: 'bg-zinc-800 text-white', red: 'bg-red-600 text-white' }[tone];
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`w-full min-h-[64px] rounded-2xl px-4 py-4 text-xl font-black active:scale-[0.98] transition-transform disabled:opacity-40 ${c} ${className}`}>
      {children}
    </button>
  );
}

/** Hoja que tapa la pantalla: una sola pregunta a la vez. */
export function Sheet({ title, children, onClose }: { title: string; children: ReactNode; onClose?: () => void }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-40 bg-[#050505] overflow-y-auto">
      <div className="max-w-md mx-auto p-5 flex flex-col gap-5 min-h-full">
        {onClose && <button type="button" onClick={onClose} className="self-start min-h-[44px] pr-4 text-zinc-300 font-bold">← Volver</button>}
        <h2 className="text-3xl font-black leading-tight text-white">{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function NumberField({ label, value, onChange, money = false, hint, autoFocus, max = 9 }: { label: string; value: string; onChange: (v: string) => void; money?: boolean; hint?: string; autoFocus?: boolean; max?: number }) {
  const n = money ? parseMoney(value) : null;
  return (
    <label className="block">
      <span className="block text-base font-bold text-zinc-300 mb-2">{label}</span>
      <input
        inputMode="numeric"
        autoComplete="off"
        autoFocus={autoFocus}
        value={money && n !== null ? n.toLocaleString('es-CO').replace(/,/g, '.') : value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, '').slice(0, max))}
        className="w-full bg-black border-2 border-zinc-700 focus:border-neon-green rounded-2xl px-4 py-4 text-3xl font-black text-white outline-none tabular-nums"
      />
      {hint && <span className="block text-sm text-zinc-400 mt-2">{hint}</span>}
    </label>
  );
}

export const Note = ({ children }: { children: ReactNode }) => <p role="alert" className="rounded-xl bg-red-600/20 border border-red-500/50 text-red-200 font-bold p-4">{children}</p>;
