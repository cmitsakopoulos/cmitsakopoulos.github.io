import { useEffect, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';

// The opening reel: search, keep, play, listen, auto-play and the roadmap, on a loop. The phone is drawn in the app's
// own look (dark, the Cyan accent, glass bars) from its screens in Mai-An-Lab/mai_an_flutter: the Search tab with one
// source chip and "In your library" above the results; the Select Quality sheet (downloads/quality_selector.dart);
// Now Playing; the library's activity pill while it is "Analysing library" (ui/activity_pill.dart); the queue sheet's
// List ("Playing Next") and Roadmap ("Queue Roadmap") modes, with the queue reading playing, your picks, auto-play
// (player/ui/queue_sheet.dart, queue_roadmap.dart). Songs are shapes rather than names. Copy comes from
// Mai-An-Lab/docs/site.json (reel); the beats are drawn in that order.
type Beat = { line: string; sub?: string };
type Props = { beats: Beat[]; sources: string[] };

const BEAT = 3600, QUERY = 'late night';
const CYAN = '#64D2FF';
const S = { SEARCH: 0, KEEP: 1, PLAY: 2, LISTEN: 3, AUTO: 4, MAP: 5 };

// Covers drawn as soft fields of colour on a dark base.
const cover = (h: number) => ({
  background: `radial-gradient(circle at 30% 35%, hsl(${h} 70% 55% / .85), transparent 55%),
    radial-gradient(circle at 75% 70%, hsl(${(h + 50) % 360} 70% 50% / .8), transparent 50%),
    linear-gradient(135deg, hsl(${h} 35% 14%), hsl(${(h + 30) % 360} 40% 7%))`,
});
const HUES = [150, 210, 330, 30, 265, 180];
const clamp = (x: number) => Math.max(0, Math.min(1, x));

// The library map: four genre pockets of songs, placed once. The walk stays inside the playing song's pocket.
const POCKETS = [
  { x: 118, y: 92, h: 200, n: 26 }, { x: 46, y: 50, h: 330, n: 16 }, { x: 50, y: 132, h: 30, n: 14 }, { x: 170, y: 36, h: 265, n: 12 },
];
const DOTS = POCKETS.flatMap((p, k) => Array.from({ length: p.n }, (_, i) => {
  const a = i * 2.39996 + k, r = 5 + ((i * 37 + k * 11) % 27);
  return { x: p.x + Math.cos(a) * r * 1.3, y: p.y + Math.sin(a) * r * 0.9, h: p.h };
}));
const WALK = [[100, 96], [118, 80], [136, 95], [152, 81], [166, 102]];

const NOTE = 'M10 2v7.3A2.5 2.5 0 1 1 8.5 7V2z';
const DOWN = 'M8 2.5v8M4.8 7.6 8 10.8l3.2-3.2M3 13.5h10';
const FIND = 'M10.5 10.5 14 14M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0';

const bar = (w: number, c = 'bg-white/25', h = 'h-1.5') => <span class={`block ${h} rounded-full ${c}`} style={{ width: `${w}%` }} />;
const icon = (d: string, cls = 'size-3 text-white/60', fill = false) => (
  <svg viewBox="0 0 16 16" class={`flex-none ${cls}`} fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'}
    stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d={d} /></svg>
);
const levels = (t: number, hs: number[]) => (
  <span class="flex h-3 items-end gap-px">
    {hs.map((h, k) => <span key={k} class="w-0.5 rounded-sm" style={{ height: `${h + Math.round(Math.sin(t * 20 + k) * 1.5)}px`, background: CYAN }} />)}
  </span>
);
const tabs = (on: 'Search' | 'Library') => (
  <div class="absolute inset-x-2.5 bottom-3 flex items-center rounded-full border border-white/15 bg-white/[0.06] p-1 text-center text-[0.62rem] backdrop-blur">
    {(['Search', 'Library'] as const).map((l) => (
      <span key={l} class={`flex-1 rounded-full py-1.5 ${l === on ? 'border font-semibold' : 'border border-transparent text-white/45'}`}
        style={l === on ? { borderColor: `${CYAN}55`, background: `${CYAN}22` } : undefined}>{l}</span>
    ))}
  </div>
);
const sheetHandle = <span class="mx-auto block h-1 w-8 rounded-full bg-white/25" />;

export default function MaiAnReel({ beats }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [beat, setBeat] = useState(beats.length - 1); // static last frame until it runs
  const [t, setT] = useState(1); // 0..1 progress through the current beat
  const [live, setLive] = useState(false);
  const [held, setHeld] = useState(false);
  const stop = useRef(false); // set by a click, before the next frame can move the reel on

  // Runs only while on screen, and never for reduced motion; a click on a line holds that beat.
  useEffect(() => {
    if (!root.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { threshold: 0.4 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!live || held) return;
    stop.current = false;
    let start = performance.now() - t * BEAT, b = beat, raf = 0;
    if (t >= 1) { b = (beat + 1) % beats.length; start = performance.now(); setBeat(b); }
    const tick = (now: number) => {
      if (stop.current) return;
      let p = (now - start) / BEAT;
      if (p >= 1) { b = (b + 1) % beats.length; setBeat(b); start = now; p = 0; }
      setT(p); raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live, held]);

  // ── Search: the query types itself, your own copy shows first, then the source's results ──
  const typed = beat === S.SEARCH ? QUERY.slice(0, Math.round(clamp(t * 2.2) * QUERY.length)) : QUERY;
  const shown = beat === S.SEARCH ? Math.max(0, Math.floor((t - 0.45) * 12)) : 5;
  const search = (
    <div class="px-3.5 pt-7">
      <p class="text-xl font-bold tracking-tight">Search</p>
      <span class="mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.65rem] font-semibold"
        style={{ borderColor: `${CYAN}55`, color: CYAN, background: `${CYAN}14` }}>
        <span class="size-1.5 rounded-full" style={{ background: CYAN }} />Qobuz
        <svg viewBox="0 0 10 10" class="size-2" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m2 4 3 3 3-3" /></svg>
      </span>
      <div class="mt-2.5 flex h-8 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3 text-[0.7rem]">
        {icon(FIND)}{typed}{beat === S.SEARCH && <span class="h-3 w-px animate-pulse" style={{ background: CYAN }} />}
      </div>
      <div class="mt-2 flex rounded-full border border-white/15 p-0.5 text-center text-[0.6rem]">
        <span class="flex-1 rounded-full border border-white/15 bg-white/10 py-1 font-semibold text-[#A9B8FF]">Tracks</span>
        <span class="flex-1 py-1 text-white/55">Albums</span>
        <span class="flex-1 py-1 text-white/55">Artists</span>
      </div>
      <div class={`mt-3 transition-opacity duration-500 ${shown > 0 ? 'opacity-100' : 'opacity-0'}`}>
        <p class="text-[0.55rem] font-semibold text-white/55">In your library</p>
        <div class="mt-1.5 flex items-center gap-2">
          <span class="size-7 flex-none rounded-md" style={cover(HUES[0])} />
          <span class="flex-1 space-y-1">{bar(62, 'bg-white/80')}{bar(38)}</span>
        </div>
      </div>
      <ul class="mt-3 space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <li key={i} class={`flex items-center gap-2.5 transition-all duration-500 ${i + 1 < shown ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
            {icon(NOTE, 'size-3 text-white/60', true)}
            <span class="flex-1 space-y-1">{bar(74 - i * 9, 'bg-white/80')}{bar(52 - i * 4)}</span>
            {icon(DOWN, `size-3.5 ${beat === S.KEEP && i === 0 ? 'text-[#64D2FF]' : 'text-white/60'}`)}
          </li>
        ))}
      </ul>
      {tabs('Search')}
    </div>
  );

  // ── Keep it: Select Quality rises, Hi-Res is picked, the sheet goes and the snack bar confirms ──
  const sheetUp = beat === S.KEEP && t > 0.08 && t < 0.62, pick = beat === S.KEEP && t > 0.36, snack = beat === S.KEEP && t > 0.66;
  const TIERS: [string, string, string, boolean][] = [
    ['High', 'MP3 / AAC 320kbps', NOTE, true],
    ['CD Quality', '16-bit FLAC', 'M8 14.5a6.5 6.5 0 1 1 0-13 6.5 6.5 0 0 1 0 13zM8 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z', false],
    ['Hi-Res', '24-bit FLAC', 'M2 3.5h12v9H2zM4.5 6v4M4.5 8h2.5M7 6v4M10 6v4h1.2a1.8 1.8 0 0 0 0-4z', false],
  ];
  const keep = (
    <>
      <div class={`absolute inset-0 bg-black transition-opacity duration-500 ${sheetUp ? 'opacity-50' : 'opacity-0'}`} />
      <div class={`absolute inset-x-1.5 bottom-1.5 rounded-[1.4rem] border border-white/12 bg-[#15181c]/95 px-3 pb-4 pt-2 backdrop-blur transition-transform duration-500 ${sheetUp ? 'translate-y-0' : 'translate-y-[110%]'}`}>
        {sheetHandle}
        <p class="mt-2.5 text-[0.8rem] font-bold">Select Quality</p>
        <ul class="mt-2 space-y-1">
          {TIERS.map(([title, sub, d, fill], i) => (
            <li key={title} class="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors duration-300"
              style={pick && i === 2 ? { background: `${CYAN}22` } : undefined}>
              {icon(d, 'size-4 text-white/80', fill)}
              <span class="flex-1 leading-tight">
                <span class="block text-[0.68rem] font-semibold">{title}</span>
                <span class="block text-[0.55rem] text-white/55">{sub}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div class={`absolute inset-x-2.5 bottom-16 flex items-center gap-2 rounded-xl border border-white/10 bg-[#24282e] px-2.5 py-2 text-[0.55rem] transition-all duration-500 ${snack ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}>
        {icon(DOWN, 'size-3 text-[#64D2FF]')}
        <span>Added “Late Night” to downloads (HIRES).</span>
      </div>
    </>
  );

  // ── It listens: the library, with the analysis running in the activity pill ──
  const done = Math.round(1280 * (0.3 + clamp(t) * 0.12));
  const FORMATS = ['FLAC', 'FLAC', 'MP3', 'FLAC', 'M4A', 'FLAC', 'WAV', 'FLAC'];
  const listen = (
    <div class="px-3.5 pt-7">
      <p class="flex items-baseline gap-1.5"><span class="text-xl font-bold tracking-tight">Library</span><span class="text-[0.55rem] text-white/50">1,280 tracks</span></p>
      <div class="mt-2 flex h-7 items-center gap-2 rounded-full border border-white/15 px-3 text-[0.6rem] text-white/45">
        {icon(FIND)}Search artists, albums, tracks…
      </div>
      <ul class="mt-3 space-y-2.5">
        {FORMATS.map((f, i) => (
          <li key={i} class="flex items-center gap-2">
            <span class={`w-8 flex-none rounded border py-px text-center text-[0.42rem] font-semibold ${f === 'MP3' || f === 'M4A' ? 'border-emerald-300/40 text-emerald-300' : 'border-sky-300/40 text-sky-300'}`}>{f}</span>
            <span class="flex-1 space-y-1">{bar(70 - ((i * 13) % 30), 'bg-white/80')}{bar(40 + ((i * 7) % 20))}</span>
          </li>
        ))}
      </ul>
      <div class="absolute inset-x-2.5 bottom-[3.4rem] overflow-hidden rounded-2xl border border-white/12 bg-[#15181c]/90 backdrop-blur">
        <div class="flex items-center gap-2 px-2.5 py-2">
          <span class="grid size-6 flex-none place-items-center rounded-md" style={{ background: `${CYAN}22` }}>{levels(t, [4, 8, 6])}</span>
          <span class="flex-1 leading-tight">
            <span class="block text-[0.62rem] font-semibold">Analysing library</span>
            <span class="block text-[0.5rem] tabular-nums text-white/50">{done.toLocaleString('en-GB')} / 1,280 tracks</span>
          </span>
          <span class="text-[0.55rem] font-semibold tabular-nums" style={{ color: CYAN }}>{Math.round((done / 1280) * 100)}%</span>
        </div>
        <span class="block h-0.5" style={{ width: `${(done / 1280) * 100}%`, background: CYAN }} />
      </div>
      {tabs('Library')}
    </div>
  );

  // ── Play it: Now Playing; the queue sheet rises over it for the last two beats ──
  const auto = beat >= S.AUTO;
  const prog = beat === S.PLAY ? 0.04 + t * 0.3 : beat === S.AUTO ? 0.98 : 0.06 + t * 0.05;
  const nowPlaying = (
    <div class="absolute inset-0 px-4 pt-7" style={{ background: `linear-gradient(180deg, hsl(${HUES[1]} 45% 13%), #050608 75%)` }}>
      <div class="flex items-center justify-between">
        {icon('m3 6 5 5 5-5', 'size-3.5 text-white/60')}
        <span class="flex items-center gap-1 rounded-full border px-2.5 py-1 text-[0.6rem] font-semibold" style={{ borderColor: `${CYAN}44`, background: `${CYAN}14` }}>
          <svg viewBox="0 0 16 16" class="size-2.5" fill="none" stroke={CYAN} stroke-width="1.8"><path d="M2 4h9M2 8h9M2 12h6" /></svg>Queue
        </span>
      </div>
      <div class="mx-auto mt-6 size-44 rounded-xl shadow-lg" style={cover(HUES[1])} />
      <p class="mt-4 text-center text-[0.55rem] font-semibold tracking-wider" style={{ color: CYAN }}>NOW PLAYING</p>
      <div class="mx-auto mt-1.5 w-32 space-y-1.5">{bar(100, 'bg-white/90', 'h-2')}<span class="mx-auto block w-3/4">{bar(100)}</span></div>
      <div class="relative mt-4 h-1 rounded-full bg-white/15">
        <span class="absolute inset-y-0 left-0 rounded-full bg-white/60" style={{ width: `${prog * 100}%` }} />
        <span class="absolute -top-1 size-3 -translate-x-1/2 rounded-full bg-white" style={{ left: `${prog * 100}%` }} />
      </div>
      <p class="mt-4 text-[0.45rem] font-semibold tracking-wider text-white/50">{auto ? 'AUTO-PLAY' : 'IN ORDER'}</p>
      <div class="mt-1 flex w-20 items-center justify-around rounded-full bg-white/10 py-1.5">
        {icon('M2 4h3l6 8h3M2 12h3l6-8h3', 'size-3 text-white/50')}
        <span class={auto ? 'text-[#64D2FF]' : 'text-white/50'}>
          {icon('M7 1l1.3 3.7L12 6 8.3 7.3 7 11 5.7 7.3 2 6l3.7-1.3zM12.5 9l.6 1.9 1.9.6-1.9.6-.6 1.9-.6-1.9-1.9-.6 1.9-.6z', 'size-3', true)}
        </span>
      </div>
      <div class="mt-4 flex items-center justify-center gap-7">
        {icon('M12 3v10L5 8zM3 3h1.6v10H3z', 'size-4 text-white', true)}
        <span class="grid size-12 place-items-center rounded-full bg-white/20">{icon('M4 3h3v10H4zM9 3h3v10H9z', 'size-4 text-white', true)}</span>
        {icon('M4 3v10l7-5zM11.4 3H13v10h-1.6z', 'size-4 text-white', true)}
      </div>
    </div>
  );

  // ── The queue sheet: List (playing, your picks, then auto-play), then Roadmap ──
  const map = beat === S.MAP;
  const next = beat === S.AUTO ? Math.max(0, Math.min(4, Math.floor((t - 0.25) * 7))) : 4;
  const walk = map ? clamp((t - 0.15) / 0.6) : 0;
  const row = (h: number, w: number) => (
    <div class="flex items-center gap-2 px-1.5">
      <span class="size-6 flex-none rounded" style={cover(h)} />
      <span class="flex-1 space-y-1">{bar(w, 'bg-white/80')}{bar(w - 26)}</span>
    </div>
  );
  const queueSheet = (
    <div class={`absolute inset-x-0 bottom-0 h-[78%] rounded-t-[1.5rem] border-t border-white/12 bg-[#101316]/95 px-3 pb-4 pt-2 backdrop-blur transition-transform duration-700 ${auto ? 'translate-y-0' : 'translate-y-full'}`}>
      {sheetHandle}
      <p class="mt-2 text-[0.8rem] font-bold">{map ? 'Queue Roadmap' : 'Playing Next'}</p>
      <p class="text-[0.5rem] text-white/45">5 tracks remaining</p>
      <div class="mt-2 flex rounded-full border border-white/15 p-0.5 text-center text-[0.55rem]">
        {['List', 'Roadmap'].map((l, i) => {
          const on = (i === 1) === map;
          return <span key={l} class={`flex-1 rounded-full py-1 ${on ? 'font-semibold' : 'text-white/50'}`} style={on ? { background: `${CYAN}22`, color: CYAN } : undefined}>{l}</span>;
        })}
      </div>
      {!map ? (
        <div class="mt-3 space-y-2">
          <div class="flex items-center gap-2 rounded-lg bg-white/10 p-1.5">
            <span class="size-6 flex-none rounded" style={cover(HUES[1])} />
            <span class="flex-1 space-y-1">{bar(70, 'bg-white/90')}{bar(40)}</span>
            {levels(t, [3, 7, 5, 9])}
          </div>
          {row(HUES[3], 60)}
          <p class="flex items-center gap-1 px-1.5 pt-1 text-[0.5rem]">
            <span class="font-bold" style={{ color: CYAN }}>∞ AUTO-PLAY</span>
            <span class="text-white/45">{next > 0 ? 'from this song' : 'finding similar songs…'}</span>
          </p>
          {[200, 215, 190, 205].map((h, i) => (
            <div key={i} class={`transition-all duration-500 ${i < next ? 'translate-x-0 opacity-100' : 'translate-x-4 opacity-0'}`}>{row(h, 64 - i * 6)}</div>
          ))}
        </div>
      ) : (
        <svg viewBox="0 0 200 170" class="mt-2 w-full">
          {POCKETS.map((p, k) => <circle key={k} cx={p.x} cy={p.y} r={k ? 30 : 44} fill={`hsl(${p.h} 70% 55% / .08)`} />)}
          {DOTS.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r="1.6" fill={`hsl(${d.h} 70% 62% / .55)`} />)}
          <polyline points={WALK.map((p) => p.join(',')).join(' ')} fill="none" stroke={CYAN} stroke-width="1.4"
            stroke-linecap="round" stroke-linejoin="round" pathLength={1} stroke-dasharray="1" stroke-dashoffset={1 - walk} />
          <circle cx={WALK[0][0]} cy={WALK[0][1]} r={6 + Math.sin(t * 9) * 1.2} fill="none" stroke={CYAN} stroke-opacity=".5" />
          <circle cx={WALK[0][0]} cy={WALK[0][1]} r="3.6" fill={CYAN} />
          {WALK.slice(1).map(([x, y], i) => (
            <g key={i} opacity={walk >= (i + 1) / 4 - 0.02 ? 1 : 0} style={{ transition: 'opacity .3s' }}>
              <circle cx={x} cy={y} r="5" fill="#101316" stroke={CYAN} stroke-width="1" />
              <text x={x} y={y + 2.2} text-anchor="middle" font-size="6" font-weight="700" fill="#fff">{i + 1}</text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );

  // Search and Keep share one screen, as do the three Now Playing beats, so only real screen changes fade.
  const screen = beat <= S.KEEP ? 'search' : beat === S.LISTEN ? 'library' : 'np';
  const scenes: Record<string, JSX.Element> = {
    search: <>{search}{keep}</>,
    library: listen,
    np: <>{nowPlaying}{queueSheet}</>,
  };

  return (
    <div ref={root} class="card tile grid items-center gap-10 overflow-hidden p-6 md:grid-cols-[1fr_auto] md:p-12">
      <div>
        <p class="mb-6 flex flex-wrap items-center gap-3">
          <span class="demo-tag">Illustration</span>
          {held && <button type="button" class="pill cursor-pointer" onClick={() => setHeld(false)}>Play again</button>}
        </p>
        <ol class="space-y-3">
          {beats.map((b, i) => (
            <li key={i}>
              <button type="button" class="group block text-left" aria-current={i === beat}
                onClick={() => { stop.current = true; setBeat(i); setT(0.999); setHeld(true); }}>
                <span class={`block font-serif text-3xl tracking-tight transition-colors duration-500 md:text-4xl ${i === beat ? 'text-ink' : 'text-ink-3/50 group-hover:text-ink-3'}`}>{b.line}</span>
                {b.sub && (
                  <span class={`block max-w-md overflow-hidden text-sm text-ink-2 transition-all duration-500 md:text-base ${i === beat ? 'mt-1 max-h-24 opacity-100' : 'max-h-0 opacity-0'}`}>{b.sub}</span>
                )}
              </button>
            </li>
          ))}
        </ol>
      </div>

      {/* the phone */}
      <div class="mx-auto w-[16rem] rounded-[2.2rem] border-[1.5px] border-ink bg-ink p-2 shadow-sm" aria-hidden="true">
        <div class="relative h-[30rem] overflow-hidden rounded-[1.7rem] bg-black text-white">
          <div class="absolute left-1/2 top-2 z-20 h-1.5 w-14 -translate-x-1/2 rounded-full bg-white/30" />
          <div key={screen} class="fade-in absolute inset-0">{scenes[screen]}</div>
        </div>
      </div>
    </div>
  );
}
