import { useEffect, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { ACCENT, NOTE, badge, bar, clamp, cover, icon, levels, sheetHandle, tabs } from './maiAnKit';
import { Fit, chat, devices, face, hub, miniBar, orbit, player, span } from './maiAnScreens';
import { QUEUE, ROAD_CUES, ROAD_MS, SHEET, driveAt, pressAt, queueSheet, roadAt } from './maiAnRoad';
import type { Friend, Note } from './maiAnScreens';

// The reel: what using the phone app looks like, beat by beat, on a loop. The phone is drawn in the app's own look
// (dark, the yellow accent, format badges, glass bars) from its screens in Mai-An-Lab/mai_an_flutter: Search with the
// Soulseek chip inside the bar and "In your library" first; the Select Quality sheet; the Library's "Analysing library"
// pill; the player with its dial; the queue as a road; the Hub's stage for devices and friends, and a chat; the Party
// page. Songs are shapes, not names. The copy is the site's own (it is tied to these drawings); facts are checked
// against the app.
// `still` is the frame shown for reduced motion, if the last one doesn't say the most.
const LIST_MS = 3700; // the list, before its covers travel to the road
type Beat = { id: string; line: string; sub: string; ms: number; still?: number };
export const BEATS: Beat[] = [
  { id: 'search', ms: 3600, line: 'Search', sub: 'Your library and Soulseek in one search. Songs you already own come first. Soulseek is optional, and connects only through a VPN.' },
  { id: 'keep', ms: 3600, line: 'Download', sub: 'Choose the quality for each download. It arrives tagged, with artwork, and joins the library on every device.' },
  { id: 'listen', ms: 3600, line: 'Analyse', sub: 'The phone measures tempo, key and timbre for every song and maps the library by how it sounds. Auto-Play and stations follow that map.' },
  { id: 'player', ms: 7000, still: 0.34, line: 'Now playing', sub: 'Everything sits on a dial around Play, in reach of one thumb. Swipe the cover to change song; timed lyrics light up as they are sung.' },
  { id: 'road', ms: LIST_MS + ROAD_MS, still: 0.4, line: 'Roadmap', sub: 'The queue is a road, and the song drives along it. Side roads lead elsewhere: look down one, take it, and the view turns. Your own queue waits on the other side, where you left it.' },
  { id: 'devices', ms: 6500, line: 'Devices', sub: 'A song that isn’t on the phone streams from a computer that has it, over Wi-Fi or across the internet, and the link moves as the network does.' },
  { id: 'friends', ms: 11000, still: 0.48, line: 'Friends', sub: 'See who is playing and listen along, each on your own copy. Send messages and songs; the app says whether you already have them.' },
  { id: 'party', ms: 5000, line: 'Party', sub: 'Guests on the same Wi-Fi open a link, add songs to the queue and vote to skip.' },
];

const QUERY = 'late night';
const S = { SEARCH: 0, KEEP: 1, LISTEN: 2, PLAYER: 3, ROAD: 4, DEVICES: 5, FRIENDS: 6, PARTY: 7 };

const HUES = [150, 210, 330, 30, 265, 180];

const SLSK = '#9DDABB'; // the app's Soulseek source colour
// Soulseek's track rows: the file's format and whether the person sharing it has a free slot.
const FOUND: [string, boolean][] = [['FLAC', true], ['FLAC', true], ['MP3', false], ['FLAC', true]];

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
  const [run, setRun] = useState(0); // counts the clicks, so that a click starts the clock again
  const still = useRef(false); // reduced motion: one frame of each beat
  const next = useRef<number | null>(0); // the beat to start from its beginning, else the clock carries on

  // Runs only while on screen, and never for reduced motion; a click on a line plays that beat once and holds it.
  useEffect(() => {
    still.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!root.current || still.current) return;
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { threshold: 0.4 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!live) return;
    let b = next.current ?? beat, start = performance.now() - (next.current === null ? t * beats[b].ms : 0), raf = 0;
    next.current = null;
    setBeat(b);
    const tick = (now: number) => {
      let p = Math.max(0, (now - start) / beats[b].ms);
      if (p >= 1) {
        if (held) { setT(0.999); return; }
        b = (b + 1) % beats.length; setBeat(b); start = now; p = 0;
      }
      setT(p); raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live, run]);
  const choose = (i: number) => {
    setHeld(true); setBeat(i);
    if (still.current) return setT(beats[i].still ?? 0.999);
    next.current = i; setT(0); setRun((n) => n + 1);
  };
  const resume = () => { next.current = (beat + 1) % beats.length; setHeld(false); setRun((n) => n + 1); };
  // #see-friends plays that beat: the search leads here.
  useEffect(() => {
    const go = () => { const i = BEATS.findIndex((b) => location.hash === `#see-${b.id}`); if (i < 0) return; choose(i); const el = root.current!; el.scrollIntoView({ block: el.offsetHeight < innerHeight - 80 ? 'center' : 'end' }); };
    go();
    window.addEventListener('hashchange', go);
    return () => window.removeEventListener('hashchange', go);
  }, []);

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
      {miniBar(HUES[0], 0.4 + t * 0.04)}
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
      {miniBar(HUES[4], 0.3 + t * 0.04)}
      {tabs('Library')}
    </div>
  );

  // The moment within a beat: a beat that isn't on rests on its end, so a screen fades out as it was.
  const now = (i: number) => (beat === i ? t : 1);
  const between = (x: number, from: number, to: number) => x >= from && x < to;

  // ── Now playing: the finger pulls in the next cover, then Lyrics on the dial turns the cover into the words ──
  const a = now(S.PLAYER);
  const nowPlaying = (
    <Fit init={[237, 480]}>{(w, h) => player({
      w, h, hue: HUES[4], at: a < 0.24 ? 0.62 + a * 0.1 : (a - 0.24) * 0.5, swipe: { hue: HUES[1], f: span(a, 0.12, 0.26) },
      press: between(a, 0.38, 0.45) ? 'Lyrics' : undefined, lyrics: span(a, 0.44, 0.52), sung: Math.floor(clamp((a - 0.5) / 0.48) * 13),
    })}</Fit>
  );

  // ── Roadmap: Queue on the dial opens the list, its covers travel to the road, and the road is driven ──
  const r = now(S.ROAD) * (LIST_MS + ROAD_MS), rm = r - LIST_MS, risen = span(r, 350, 750);
  const road = (
    <Fit init={[237, 480]}>{(w, h) => {
      const sheet = h * 0.935, k = w / SHEET;
      return (
        <>
          {player({ w, h, hue: HUES[1], at: driveAt(rm), press: r < 350 ? 'Queue' : undefined })}
          <div class="absolute inset-0 bg-black" style={{ opacity: risen * 0.55 }} />
          <div class="absolute left-0 top-0" style={{ width: `${SHEET}px`, height: `${sheet / k}px`, transformOrigin: '0 0', transform: `translateY(${h - sheet + (1 - risen) * sheet}px) scale(${k})` }}>
            {queueSheet({
              h: sheet / k, rows: QUEUE.songs, own: 3, added: Math.floor((r - 900) / 220), fly: clamp((rm + 520) / 520),
              road: roadAt(HUES[1], QUEUE, ROAD_CUES, rm), drive: driveAt(rm), press: between(r, 2700, 3150) ? 'Roadmap' : pressAt(rm),
            })}
          </div>
        </>
      );
    }}</Fit>
  );

  // ── Devices: the Hub's stage. A song streams from the server; the phone leaves home and the same link moves from
  // Wi-Fi to a direct route across the internet, then through a relay. Each has its own line, as in the app. ──
  const d = now(S.DEVICES);
  const devicesHub = (
    <Fit init={[237, 480]}>{(w, h) => hub({
      w, h, view: 'Devices', t: d, sync: true, mini: miniBar(HUES[4], 0.2 + d * 0.2),
      card: <>
        <span class="grid size-6 flex-none place-items-center rounded-full" style={{ background: '#463f12', border: `1px solid ${ACCENT}` }}>{levels(d * 3, [4, 8, 6])}</span>
        <span class="flex-1 text-[8px] leading-tight text-[#8e8e93]"><span class="mb-1 block w-16">{bar(100, 'bg-white/85', 'h-[5px]')}</span>Server → This phone · FLAC</span>
      </>,
      stage: (sw, sh) => devices(sw, sh, d < 0.36 ? 0 : d < 0.7 ? 1 : 2, span(d, 0.3, 0.42), (d * 5) % 1, d > 0.5 && d < 0.66 ? 3 : 0),
    })}</Fit>
  );

  // ── Friends: Leo starts a song, you listen along, then open the message that is waiting ──
  const f = now(S.FRIENDS);
  const joined = f > 0.31, inChat = f > 0.56, reply = 'Playing it now';
  const people: Friend[] = [
    { name: 'Leo', hue: 210, playing: f > 0.08, sub: f > 0.08 ? 'Playing' : undefined, ring: f < 0.3 ? (f - 0.08) / 0.11 : undefined },
    { name: 'Ana', hue: 340, unread: 1 }, { name: 'Kim', hue: 160 }, { name: 'Sam', hue: 30 }, { name: 'Noor', hue: 190 },
  ];
  const typedReply = reply.slice(0, Math.round(clamp((f - 0.72) / 0.12) * reply.length));
  const notes: Note[] = [
    { text: 'Are you in on Saturday?', time: '21:02' }, { text: 'Yes, bring records', mine: true, time: '21:04', state: 2 },
    ...(f > 0.63 ? [{ text: 'This one, first', song: HUES[2], time: '21:38' }] : []),
    ...(f > 0.87 ? [{ text: reply, mine: true, time: '21:39', state: (f > 0.95 ? 2 : f > 0.91 ? 1 : 0) as 0 | 1 | 2 }] : []),
  ];
  const friends = (
    <Fit init={[237, 480]}>{(w, h) => inChat
      ? <div class="fade-in absolute inset-0">{chat({ w, h, who: 'Ana', hue: 340, notes, draft: f < 0.87 ? typedReply : '', send: between(f, 0.85, 0.87) })}</div>
      : hub({
        w, h, view: 'Friends', t: f, unread: 1, press: between(f, 0.26, 0.31) ? 'card' : between(f, 0.51, 0.56) ? 'Messages' : undefined,
        mini: miniBar(joined ? HUES[5] : HUES[4], joined ? (f - 0.31) * 0.3 : 0.34, { playing: joined }),
        stage: (sw, sh) => orbit(sw, sh, people, joined ? { i: 0, f: span(f, 0.31, 0.36), t: (f * 9) % 1 } : null),
        card: f > 0.1 && (
          <div class="fade-in flex flex-1 items-center gap-2">
            {face('Leo', 210, 24)}
            <span class="flex-1 text-[9px] font-semibold leading-tight">{joined ? 'Listening along' : 'Leo is playing'}<span class="mt-1 block w-16">{bar(100, 'bg-white/45', 'h-1')}</span></span>
            <span class="text-[9px] font-bold" style={{ color: ACCENT }}>{joined ? 'Leave' : 'Listen along'}</span>
          </div>
        ),
      })}</Fit>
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
            {face(l as string, h as number, 28)}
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
    player: nowPlaying,
    road,
    devices: devicesHub,
    friends,
    party,
  };

  return (
    <div ref={root} class="card tile scroll-mt-20 scroll-mb-4 grid items-center gap-10 overflow-hidden p-6 md:grid-cols-[1fr_auto] md:p-12">
      <div>
        <p class="mb-6 flex flex-wrap items-center gap-3">
          <span class="demo-tag">Illustration</span>
          {held && <button type="button" class="pill cursor-pointer" onClick={resume}>Play all</button>}
        </p>
        <ol class="space-y-3">
          {beats.map((b, i) => (
            <li key={i} id={`see-${b.id}`}>
              <button type="button" class="group block text-left" aria-current={i === beat}
                onClick={() => choose(i)}>
                <span class={`block font-serif text-3xl tracking-tight transition-colors duration-500 md:text-4xl ${i === beat ? 'text-ink' : 'text-ink-3/50 group-hover:text-ink-3'}`}>{b.line}</span>
                {b.sub && (
                  <span class={`block max-w-md overflow-hidden text-sm text-ink-2 transition-all duration-500 md:text-base ${i === beat ? 'mt-1 max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}>{b.sub}</span>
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
