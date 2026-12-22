import { useEffect, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { ACCENT, GLYPH, NOTE, ON_ACCENT, PATHS, badge, bar, clamp, cover, icon, levels, sheetHandle, tabs } from './maiAnKit';

// The reel: what using the phone app looks like, beat by beat, on a loop. The phone is drawn in the app's own look
// (dark, the yellow accent, format badges, glass bars) from its screens in Mai-An-Lab/mai_an_flutter: Search with the Soulseek chip
// inside the bar and "In your library" first; the Select Quality sheet; the Library's "Analysing library" pill; Now Playing with the
// queue sheet's List and Roadmap; the Hub tab's Network card and "Playing now"; the Party page. Songs are shapes,
// not names. The copy is the site's own (it is tied to these drawings); facts are checked against the app.
type Beat = { id: string; line: string; sub: string; ms: number };
const BEATS: Beat[] = [
  { id: 'search', ms: 3600, line: 'Search', sub: 'Your library and Soulseek in one search. Songs you already own come first; each result shows its format and whether the sharer has a free slot.' },
  { id: 'keep', ms: 3600, line: 'Download', sub: 'Choose the quality for each download. It arrives tagged, with artwork, and joins the library on every device.' },
  { id: 'listen', ms: 3600, line: 'Analyse', sub: 'The phone measures tempo, key and timbre for every song and maps the library by how it sounds.' },
  { id: 'auto', ms: 6400, line: 'Auto-play', sub: 'Start from any song and auto-play continues within its genre. Your own picks stay first, and the Roadmap shows the path ahead.' },
  { id: 'devices', ms: 5400, line: 'Devices', sub: 'A song that isn’t on the phone streams from a computer that has it, over Wi-Fi or across the internet, and the link moves as the network does.' },
  { id: 'friends', ms: 5000, line: 'Friends', sub: 'See what friends are playing and listen along, each on your own copy. Send them songs and playlists.' },
  { id: 'party', ms: 5000, line: 'Party', sub: 'Guests on the same Wi-Fi open a link, add songs to the queue and vote to skip.' },
];

const QUERY = 'late night';
const S = { SEARCH: 0, KEEP: 1, LISTEN: 2, AUTO: 3, DEVICES: 4, FRIENDS: 5, PARTY: 6 };

const HUES = [150, 210, 330, 30, 265, 180];

const SLSK = '#9DDABB'; // the app's Soulseek source colour
// Soulseek's track rows: the file's format and whether the person sharing it has a free slot.
const FOUND: [string, boolean][] = [['FLAC', true], ['FLAC', true], ['MP3', false], ['FLAC', true]];

// The mini player that rests above the dock, its progress a hairline along the top edge.
const mini = (hue: number, at: number) => (
  <div class="absolute inset-x-2.5 bottom-[3.1rem] overflow-hidden rounded-[1.1rem] border border-white/10 bg-[#1c1c1e]/95 backdrop-blur">
    <span class="absolute inset-x-3 top-0 h-px bg-white/10"><span class="block h-full" style={{ width: `${at * 100}%`, background: `hsl(${hue} 80% 70%)` }} /></span>
    <div class="flex items-center gap-2 p-1.5">
      <span class="size-8 flex-none rounded-lg" style={cover(hue)} />
      <span class="min-w-0 flex-1 space-y-1">{bar(64, 'bg-white/80')}{bar(40)}</span>
      {icon(GLYPH.prev, 'size-3 text-white/80', true)}
      <span class="flex" style={{ color: `hsl(${hue} 80% 76%)` }}>{icon(GLYPH.pause, 'size-4', true)}</span>
      {icon(GLYPH.next, 'size-3 text-white/80', true)}
    </div>
  </div>
);

// The library map: four genre pockets of songs, placed once. The walk stays inside the playing song's pocket.
const POCKETS = [
  { x: 118, y: 92, h: 200, n: 26 }, { x: 46, y: 50, h: 330, n: 16 }, { x: 50, y: 132, h: 30, n: 14 }, { x: 170, y: 36, h: 265, n: 12 },
];
const DOTS = POCKETS.flatMap((p, k) => Array.from({ length: p.n }, (_, i) => {
  const a = i * 2.39996 + k, r = 5 + ((i * 37 + k * 11) % 27);
  return { x: p.x + Math.cos(a) * r * 1.3, y: p.y + Math.sin(a) * r * 0.9, h: p.h };
}));
const WALK = [[100, 96], [118, 80], [136, 95], [152, 81], [166, 102]];

const DOWN = 'M8 2.5v8M4.8 7.6 8 10.8l3.2-3.2M3 13.5h10';
const GET = 'M8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM8 4.8v6M5.6 8.6 8 11l2.4-2.4'; // a row's download button
const FIND = 'M10.5 10.5 14 14M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0';


export default function MaiAnReel() {
  const beats = BEATS;
  const root = useRef<HTMLDivElement>(null);
  const [beat, setBeat] = useState(0); // a still of the first beat until it runs
  const [t, setT] = useState(0.999); // 0..1 progress through the current beat
  const [live, setLive] = useState(false);
  const [held, setHeld] = useState(false);
  const stop = useRef(false); // set by a click, before the next frame can move the reel on
  const fresh = useRef(true); // the first run starts from the top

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
    let b = beat, start = performance.now() - t * beats[b].ms, raf = 0;
    if (fresh.current || t >= 0.999) { b = fresh.current ? 0 : (beat + 1) % beats.length; fresh.current = false; start = performance.now(); setBeat(b); }
    const tick = (now: number) => {
      if (stop.current) return;
      let p = (now - start) / beats[b].ms;
      if (p >= 1) { b = (b + 1) % beats.length; setBeat(b); start = now; p = 0; }
      setT(p); raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live, held]);

  // ── Search: the query types itself beside the Soulseek chip, your own copy shows first, then Soulseek's files ──
  const typed = beat === S.SEARCH ? QUERY.slice(0, Math.round(clamp(t * 2.2) * QUERY.length)) : QUERY;
  const shown = beat === S.SEARCH ? Math.max(0, Math.floor((t - 0.45) * 12)) : 5;
  // After the quality is picked, the first row's button turns into a progress ring, then a tick.
  const got = beat === S.KEEP ? clamp((t - 0.66) / 0.26) : 0;
  const get = (i: number) => {
    if (i === 0 && got >= 1) return <span class="flex text-emerald-400">{icon('m3 8.5 3.5 3.5L13 4.5', 'size-4')}</span>;
    if (i === 0 && got > 0) return (
      <svg viewBox="0 0 16 16" class="size-4 -rotate-90" fill="none" stroke-width="2">
        <circle cx="8" cy="8" r="6" stroke="rgba(255,255,255,.15)" />
        <circle cx="8" cy="8" r="6" stroke={ACCENT} pathLength={1} stroke-dasharray="1" stroke-dashoffset={1 - got} />
      </svg>
    );
    return <span class="flex" style={{ color: beat === S.KEEP && i === 0 ? ACCENT : 'rgba(255,255,255,.55)' }}>{icon(GET, 'size-4')}</span>;
  };
  const search = (
    <div class="px-3.5 pt-7">
      <p class="flex items-center justify-between">
        <span class="text-xl font-bold tracking-tight">Search</span>
        <span class="flex items-center gap-3 text-white/55">
          {icon('M2 4h12M4.5 8h7M7 12h2', 'size-3.5')}
          {icon('M8 2.5a5.5 5.5 0 1 1-5.3 7M2.5 3v3.5H6M8 5v3.2l2 1.3', 'size-3.5')}
          {icon('M8 5.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM8 1.8v2M8 12.2v2M1.8 8h2M12.2 8h2M3.6 3.6 5 5M11 11l1.4 1.4M12.4 3.6 11 5M5 11l-1.4 1.4', 'size-3.5')}
        </span>
      </p>
      <div class="mt-2.5 flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] pl-1 pr-3 text-[0.68rem]">
        <span class="inline-flex flex-none items-center gap-1 rounded-full border px-2 py-1 text-[0.58rem] font-bold"
          style={{ borderColor: `${SLSK}66`, color: SLSK, background: `${SLSK}29` }}>
          <span class="size-1.5 rounded-full" style={{ background: SLSK }} />Soulseek
          <svg viewBox="0 0 10 10" class="size-2" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m2 4 3 3 3-3" /></svg>
        </span>
        <span class="flex min-w-0 items-center gap-px whitespace-nowrap">{typed}{beat === S.SEARCH && <span class="h-3 w-px animate-pulse" style={{ background: ACCENT }} />}</span>
      </div>
      <div class="mt-2 flex rounded-full border border-white/15 p-0.5 text-center text-[0.6rem]">
        <span class="flex-1 py-1 text-white/55">Folders</span>
        <span class="flex-1 rounded-full border border-white/15 bg-white/10 py-1 font-semibold" style={{ color: ACCENT }}>Tracks</span>
      </div>
      <div class={`mt-3 flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2 text-[0.6rem] transition-opacity duration-500 ${shown > 0 ? 'opacity-100' : 'opacity-0'}`}>
        <span class="flex" style={{ color: ACCENT }}>{icon('M3 3v10M6 3v10M9 3.5l3.5 9.5', 'size-3')}</span>
        <span class="font-semibold">In your library</span>
        <span class="rounded-full bg-white/10 px-1.5 text-[0.5rem] font-bold text-white/70">1</span>
        <span class="ml-auto font-semibold" style={{ color: ACCENT }}>Show (1)</span>
      </div>
      <ul class="mt-3 space-y-3">
        {FOUND.map(([f, free], i) => (
          <li key={i} class={`flex items-center gap-2 transition-all duration-500 ${i + 1 < shown ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
            {badge(f)}
            <span class="flex-1 space-y-1">{bar(78 - i * 8, 'bg-white/80')}{bar(62 - i * 5)}</span>
            <span class={`size-2 flex-none rounded-full ${free ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            <span class="grid size-5 flex-none place-items-center">{get(i)}</span>
          </li>
        ))}
      </ul>
      {mini(HUES[0], 0.4 + t * 0.04)}
      {tabs('Search')}
    </div>
  );

  // ── Keep it: Select Quality rises, Hi-Res is picked, the sheet goes and the snack bar confirms ──
  const sheetUp = beat === S.KEEP && t > 0.08 && t < 0.62, pick = beat === S.KEEP && t > 0.36, snack = beat === S.KEEP && t > 0.66;
  const TIERS: [string, string, string, boolean][] = [
    ['High', 'MP3 / AAC 320 kbps (converted if needed)', NOTE, true],
    ['CD Quality', '16-bit FLAC', 'M8 14.5a6.5 6.5 0 1 1 0-13 6.5 6.5 0 0 1 0 13zM8 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z', false],
    ['Hi-Res', 'Best available, as it is', 'M2 3.5h12v9H2zM4.5 6v4M4.5 8h2.5M7 6v4M10 6v4h1.2a1.8 1.8 0 0 0 0-4z', false],
  ];
  const keep = (
    <>
      <div class={`absolute inset-0 bg-black transition-opacity duration-500 ${sheetUp ? 'opacity-50' : 'opacity-0'}`} />
      <div class={`absolute inset-x-1.5 bottom-1.5 rounded-[1.4rem] border border-white/12 bg-[#1c1c1e]/95 px-3 pb-4 pt-2 backdrop-blur transition-transform duration-500 ${sheetUp ? 'translate-y-0' : 'translate-y-[110%]'}`}>
        {sheetHandle}
        <p class="mt-2.5 text-[0.8rem] font-bold">Select Quality</p>
        <span class="mt-1.5 block w-24">{bar(100)}</span>
        <ul class="mt-2.5 space-y-1">
          {TIERS.map(([title, sub, d, fill], i) => (
            <li key={title} class="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors duration-300"
              style={pick && i === 2 ? { background: `${ACCENT}22` } : undefined}>
              {icon(d, 'size-4 flex-none text-white/80', fill)}
              <span class="flex-1 leading-tight">
                <span class="block text-[0.68rem] font-semibold">{title}</span>
                <span class="block text-[0.55rem] text-white/55">{sub}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div class={`absolute inset-x-2.5 bottom-[6.4rem] flex items-center gap-2 rounded-xl border border-white/10 bg-[#2c2c2e] px-2.5 py-2 text-[0.55rem] transition-all duration-500 ${snack ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}>
        <span class="flex" style={{ color: ACCENT }}>{icon(DOWN, 'size-3')}</span>
        <span>Added “Late Night” to downloads (HIRES).</span>
      </div>
    </>
  );

  // ── It listens: the library, with the analysis running in the activity pill ──
  const done = Math.round(1280 * (0.3 + clamp(t) * 0.12));
  const FORMATS = ['FLAC', 'FLAC', 'MP3', 'FLAC', 'M4A', 'FLAC', 'FLAC', 'MP3'];
  const TIMES = ['4:12', '3:47', '5:03', '4:40', '3:21', '6:05', '3:58', '4:29'];
  const listen = (
    <div class="px-3.5 pt-7">
      <p class="flex items-baseline gap-1.5"><span class="text-xl font-bold tracking-tight">Library</span><span class="text-[0.55rem] text-white/50">1,280 tracks</span></p>
      <div class="mt-2 flex h-7 items-center gap-2 rounded-full border border-white/15 px-3 text-[0.6rem] text-white/45">
        {icon(FIND)}Search artists, albums, tracks…
      </div>
      <ul class="mt-3 space-y-2.5">
        {FORMATS.map((f, i) => (
          <li key={i} class="flex items-center gap-2">
            {badge(f)}
            <span class="flex-1 space-y-1">{bar(70 - ((i * 13) % 30), 'bg-white/80')}{bar(40 + ((i * 7) % 20))}</span>
            <span class="text-[0.48rem] tabular-nums text-[#8e8e93]">{TIMES[i]}</span>
          </li>
        ))}
      </ul>
      <div class="absolute inset-x-2.5 bottom-[6.4rem] overflow-hidden rounded-2xl border border-white/12 bg-[#1c1c1e]/90 backdrop-blur">
        <div class="flex items-center gap-2 px-2.5 py-2">
          <span class="grid size-6 flex-none place-items-center rounded-md" style={{ background: `${ACCENT}22` }}>{levels(t, [4, 8, 6])}</span>
          <span class="flex-1 leading-tight">
            <span class="block text-[0.62rem] font-semibold">Analysing library</span>
            <span class="block text-[0.5rem] tabular-nums text-white/50">{done.toLocaleString('en-GB')} / 1,280 tracks</span>
          </span>
          <span class="text-[0.55rem] font-semibold tabular-nums" style={{ color: ACCENT }}>{Math.round((done / 1280) * 100)}%</span>
        </div>
        <span class="block h-0.5" style={{ width: `${(done / 1280) * 100}%`, background: ACCENT }} />
      </div>
      {mini(HUES[4], 0.3 + t * 0.04)}
      {tabs('Library')}
    </div>
  );

  // ── Auto-play: Now Playing switches auto-play on, then the queue sheet rises: List, then Roadmap ──
  const auto = beat === S.AUTO && t > 0.06;
  const sheet = beat === S.AUTO && t > 0.18;
  const prog = 0.42 + t * 0.06;
  const nowPlaying = (
    <div class="absolute inset-0 px-4 pt-7" style={{ background: `linear-gradient(180deg, hsl(${HUES[1]} 45% 13%), #050608 75%)` }}>
      <div class="flex items-center justify-between">
        {icon('m3 6 5 5 5-5', 'size-3.5 text-white/60')}
        <span class="flex items-center gap-1 rounded-full border px-2.5 py-1 text-[0.6rem] font-semibold" style={{ borderColor: `${ACCENT}44`, background: `${ACCENT}14` }}>
          <svg viewBox="0 0 16 16" class="size-2.5" fill="none" stroke={ACCENT} stroke-width="1.8"><path d="M2 4h9M2 8h9M2 12h6" /></svg>Queue
        </span>
      </div>
      <div class="mx-auto mt-6 size-44 rounded-xl shadow-lg" style={cover(HUES[1])} />
      <p class="mt-4 text-center text-[0.55rem] font-semibold tracking-wider" style={{ color: ACCENT }}>NOW PLAYING</p>
      <div class="mx-auto mt-1.5 w-32 space-y-1.5">{bar(100, 'bg-white/90', 'h-2')}<span class="mx-auto block w-3/4">{bar(100)}</span></div>
      <div class="relative mt-4 h-1 rounded-full bg-white/15">
        <span class="absolute inset-y-0 left-0 rounded-full bg-white/60" style={{ width: `${prog * 100}%` }} />
        <span class="absolute -top-1 size-3 -translate-x-1/2 rounded-full bg-white" style={{ left: `${prog * 100}%` }} />
      </div>
      <p class="mt-4 text-[0.45rem] font-semibold tracking-wider text-white/50">{auto ? 'AUTO-PLAY' : 'IN ORDER'}</p>
      <div class="relative mt-1 flex w-20 rounded-full bg-white/10 p-0.5">
        <span class={`absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full transition-transform duration-300 ${auto ? 'translate-x-full' : ''}`} style={{ background: ACCENT }} />
        <span class="relative grid flex-1 place-items-center py-1" style={{ color: auto ? '#8e8e93' : ON_ACCENT }}>{icon(GLYPH.shuffle, 'size-3')}</span>
        <span class="relative grid flex-1 place-items-center py-1" style={{ color: auto ? ON_ACCENT : '#8e8e93' }}>{icon(GLYPH.sparkle, 'size-3', true)}</span>
      </div>
      <div class="mt-4 flex items-center justify-center gap-7">
        {icon('M12 3v10L5 8zM3 3h1.6v10H3z', 'size-4 text-white', true)}
        <span class="grid size-12 place-items-center rounded-full bg-white/20">{icon('M4 3h3v10H4zM9 3h3v10H9z', 'size-4 text-white', true)}</span>
        {icon('M4 3v10l7-5zM11.4 3H13v10h-1.6z', 'size-4 text-white', true)}
      </div>
    </div>
  );

  // ── The queue sheet: List (playing, your picks, then auto-play), then Roadmap ──
  const map = t > 0.58;
  const next = Math.max(0, Math.min(4, Math.floor((t - 0.26) * 16)));
  const walk = map ? clamp((t - 0.62) / 0.3) : 0;
  const row = (h: number, w: number) => (
    <div class="flex items-center gap-2 px-1.5">
      <span class="size-6 flex-none rounded" style={cover(h)} />
      <span class="flex-1 space-y-1">{bar(w, 'bg-white/80')}{bar(w - 26)}</span>
    </div>
  );
  const queueSheet = (
    <div class={`absolute inset-x-0 bottom-0 h-[78%] rounded-t-[1.5rem] border-t border-white/12 bg-[#141416]/95 px-3 pb-4 pt-2 backdrop-blur transition-transform duration-700 ${sheet ? 'translate-y-0' : 'translate-y-full'}`}>
      {sheetHandle}
      <p class="mt-2 text-[0.8rem] font-bold">{map ? 'Queue Roadmap' : 'Playing Next'}</p>
      <p class="text-[0.5rem] text-white/45">5 tracks remaining</p>
      <div class="mt-2 flex rounded-full border border-white/15 p-0.5 text-center text-[0.55rem]">
        {['List', 'Roadmap'].map((l, i) => {
          const on = (i === 1) === map;
          return <span key={l} class={`flex-1 rounded-full py-1 ${on ? 'font-semibold' : 'text-white/50'}`} style={on ? { background: `${ACCENT}22`, color: ACCENT } : undefined}>{l}</span>;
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
            <span class="font-bold" style={{ color: ACCENT }}>∞ AUTO-PLAY</span>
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
          <polyline points={WALK.map((p) => p.join(',')).join(' ')} fill="none" stroke={ACCENT} stroke-width="1.4"
            stroke-linecap="round" stroke-linejoin="round" pathLength={1} stroke-dasharray="1" stroke-dashoffset={1 - walk} />
          <circle cx={WALK[0][0]} cy={WALK[0][1]} r={6 + Math.sin(t * 9) * 1.2} fill="none" stroke={ACCENT} stroke-opacity=".5" />
          <circle cx={WALK[0][0]} cy={WALK[0][1]} r="3.6" fill={ACCENT} />
          {WALK.slice(1).map(([x, y], i) => (
            <g key={i} opacity={walk >= (i + 1) / 4 - 0.02 ? 1 : 0} style={{ transition: 'opacity .3s' }}>
              <circle cx={x} cy={y} r="5" fill="#141416" stroke={ACCENT} stroke-width="1" />
              <text x={x} y={y + 2.2} text-anchor="middle" font-size="6" font-weight="700" fill="#fff">{i + 1}</text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );

  // ── Devices: the Hub's Network card. A song streams from the server; the phone leaves home and the same link
  // moves from Wi-Fi to a direct route across the internet, then through a relay. Colours follow the app's legend. ──
  const phase = beat === S.DEVICES ? (t < 0.36 ? 0 : t < 0.7 ? 1 : 2) : 0;
  const ROUTE = [PATHS.wifi, PATHS.direct, PATHS.relay];
  const P = ROUTE[phase];
  const N = { server: [105, 24], mac: [178, 92], phone: [32, 92] } as const;
  const along = (f: number) => [N.server[0] + (N.phone[0] - N.server[0]) * f, N.server[1] + (N.phone[1] - N.server[1]) * f];
  const node = (x: number, y: number, name: string, sub: string, on: boolean, glyph: string) => (
    <g>
      <circle cx={x} cy={y} r="12" fill={on ? '#30D15822' : '#1c1c1e'} stroke={on ? '#30D158' : 'rgba(255,255,255,.3)'} stroke-width="1.2" />
      <path d={glyph} transform={`translate(${x - 6} ${y - 6}) scale(.75)`} fill="none" stroke={on ? '#30D158' : 'rgba(255,255,255,.7)'} stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
      <text x={x} y={y + 22} text-anchor="middle" font-size="7.5" font-weight="600" fill="#fff">{name}</text>
      <text x={x} y={y + 31} text-anchor="middle" font-size="6" fill="rgba(255,255,255,.5)">{sub}</text>
    </g>
  );
  const devices = (
    <div class="px-3.5 pt-7">
      <p class="text-xl font-bold tracking-tight">Hub</p>
      <div class="mt-3 rounded-2xl border border-white/12 bg-white/[0.04] p-2.5">
        <p class="flex items-center justify-between text-[0.62rem] font-semibold">Network<span class="text-[0.5rem] font-normal text-white/45">Devices &amp; Sync ›</span></p>
        <svg viewBox="0 0 210 132" class="mt-1 w-full">
          <line x1={N.server[0]} y1={N.server[1]} x2={N.mac[0]} y2={N.mac[1]} stroke="rgba(255,255,255,.22)" stroke-width="1.2" />
          <line x1={N.phone[0]} y1={N.phone[1]} x2={N.mac[0]} y2={N.mac[1]} stroke="rgba(255,255,255,.12)" stroke-width="1" stroke-dasharray="2 3" />
          <line x1={N.server[0]} y1={N.server[1]} x2={N.phone[0]} y2={N.phone[1]} stroke={P.c} stroke-width="2" stroke-dasharray={P.dash} stroke-linecap="round" style={{ transition: 'stroke .4s' }} />
          {phase === 2 && <circle cx={(N.server[0] + N.phone[0]) / 2} cy={(N.server[1] + N.phone[1]) / 2} r="3.2" fill="#141416" stroke={P.c} stroke-width="1.2" />}
          {[0, 1, 2].map((k) => { const [x, y] = along((t * 2.6 + k / 3) % 1); return <circle key={k} cx={x} cy={y} r="1.9" fill={ACCENT} />; })}
          {node(N.server[0], N.server[1], 'Server', 'always on', false, 'M3 2h10v4H3zM3 10h10v4H3zM5 4h.01M5 12h.01')}
          {node(N.mac[0], N.mac[1], 'Companion', 'Mac', false, 'M3 3h10v7H3zM1 13h14')}
          {node(N.phone[0], N.phone[1], 'This phone', phase ? 'away' : 'home', true, 'M5 1h6v14H5zM7.5 12.5h1')}
        </svg>
        <p class="mt-1 flex items-center gap-1.5 text-[0.52rem] text-white/70">
          <span class="size-1.5 flex-none rounded-full" style={{ background: P.c, transition: 'background .4s' }} />
          Server · Online · {P.word} · {P.ms}
        </p>
      </div>
      <p class="mt-2 text-[0.55rem] text-white/45">Original quality, from the server</p>
      {mini(HUES[4], 0.2 + t * 0.2)}
      {tabs('Hub')}
    </div>
  );

  // ── Friends: the Hub's "Playing now"; Listen along is tapped and the row becomes "Listening along" ──
  const along2 = beat === S.FRIENDS && t > 0.42;
  const tapped = beat === S.FRIENDS && t > 0.34 && t < 0.46;
  const card = beat === S.FRIENDS && t > 0.66;
  const av = (l: string, h: number) => <span class="grid size-7 flex-none place-items-center rounded-full text-[0.6rem] font-bold" style={{ background: `hsl(${h} 60% 45% / .35)`, color: `hsl(${h} 80% 80%)` }}>{l}</span>;
  const friends = (
    <div class="px-3.5 pt-7">
      <p class="text-xl font-bold tracking-tight">Hub</p>
      <p class="mt-3 text-[0.55rem] font-semibold text-white/55">Playing now</p>
      <div class="mt-1.5 rounded-xl border border-white/10 bg-white/[0.04] p-2">
        <div class="flex items-center gap-2">
          {av('S', 20)}
          <span class="flex-1 leading-tight">
            <span class="block text-[0.6rem] font-semibold">{along2 ? 'Listening along with Sam' : 'Sam is playing'}</span>
            <span class="mt-1 block w-20">{bar(100, 'bg-white/60', 'h-1')}</span>
          </span>
          {along2 ? levels(t, [4, 8, 5]) : null}
        </div>
        <div class="mt-2 flex items-center justify-between">
          <span class="rounded-full border border-emerald-300/40 px-1.5 py-px text-[0.45rem] font-semibold text-emerald-300">You have this</span>
          <span class="rounded-full border px-2 py-0.5 text-[0.5rem] font-semibold transition-colors duration-200"
            style={tapped ? { background: `${ACCENT}44`, borderColor: ACCENT } : { borderColor: `${ACCENT}55`, color: ACCENT }}>{along2 ? 'Leave' : 'Listen along'}</span>
        </div>
      </div>
      <p class="mt-4 text-[0.55rem] font-semibold text-white/55">Messages</p>
      <div class="mt-1.5 space-y-2.5">
        <div class="flex items-center gap-2">
          <span class="grid size-7 flex-none place-items-center rounded-full text-[0.6rem] font-bold" style={{ background: `${ACCENT}22`, color: ACCENT }}>J</span>
          <span class="flex-1 leading-tight"><span class="block text-[0.6rem] font-semibold">Jarvis</span><span class="block text-[0.48rem] text-white/45">Your library assistant</span></span>
        </div>
        <div class="flex items-center gap-2">
          {av('A', 300)}
          <span class="flex-1 leading-tight"><span class="block text-[0.6rem] font-semibold">Alex</span>
            <span class="block text-[0.48rem] text-white/45">{card ? 'Sent you a song' : 'You: that one’s great'}</span></span>
          {card && <span class="size-1.5 rounded-full" style={{ background: ACCENT }} />}
        </div>
        <div class={`ml-9 flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.05] p-1.5 transition-all duration-500 ${card ? 'translate-y-0 opacity-100' : '-translate-y-1 opacity-0'}`}>
          <span class="size-6 flex-none rounded" style={cover(HUES[2])} />
          <span class="flex-1 space-y-1">{bar(70, 'bg-white/80')}{bar(44)}</span>
          {icon(NOTE, 'size-3 text-white/60', true)}
        </div>
      </div>
      {tabs('Hub')}
    </div>
  );

  // ── Party: the Party page while it is on; guests join and add songs ──
  const guests = beat === S.PARTY ? Math.max(0, Math.min(2, Math.floor((t - 0.15) * 5))) : 2;
  const added = beat === S.PARTY ? Math.max(0, Math.min(3, Math.floor((t - 0.3) * 6))) : 3;
  const QR = Array.from({ length: 49 }, (_, i) => ((i * 7 + (i >> 3) * 5 + i * i) % 3) === 0);
  const party = (
    <div class="px-3.5 pt-7">
      <p class="flex items-center gap-1.5">{icon('M10 3 5 8l5 5', 'size-3.5 text-white/60')}<span class="text-xl font-bold tracking-tight">Party</span></p>
      <div class="mt-3 flex items-center gap-3 rounded-2xl border border-white/12 bg-white/[0.04] p-2.5">
        <span class="grid size-14 flex-none grid-cols-7 gap-px rounded-md bg-white p-1">
          {QR.map((on, i) => <span key={i} class={on ? 'bg-black' : ''} />)}
        </span>
        <span class="flex-1 leading-tight">
          <span class="block text-[0.62rem] font-semibold">The party is on</span>
          <span class="block text-[0.48rem] text-white/50">Guests on the same Wi-Fi scan the code or open the link.</span>
          <span class="mt-1.5 inline-block rounded-full border border-white/20 px-2 py-0.5 text-[0.48rem]">Copy link</span>
        </span>
      </div>
      <p class="mt-3 flex gap-1.5 text-[0.48rem]">
        {['Add songs', 'Vote to skip'].map((x) => <span key={x} class="rounded-full px-2 py-0.5 font-semibold" style={{ background: `${ACCENT}1f`, color: ACCENT }}>✓ {x}</span>)}
      </p>
      <p class="mt-3 text-[0.55rem] font-semibold text-white/55">Guests</p>
      <div class="mt-1.5 space-y-2">
        {[['M', 40, 'Mia', 'Added 2 songs'], ['L', 190, 'Leo', 'Added 1 song']].map(([l, h, n, sub], i) => (
          <div key={i} class={`flex items-center gap-2 transition-all duration-500 ${i < guests ? 'translate-x-0 opacity-100' : 'translate-x-3 opacity-0'}`}>
            {av(l as string, h as number)}
            <span class="flex-1 leading-tight"><span class="block text-[0.6rem] font-semibold">{n}</span><span class="block text-[0.48rem] text-white/45">{sub}</span></span>
          </div>
        ))}
      </div>
      <p class="mt-3 text-[0.55rem] font-semibold text-white/55">Added by guests</p>
      <div class="mt-1.5 space-y-2">
        {[HUES[3], HUES[5], HUES[0]].map((h, i) => (
          <div key={i} class={`transition-all duration-500 ${i < added ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
            <div class="flex items-center gap-2"><span class="size-6 flex-none rounded" style={cover(h)} /><span class="flex-1 space-y-1">{bar(64 - i * 8, 'bg-white/80')}{bar(40 - i * 4)}</span></div>
          </div>
        ))}
      </div>
    </div>
  );

  // Search and Download share one screen, so only real screen changes fade.
  const screen = beats[beat].id === 'keep' ? 'search' : beats[beat].id;
  const scenes: Record<string, JSX.Element> = {
    search: <>{search}{keep}</>,
    listen,
    auto: <>{nowPlaying}{queueSheet}</>,
    devices,
    friends,
    party,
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
