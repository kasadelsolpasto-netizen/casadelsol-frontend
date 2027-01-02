"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/kasa-api';
import { errorText } from '@/components/puerta/comunes';

/** Escoger la fiesta. Primero lo que viene y lo que está pasando. */
export default function PuertaIndex() {
  const [events, setEvents] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    apiFetch<any[]>('/events/admin/all')
      .then((all) => {
        const from = Date.now() - 2 * 86400000;
        setEvents(all.filter((e) => Date.parse(e.date) > from).sort((a, b) => Date.parse(a.date) - Date.parse(b.date)));
      })
      .catch((e) => setError(errorText(e)));
  }, []);
  return (
    <div className="p-5 md:p-10 max-w-2xl mx-auto text-white">
      <h1 className="text-3xl font-black mb-6">Puerta</h1>
      {error && <p className="text-red-300 font-bold">{error}</p>}
      {!events && !error && <p className="text-zinc-300 font-bold">Cargando…</p>}
      {events?.length === 0 && <p className="text-zinc-300 font-bold">No hay fiestas próximas. Crea una en «Gestión Eventos».</p>}
      <ul className="flex flex-col gap-3">
        {events?.map((e) => (
          <li key={e.id}>
            <Link href={`/admin/puerta/${e.id}`} className="block rounded-2xl bg-zinc-900 border border-zinc-700 hover:border-neon-green p-5">
              <span className="block text-xl font-black">{e.title}</span>
              <span className="block text-zinc-300 font-bold mt-1">{new Date(e.date).toLocaleString('es-CO', { timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
