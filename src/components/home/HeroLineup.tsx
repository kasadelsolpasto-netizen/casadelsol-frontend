import Link from 'next/link';
import { ArrowRight, Calendar, MapPin, Tag } from 'lucide-react';
import { Countdown } from './Countdown';
import { TiltFlyer } from './TiltFlyer';

export type LineupItem = {
  id: string;
  href: string;
  src: string | null;
  title: string;
  date: string;
  when: string;
  venue?: string | null;
  price: string;
  stamp: string;
  button: string;
};

/** Primera pantalla con dos o más eventos: todos los afiches a la vista, cada uno con sus datos y su botón. */
export function HeroLineup({ items, liveLabel, emptyLabel }: { items: LineupItem[]; liveLabel: string; emptyLabel: string }) {
  return (
    <ul className="lineup" data-count={Math.min(items.length, 4)}>
      {items.map((e) => (
        <li key={e.id} className="lineup-card flex flex-col">
          <TiltFlyer compact href={e.href} src={e.src} title={e.title} stamp={e.stamp} emptyLabel={emptyLabel} />
          <div className="lineup-info mt-6 flex-1 flex flex-col gap-2 min-w-0">
            <p className="font-mono text-[10px] sm:text-xs text-center text-neon-green">
              <Countdown target={e.date} liveLabel={liveLabel} />
            </p>
            <h2 className="text-[13px] sm:text-base font-bold uppercase tracking-wide text-white leading-tight break-words line-clamp-3">
              <Link href={e.href} className="hover:text-neon-green transition-colors">{e.title}</Link>
            </h2>
            <div className="mt-auto space-y-1.5 text-[11px] sm:text-[13px] text-zinc-300">
              <p className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 shrink-0 text-neon-purple" /><span className="truncate">{e.when}</span></p>
              {e.venue && <p className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 shrink-0 text-neon-purple" /><span className="truncate">{e.venue}</span></p>}
              <p className="flex items-center gap-1.5"><Tag className="w-3.5 h-3.5 shrink-0 text-neon-green" /><span className="font-semibold text-white">{e.price}</span></p>
            </div>
            <Link
              href={e.href}
              aria-label={`${e.button}: ${e.title}`}
              className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-neon-green px-2 py-3 text-[10px] sm:text-[11px] font-black uppercase tracking-[0.08em] sm:tracking-[0.15em] text-black text-center [text-shadow:none] shadow-[0_0_16px_rgba(57,255,20,0.4)] hover:shadow-[0_0_30px_rgba(57,255,20,0.75)] transition-shadow"
            >
              {e.button} <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
