import { htmlToText } from '@/lib/sanitize-html';
import Link from 'next/link';
import { JetBrains_Mono } from 'next/font/google';
export const dynamic = 'force-dynamic';
import { ArrowRight, Calendar, MapPin, Tag } from 'lucide-react';
import { WhatsAppButton } from '@/components/WhatsAppButton';
import { RaveScene } from '@/components/home/RaveScene';
import { SoundDeck } from '@/components/home/SoundDeck';
import { TiltFlyer } from '@/components/home/TiltFlyer';
import { TiltCard } from '@/components/home/TiltCard';
import { Countdown } from '@/components/home/Countdown';
import { HeroLineup } from '@/components/home/HeroLineup';
import { resolveHomeTexts } from '@/lib/home-texts';
import { flyerSrc } from '@/lib/flyers';
import { pickHeroEvents } from '@/lib/hero-events';
import { withOwnImages } from '@/lib/post-images';
import { singlesFirst } from '@/lib/ticket-pack';

const tekno = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-tekno' });

const API = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3001';
const TZ = 'America/Bogota';

const TYPE_META: Record<string, { label: string; tag: string }> = {
  ANNOUNCEMENT: { label: 'Anuncio', tag: 'bg-red-900/30 text-red-400 border-red-900/40' },
  POST:         { label: 'Post',    tag: 'bg-purple-900/20 text-purple-400 border-purple-900/40' },
  FORUM:        { label: 'Foro',    tag: 'bg-blue-900/20 text-blue-400 border-blue-900/40' },
  SETLIST:      { label: 'Setlist', tag: 'bg-green-900/20 text-green-400 border-green-900/40' },
};

const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-CO', { timeZone: TZ, ...opts }).format(new Date(iso));
const shortDate = (iso: string) =>
  `${fmt(iso, { day: '2-digit' })}.${fmt(iso, { month: '2-digit' })}.${fmt(iso, { year: '2-digit' })}`;
const cop = (n: number) =>
  Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n);

function ticketInfo(event: any) {
  const now = new Date();
  const all = event.ticket_types || [];
  const active = all.filter((t: any) => {
    if (t.available <= 0) return false;
    if (t.sale_start && new Date(t.sale_start) > now) return false;
    if (t.sale_end && new Date(t.sale_end) < now) return false;
    return true;
  });
  const pool = singlesFirst<any>(active.length > 0 ? active : all);
  const minPrice = pool.length > 0 ? Math.min(...pool.map((t: any) => t.price)) : 0;
  const soldOut = all.length > 0 && all.every((t: any) => t.available <= 0);
  return { minPrice, onSale: active.length > 0, soldOut };
}

export default async function Home() {
  let events: any[] = [];
  let posts: any[] = [];
  let brandConfig: any = {};

  try {
    const [eventsRes, postsRes, brandRes] = await Promise.all([
      fetch(`${API}/events`, { cache: 'no-store' }),
      fetch(`${API}/posts?limit=4&skip=0`, { cache: 'no-store' }),
      fetch(`${API}/settings/brand`, { cache: 'no-store' }),
    ]);
    if (eventsRes.ok) events = await eventsRes.json();
    if (postsRes.ok) { const d = await postsRes.json(); posts = d.posts || []; }
    if (brandRes.ok) brandConfig = await brandRes.json();
  } catch (error) {
    console.error('Error fetching home data:', error);
  }

  const heroEvents = pickHeroEvents(events);
  const anyOnSale = heroEvents.some((e) => ticketInfo(e).onSale);
  // Con un solo evento, la portada lo destaca en grande; con varios, salen todos en la primera pantalla.
  const isLineup = heroEvents.length > 1;
  const featured = isLineup ? null : heroEvents[0];
  const featuredInfo = featured ? ticketInfo(featured) : null;
  const href = (e: any) => `/events/${e.seo_slug || e.id}`;
  const T = resolveHomeTexts(brandConfig.homeTexts);
  const when = (iso: string) =>
    `${fmt(iso, { weekday: 'short', day: 'numeric', month: 'short' })} · ${fmt(iso, { hour: '2-digit', minute: '2-digit', hour12: false })}`;
  const priceLabel = (info: ReturnType<typeof ticketInfo>) => (info.soldOut ? T.soldOutLabel : `${T.priceFrom} ${cop(info.minPrice)}`);

  const defaultDesc = 'Navega por la cartelera de música electrónica oficial. Asegura tu entrada y vive la rave antes del Sold Out.';

  return (
    <div className={`${tekno.variable} rave-home relative min-h-screen`}>
      <RaveScene />

      {/* ── HERO 3D ─────────────────────────────────────────── */}
      <section className={`relative isolate max-w-7xl mx-auto px-4 sm:px-6 pb-16 grid gap-12 items-center lg:min-h-[calc(100dvh-8rem)] ${isLineup ? 'pt-8 lg:gap-12' : 'pt-8 sm:pt-12 lg:gap-16'} ${heroEvents.length > 3 ? '' : 'lg:grid-cols-[minmax(0,1fr)_auto]'}`}>
        <div className="hero-scrim" aria-hidden="true" />
        <div className={`flex flex-col gap-7 min-w-0 order-2 ${heroEvents.length > 3 ? '' : 'lg:order-1'}`}>
          <div className="flex flex-wrap gap-2 font-mono text-[10px] sm:text-xs uppercase tracking-[0.2em]">
            <span className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-black/60 backdrop-blur px-3 py-1.5 text-zinc-300">
              <span className={`w-1.5 h-1.5 rounded-full ${anyOnSale ? 'bg-[#ff2a2a] shadow-[0_0_6px_#ff2a2a] animate-pulse' : 'bg-zinc-500'}`} />
              {anyOnSale ? T.badgeOnSale : T.badgeIdle}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-black/60 backdrop-blur px-3 py-1.5 text-zinc-400">
              {T.badgeTag}
            </span>
          </div>

          <div className="title-stage">
            <p className="font-mono text-[10px] sm:text-xs uppercase tracking-[0.4em] text-neon-purple mb-3">{T.heroEyebrow}</p>
            <h1 className={`title-3d text-[15vw] sm:text-7xl ${isLineup ? 'xl:text-8xl' : 'xl:text-[7.5rem]'} font-black uppercase leading-[0.85] tracking-tight text-white`}>
              {T.heroLine1}<br />{T.heroLine2} <span className="text-neon-green">{T.heroAccent}</span>
            </h1>
          </div>

          <p className="text-base sm:text-lg text-zinc-400 max-w-xl text-balance whitespace-pre-line">
            {brandConfig.homeDescription || defaultDesc}
          </p>

          <SoundDeck variant="hero" texts={T} />

          {featured && featuredInfo && (
            <div className="glass-panel rounded-2xl overflow-hidden max-w-2xl">
              <div className="flex items-center justify-between gap-3 px-5 py-2.5 border-b border-white/5 font-mono text-[10px] sm:text-xs uppercase tracking-[0.25em] text-zinc-500">
                <span className="text-neon-purple">{T.nextLabel}</span>
                <span className="text-neon-green"><Countdown target={featured.date} liveLabel={T.dockPlaying} /></span>
              </div>
              <div className="p-5 flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="flex-1 min-w-0">
                  <h2 className="text-xl sm:text-2xl font-bold uppercase tracking-wider text-white leading-tight break-words">{featured.title}</h2>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-zinc-400">
                    <span className="inline-flex items-center gap-2"><Calendar className="w-4 h-4 text-neon-purple" />{when(featured.date)}</span>
                    {featured.venue && <span className="inline-flex items-center gap-2 min-w-0"><MapPin className="w-4 h-4 text-neon-purple shrink-0" /><span className="truncate">{featured.venue}</span></span>}
                    <span className="inline-flex items-center gap-2"><Tag className="w-4 h-4 text-neon-green" /><span className="font-semibold text-zinc-200">{priceLabel(featuredInfo)}</span></span>
                  </div>
                </div>
                <Link
                  href={href(featured)}
                  className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-neon-green px-6 py-3.5 text-[11px] font-black uppercase tracking-[0.2em] text-black shadow-[0_0_20px_rgba(57,255,20,0.45)] hover:shadow-[0_0_35px_rgba(57,255,20,0.8)] hover:scale-[1.03] transition-all"
                >
                  {featuredInfo.soldOut ? T.soldOutButton : T.buyButton} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          )}

          {heroEvents.length === 0 && (
            <p className="glass-panel rounded-2xl p-5 max-w-2xl font-mono text-xs uppercase tracking-[0.25em] text-zinc-400">{T.listEmpty}</p>
          )}
        </div>

        <div className={`order-1 flex justify-center min-w-0 ${heroEvents.length > 3 ? '' : 'lg:order-2'}`}>
          {isLineup ? (
            <HeroLineup
              liveLabel={T.dockPlaying}
              emptyLabel={T.flyerEmpty}
              items={heroEvents.map((e) => {
                const info = ticketInfo(e);
                return {
                  id: e.id,
                  href: href(e),
                  src: flyerSrc(e.flyer_url),
                  title: e.title,
                  date: e.date,
                  when: when(e.date),
                  venue: e.venue,
                  price: priceLabel(info),
                  stamp: shortDate(e.date),
                  button: info.soldOut ? T.soldOutButton : T.buyButton,
                };
              })}
            />
          ) : featured ? (
            <TiltFlyer href={href(featured)} src={flyerSrc(featured.flyer_url)} title={featured.title} stamp={`${T.flyerStamp} · ${shortDate(featured.date)}`} emptyLabel={T.flyerEmpty} />
          ) : (
            <TiltFlyer href="/events" src={null} title="eventos" stamp={T.badgeIdle} emptyLabel={T.flyerEmpty} />
          )}
        </div>
      </section>

      {/* ── FEED ── */}
      {posts.length > 0 && (
        <section className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 border-t border-zinc-900">
          <div className="flex items-end justify-between mb-10 gap-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-neon-purple mb-2">{T.feedEyebrow}</p>
              <h2 className="text-3xl md:text-4xl font-black uppercase tracking-widest text-white">
                {T.feedTitle} <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-purple to-neon-green">{T.feedAccent}</span>
              </h2>
            </div>
            <Link href="/posts" className="shrink-0 text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:text-neon-purple transition-colors items-center gap-1 hidden sm:flex">
              {T.feedSeeAll} <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 [perspective:1000px]">
            {posts.map((post: any) => {
              const meta = TYPE_META[post.type] || TYPE_META.POST;
              const isPinned = post.is_pinned;
              return (
                <TiltCard
                  key={post.id}
                  href={`/posts/${post.seo_slug || post.id}`}
                  max={6}
                  className={`group flex gap-4 p-5 rounded-2xl border backdrop-blur hover:border-zinc-700 ${isPinned ? 'bg-neon-purple/5 border-neon-purple/30' : 'bg-zinc-950/80 border-zinc-900'}`}
                >
                  {post.cover_url ? (
                    <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={withOwnImages(post.cover_url)} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    </div>
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0 text-2xl">
                      {post.type === 'ANNOUNCEMENT' ? '📢' : post.type === 'SETLIST' ? '🎵' : post.type === 'FORUM' ? '💬' : '📝'}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded border ${meta.tag}`}>{meta.label}</span>
                      {isPinned && <span className="text-[8px] text-neon-green">📌</span>}
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-wider text-white line-clamp-2 group-hover:text-neon-purple transition-colors">{post.title}</h3>
                    <p className="text-zinc-500 text-[11px] mt-1 line-clamp-1">{htmlToText(post.content, 160)}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-zinc-700 group-hover:text-neon-purple group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                </TiltCard>
              );
            })}
          </div>

          <div className="mt-8 flex justify-center">
            <Link href="/posts"
              className="group relative overflow-hidden flex items-center gap-3 px-10 py-4 rounded-2xl border border-zinc-800 bg-zinc-950/80 backdrop-blur hover:border-neon-purple/50 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-r from-neon-purple/0 via-neon-purple/5 to-neon-green/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
              <span className="relative text-[11px] font-black uppercase tracking-[0.2em] text-zinc-400 group-hover:text-white transition-colors">
                {T.feedMore}
              </span>
              <ArrowRight className="relative w-4 h-4 text-zinc-600 group-hover:text-neon-purple group-hover:translate-x-1 transition-all" />
            </Link>
          </div>
        </section>
      )}

      <footer className="relative pb-28 text-center font-mono text-[10px] uppercase tracking-[0.35em] text-zinc-600">
        {T.footer}
      </footer>

      <SoundDeck variant="dock" texts={T} />
      <WhatsAppButton className="bottom-6 right-4 md:right-6" />
    </div>
  );
}
