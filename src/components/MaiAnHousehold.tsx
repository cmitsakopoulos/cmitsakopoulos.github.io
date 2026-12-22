import { useEffect, useRef, useState } from 'preact/hooks';
import { ACCENT, GLYPH, ON_ACCENT, PATHS, badge, bar, clamp, cover, icon, sheetHandle, tabs } from './maiAnKit';

// The household, drawn from the two apps' own screens. The phone (mai_an_flutter): format badges, grey rows with a
// cloud-download icon, the grey song's sheet, Now Playing, the activity pill, the mini player over the dock. The
// Companion (mai_an_mac): the header chip that names the route to the phone, the Tracks table with its Where column,
// the floating player, the Metadata editor. The link between them sits underneath, and in the last beat an optional
// server joins. Five beats: one catalogue; a grey song streaming and being kept; a send that stays up while the phone
// leaves home; two edits to one song merging field by field; the server, so the music still plays with the laptop
// shut. Clicking a beat plays it once and holds. Songs are shapes, not names.
// An illustration of the behaviour, not live data.
const SONGS = [
  { hue: 150, w: [72, 44], f: 'FLAC', time: '4:12', phone: true, mac: true },
  { hue: 210, w: [58, 36], f: 'FLAC', time: '3:47', phone: false, mac: true },
  { hue: 330, w: [80, 50], f: 'MP3', time: '5:03', phone: true, mac: false },
  { hue: 30, w: [64, 40], f: 'FLAC', time: '4:40', phone: false, mac: true },
  { hue: 265, w: [52, 30], f: 'M4A', time: '3:21', phone: true, mac: true },
  { hue: 180, w: [68, 46], f: 'FLAC', time: '6:05', phone: false, mac: true },
  { hue: 350, w: [60, 34], f: 'FLAC', time: '3:58', phone: true, mac: true },
  { hue: 55, w: [76, 42], f: 'MP3', time: '4:29', phone: false, mac: true },
];
const EDITED = 0, FAR = 1, SENT = 2, STREAMED = 3, RESTING = 6; // FAR streams from the server; RESTING sits paused

// `still` is the frame shown for reduced motion: the moment that says most about the beat.
const BEATS = [
  { id: 'same', ms: 6000, still: 1, line: 'One catalogue', sub: 'The phone and the computer hold the same SQLite catalogue: every song, playlist and play. A file that lives only on the other one shows grey.' },
  { id: 'stream', ms: 11000, still: 0.4, line: 'Stream what’s grey', sub: 'Tap a grey song and play it: it streams from the computer that holds it, in its original quality. Keep on this phone makes it a real file.' },
  { id: 'leave', ms: 10000, still: 0.5, line: 'Leave the house', sub: 'A send starts on Wi-Fi. Walk out and the same session moves to a direct route across the internet, or through a relay, and carries on.' },
  { id: 'edit', ms: 9500, still: 1, line: 'Edit anywhere', sub: 'Change the year on the computer and the genre on the phone. Edits merge field by field, newest wins, so both survive on each.' },
  { id: 'server', ms: 12500, still: 0.9, line: 'Add a server', sub: 'Optional, headless and always on. It takes the same catalogue, holds your library and keeps serving it with the laptop shut. It never plays anything itself.' },
];
const RAIL = 30; // depth of the link's horizontal run, in px
type Pt = [number, number]; // x in % of the width, y in px
// The point a fraction f of the way from one device (at x = a) to another (at x = b), down, across and up.
function along(a: number, b: number, f: number): Pt {
  const run = Math.abs(b - a) * 9, d = clamp(f) * (run + 2 * RAIL);
  if (d < RAIL) return [a, d];
  if (d < RAIL + run) return [a + (b - a) * ((d - RAIL) / run), RAIL];
  return [b, RAIL - (d - RAIL - run)];
}
const route = (a: number, b: number) => `M${a} 0V${RAIL}H${b}V0`;
const typed = (word: string, f: number) => word.slice(0, Math.round(clamp(f) * word.length));

export default function MaiAnHousehold() {
  const root = useRef<HTMLDivElement>(null);
  // at: progress through the beat. j: how far the server has slid in, eased towards where the beat wants it.
  const [{ beat, at, j }, setClock] = useState({ beat: 0, at: 1, j: 0 });
  const [live, setLive] = useState(false);
  const [held, setHeld] = useState(false);
  const hold = useRef(false);
  const still = useRef(false);
  const started = useRef(false);

  useEffect(() => {
    still.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!root.current || still.current) return;
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { threshold: 0.25 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!live) return;
    if (!started.current) { started.current = true; if (!hold.current) setClock({ beat: 0, at: 0, j: 0 }); }
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;
      setClock((c) => {
        const target = BEATS[c.beat].id === 'server' ? 1 : 0;
        const j = Math.abs(target - c.j) < 0.004 ? target : c.j + (target - c.j) * Math.min(1, dt / 220);
        const next = c.at + dt / BEATS[c.beat].ms;
        if (next < 1) return { beat: c.beat, at: next, j };
        if (hold.current) return c.at === 1 && c.j === j ? c : { beat: c.beat, at: 1, j };
        return { beat: (c.beat + 1) % BEATS.length, at: 0, j };
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live]);

  const pick = (i: number) => {
    hold.current = true; setHeld(true);
    setClock((c) => (still.current ? { beat: i, at: BEATS[i].still, j: BEATS[i].id === 'server' ? 1 : 0 } : { beat: i, at: 0, j: c.j }));
  };
  const resume = () => { hold.current = false; setHeld(false); };

  const id = BEATS[beat].id;
  const p = Math.min(1, at / 0.93); // each beat rests on its end state for a moment
  const is = (name: string) => id === name;
  const within = (from: number, to: number) => p >= from && p < to;

  // Stream: tap the grey song, Play from its sheet, then back to the list, hold it and Keep it.
  const streaming = is('stream') && within(0.3, 0.84);
  const kept = is('stream') && p >= 0.84;
  // Server: joins, takes the catalogue, the laptop shuts, and the phone plays from the server.
  const syncing = is('server') && within(0.1, 0.36);
  const filled = is('server') ? clamp((p - 0.1) / 0.26) : 0;
  const shut = is('server') && p > 0.42;
  const fromServer = is('server') && p >= 0.74;
  const place = is('server') ? 'Server' : 'Companion'; // who a grey song comes from
  const greyUp = (is('stream') && (within(0.11, 0.3) || within(0.68, 0.84))) || (is('server') && within(0.58, 0.74));
  const touched = (is('stream') && (within(0.05, 0.11) || within(0.62, 0.68))) ? STREAMED
    : is('server') && within(0.52, 0.58) ? FAR : is('leave') && within(0.03, 0.08) ? SENT : -1;
  const playLit = (is('stream') && within(0.23, 0.3)) || (is('server') && within(0.66, 0.74));
  const keepLit = is('stream') && within(0.77, 0.84);
  const np = (is('stream') && within(0.3, 0.56)) || fromServer; // Now Playing is up
  const playing = fromServer || (is('stream') && p >= 0.3);
  const current = !playing ? RESTING : is('server') ? FAR : STREAMED;
  // Sheets and Now Playing keep their song while they slide away.
  const lastSong = useRef({ sheet: STREAMED, np: STREAMED });
  if (greyUp) lastSong.current.sheet = is('server') ? FAR : STREAMED;
  if (np) lastSong.current.np = current;
  // Leave: one send, one progress bar, three paths.
  const away = (is('leave') && p >= 0.44) || (is('server') && p >= 0.48);
  const path = !(is('leave') && p >= 0.44) ? PATHS.wifi : p < 0.68 ? PATHS.direct : PATHS.relay;
  const hop = path === PATHS.wifi ? 'Wi-Fi' : path === PATHS.direct ? 'direct' : 'relay'; // the path's name on small screens
  const sendUp = is('leave') && p >= 0.18;
  const sent = is('leave') ? clamp((p - 0.2) / 0.7) : 0;
  const arrived = is('leave') && sent >= 1;
  const receiving = sendUp && !arrived;
  // Edit: the Companion types a year, the phone types a genre, then the two changes cross.
  const editing = is('edit');
  const year = typed('1998', (p - 0.14) / 0.14), genre = typed('Trip hop', (p - 0.2) / 0.22);
  const travel = editing ? clamp((p - 0.52) / 0.2) : 0;
  const merged = travel >= 1;

  const onPhone = (i: number) => SONGS[i].phone || (i === STREAMED && kept);
  const onMac = (i: number) => SONGS[i].mac || (i === SENT && arrived);
  const sweep = is('same') ? Math.floor(p * 11) - 1 : -1; // the same song lights on both screens at once

  // ── Phone ──
  const songBars = (i: number, c = 'bg-white/80') => (
    <span class="min-w-0 flex-1 space-y-1">{bar(SONGS[i].w[0], c, 'h-1')}{bar(SONGS[i].w[1], 'bg-white/30', 'h-1')}</span>
  );
  const library = (
    <>
      <p class="flex items-baseline gap-1.5 px-2 sm:px-3.5"><span class="text-[0.7rem] font-bold tracking-tight sm:text-xl">Library</span>
        <span class="hidden text-[0.55rem] text-[#8e8e93] sm:inline">{SONGS.length} tracks</span></p>
      <div class="mx-3 mt-2 hidden h-7 items-center gap-2 rounded-full border border-white/10 bg-[#1c1c1e] px-3 text-[0.58rem] text-[#8e8e93] sm:flex">
        {icon(GLYPH.search)}<span class="truncate">Search artists, albums, tracks…</span>
      </div>
      <ul class="mt-1.5 space-y-0.5 px-1 sm:px-2">
        {SONGS.map((s, i) => {
          // As in the app, only a song whose file is here lights as playing; a grey one stays grey while it streams.
          const here = onPhone(i), on = playing && i === current && here;
          const touch = i === touched;
          const lit = touch || i === sweep || (is('leave') && i === SENT && sendUp) || (editing && i === EDITED);
          return (
            <li key={i} class="relative flex h-[1.15rem] items-center rounded-md px-1 transition-colors duration-200 sm:h-[1.75rem]"
              style={lit || on ? { background: touch ? `${ACCENT}40` : `${ACCENT}1c` } : undefined}>
              <span class={`flex min-w-0 flex-1 items-center gap-1 transition-opacity duration-500 sm:gap-2 ${here ? '' : 'opacity-55'}`}>
                {badge(s.f, 'w-[1.15rem] text-[0.28rem] sm:w-7 sm:text-[0.4rem]', on)}
                <span class="min-w-0 flex-1 space-y-1">
                  <span class={`block h-1 rounded-full transition-colors duration-300 ${on ? '' : 'bg-white/80'}`} style={{ width: `${s.w[0]}%`, background: on ? ACCENT : undefined }} />
                  <span class="flex items-center gap-1">
                    <span class="block h-1 rounded-full bg-white/30" style={{ width: `${s.w[1]}%` }} />
                    {!here && <span class="hidden whitespace-nowrap text-[0.42rem] leading-none text-white/60 lg:inline">· {place}</span>}
                  </span>
                </span>
                {here
                  ? <span class="hidden text-[0.5rem] tabular-nums sm:inline" style={{ color: on ? ACCENT : '#8e8e93' }}>{s.time}</span>
                  : icon(GLYPH.cloudDown, 'size-2.5 text-white sm:size-3.5')}
              </span>
              {touch && <span class="absolute right-4 size-5 animate-ping rounded-full" style={{ background: `${ACCENT}88` }} />}
            </li>
          );
        })}
      </ul>
    </>
  );

  // The mini player rests above the dock, its progress a hairline along the top edge.
  const mini = SONGS[current];
  const miniAt = fromServer ? clamp((p - 0.74) / 0.26) * 0.3 : playing ? clamp((p - 0.3) / 0.7) * 0.3 : 0.35;
  const miniPlayer = (
    <div class="absolute inset-x-1 bottom-[1.75rem] overflow-hidden rounded-xl border border-white/10 bg-[#1c1c1e]/95 sm:inset-x-2.5 sm:bottom-[2.9rem] sm:rounded-[1.1rem]">
      <span class="absolute inset-x-2 top-0 h-px bg-white/10"><span class="block h-full" style={{ width: `${miniAt * 100}%`, background: `hsl(${mini.hue} 80% 70%)` }} /></span>
      <div class="flex items-center gap-1 p-1 sm:gap-2 sm:p-1.5">
        <span class="size-4 flex-none rounded sm:size-8 sm:rounded-lg" style={cover(mini.hue)} />
        {songBars(current)}
        <span class="hidden lg:flex">{icon(GLYPH.prev, 'size-3 text-white/80', true)}</span>
        <span class="flex" style={{ color: `hsl(${mini.hue} 80% 76%)` }}>{icon(playing ? GLYPH.pause : GLYPH.play, 'size-2.5 sm:size-4', true)}</span>
        <span class="hidden lg:flex">{icon(GLYPH.next, 'size-3 text-white/80', true)}</span>
      </div>
    </div>
  );

  const sheet = 'absolute inset-x-0 bottom-0 z-20 rounded-t-[1rem] border-t border-white/10 bg-[#1c1c1e]/95 px-1.5 pb-2 pt-1.5 backdrop-blur transition-transform duration-300 ease-[cubic-bezier(.33,1,.68,1)] sm:rounded-t-[1.4rem] sm:px-2.5 sm:pb-3 sm:pt-2';
  const up = (on: boolean) => (on ? 'translate-y-0' : 'translate-y-[105%]');
  const trackCard = (i: number) => (
    <div class="mt-1.5 flex items-center gap-1.5 rounded-lg bg-white/[0.06] p-1 sm:mt-2 sm:gap-2 sm:p-1.5">
      {badge(SONGS[i].f, 'w-[1.15rem] text-[0.28rem] sm:w-7 sm:text-[0.4rem]')}
      {songBars(i)}
    </div>
  );
  const option = (glyph: string, title: string, sub: string, lit = false, tinted = false, short = title) => (
    <li class="flex items-center gap-1.5 rounded-lg px-1 py-1 transition-colors duration-200 sm:gap-2.5 sm:px-1.5"
      style={lit ? { background: `${ACCENT}40` } : undefined}>
      <span class="flex flex-none" style={{ color: tinted ? ACCENT : 'rgba(255,255,255,.75)' }}>{icon(glyph, 'size-2.5 sm:size-3.5')}</span>
      <span class="min-w-0 flex-1 leading-tight">
        <span class="block truncate text-[0.45rem] font-semibold sm:text-[0.62rem]"><span class="sm:hidden">{short}</span><span class="hidden sm:inline">{title}</span></span>
        {sub && <span class="hidden truncate text-[0.48rem] text-[#8e8e93] sm:block">{sub}</span>}
      </span>
    </li>
  );
  const picked = lastSong.current.sheet;
  const greySheet = (
    <div class={`${sheet} ${up(greyUp)}`}>
      {sheetHandle}
      {trackCard(picked)}
      <ul class="mt-1">
        {option(GLYPH.cloudDown, place, 'Not on this phone yet.')}
        {option(GLYPH.play, 'Play', `Streams it from ${place}`, playLit, true)}
        {option(GLYPH.playNext, 'Play next', '')}
        {option(GLYPH.phone, 'Keep on this phone', `${SONGS[picked].f} · 32 MB · Comes now`, keepLit, false, 'Keep')}
      </ul>
    </div>
  );
  const sendMenu = (
    <div class={`${sheet} ${up(is('leave') && within(0.08, 0.18))}`}>
      {sheetHandle}
      {trackCard(SENT)}
      <ul class="mt-1">
        {option(GLYPH.playNext, 'Play next', '')}
        {option(GLYPH.computer, 'Send to computer', '', is('leave') && within(0.12, 0.18), true, 'Send')}
        {option(GLYPH.library, 'Add to playlist', '')}
      </ul>
    </div>
  );

  // Now Playing fades in and rises a little over the art's own colour.
  const art = SONGS[lastSong.current.np];
  const played = is('server') ? clamp((p - 0.74) / 0.26) : clamp((p - 0.3) / 0.7);
  const nowPlaying = (
    <div class={`absolute inset-0 z-10 px-1.5 pb-2 pt-5 transition-all duration-300 ease-[cubic-bezier(.33,1,.68,1)] sm:px-3.5 sm:pt-7 ${np ? 'translate-y-0 opacity-100' : 'translate-y-[8%] opacity-0'}`}
      style={{ background: `radial-gradient(130% 65% at 50% 25%, hsl(${art.hue} 55% 24%), transparent 75%), #000` }}>
      {sheetHandle}
      <div class="mt-1.5 flex items-center justify-between">
        {icon(GLYPH.down, 'size-2.5 text-white/70 sm:size-3.5')}
        {icon('M2 4h9M2 8h9M2 12h6', 'size-2.5 text-white/70 sm:size-3.5')}
      </div>
      <div class="mx-auto mt-2 aspect-square w-[88%] max-w-44 rounded-lg sm:mt-4 sm:w-full sm:rounded-[1.1rem]" style={{ ...cover(art.hue), boxShadow: '0 14px 32px rgb(0 0 0 / .55)' }} />
      <div class="mx-auto mt-2 w-3/5 space-y-1.5 sm:mt-4">{bar(100, 'bg-white/90')}<span class="mx-auto block w-3/4">{bar(100)}</span></div>
      <div class="relative mt-2.5 h-0.5 rounded-full bg-white/15 sm:mt-4 sm:h-1">
        <span class="absolute inset-y-0 left-0 rounded-full bg-white/70" style={{ width: `${3 + played * 30}%` }} />
        <span class="absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white sm:size-2.5" style={{ left: `${3 + played * 30}%` }} />
      </div>
      <p class="mt-1 hidden justify-between text-[0.45rem] tabular-nums text-white/50 sm:flex"><span>0:{String(Math.floor(3 + played * 40)).padStart(2, '0')}</span><span>{art.time}</span></p>
      <div class="mt-2 flex items-center justify-center gap-1.5 sm:gap-3 lg:gap-6">
        {icon(GLYPH.prev, 'size-3 text-white sm:size-4', true)}
        <span class="grid size-7 flex-none place-items-center rounded-full bg-white/20 sm:size-11">{icon(GLYPH.pause, 'size-3 text-white sm:size-4', true)}</span>
        {icon(GLYPH.next, 'size-3 text-white sm:size-4', true)}
      </div>
      <div class="mt-2.5 flex items-center justify-between sm:mt-4">
        {icon(GLYPH.lyrics, 'size-2.5 text-white/60 sm:size-3.5')}
        <span class="flex items-center gap-0.5 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.06] px-1 py-0.5 text-[0.4rem] sm:gap-1 font-semibold sm:px-2 sm:text-[0.55rem]">
          {icon(GLYPH.cloudDown, 'size-2 sm:size-3')}{art.f}<span class="hidden lg:inline">· {is('server') ? 'Server' : 'Companion'}</span>
        </span>
        {icon(GLYPH.computer, 'size-2.5 text-white/60 sm:size-3.5')}
      </div>
    </div>
  );

  // The send is not a screen of its own: a glass card above the mini player, the bar along its bottom edge.
  const drift = (p * 9) % 1;
  const activity = (
    <div class={`absolute inset-x-1 bottom-[3.45rem] overflow-hidden rounded-xl border border-white/10 bg-[#2c2c2e] transition-all duration-200 sm:inset-x-2.5 sm:bottom-[6rem] sm:rounded-2xl ${sendUp ? 'translate-y-0 opacity-100' : 'translate-y-1/4 opacity-0'}`}>
      <div class="flex items-center gap-1 px-1.5 py-1 lg:gap-1.5 lg:px-2 lg:py-2">
        <span class="grid size-3.5 flex-none place-items-center overflow-hidden rounded lg:size-5 lg:rounded-md" style={{ background: `${ACCENT}22`, color: ACCENT }}>
          <span class="flex" style={arrived ? undefined : { transform: `translateY(${5 - drift * 10}px)`, opacity: Math.sin(drift * Math.PI) }}>
            {icon(arrived ? 'm3 8.5 3.500 3.500L13 4.500' : 'M8 13V3M4.500 6.500 8 3l3.500 3.500', 'size-2.5 lg:size-3')}
          </span>
        </span>
        <span class="size-1.5 flex-none rounded-full sm:hidden" style={{ background: path.c }} />
        <span class="hidden min-w-0 flex-1 leading-tight sm:block">
          <span class="block truncate text-[0.55rem] font-semibold">{arrived ? 'Sent' : 'Sending'}<span class="hidden lg:inline"> to Companion</span></span>
          <span class="flex items-center gap-1 text-[0.45rem] text-[#8e8e93]">
            <span class="size-1.5 flex-none rounded-full" style={{ background: path.c, transition: 'background .4s' }} />
            <span class="truncate">{path.word}</span>
          </span>
        </span>
        <span class="ml-auto text-[0.45rem] font-semibold tabular-nums sm:text-[0.55rem]" style={{ color: ACCENT }}>{Math.floor(sent * 100)}%</span>
        <span class="hidden lg:flex">{icon(GLYPH.close, 'size-2.5 text-[#8e8e93]')}</span>
      </div>
      <span class="block h-0.5" style={{ width: `${sent * 100}%`, background: ACCENT }} />
    </div>
  );

  // One field of the edited song. A changed field is ringed; a field being typed into shows a cursor.
  const field = (name: string, value: string, changed: boolean, cursor: boolean) => (
    <span class="block min-w-0 rounded-md border px-1.5 py-0.5 transition-colors duration-300 sm:rounded-[10px] sm:px-2 sm:py-1"
      style={{ borderColor: changed || cursor ? ACCENT : '#38383a', background: changed ? `${ACCENT}1f` : '#2c2c2e' }}>
      <span class="block text-[0.38rem] text-[#8e8e93] sm:text-[0.48rem]">{name}</span>
      <span class="flex h-[1.2em] items-center text-[0.5rem] font-semibold sm:text-[0.65rem]">
        <span class="truncate">{value}</span>{cursor && <span class="ml-px h-3 w-px animate-pulse" style={{ background: ACCENT }} />}
      </span>
    </span>
  );
  const phoneTyping = editing && within(0.16, 0.44), macTyping = editing && within(0.1, 0.32);
  const phoneGenre = !editing ? 'Trip hop' : p < 0.2 ? 'Electronic' : genre;
  const phoneYear = !editing || merged ? '1998' : '1997';
  const saveTap = (on: boolean) => ({ background: ACCENT, color: ON_ACCENT, transform: on ? 'scale(.9)' : undefined });
  const editSheet = (
    <div class={`${sheet} h-[88%] ${up(editing && p > 0.04)}`}>
      {sheetHandle}
      <div class="mt-1.5 flex items-center gap-1.5 sm:mt-2">
        {icon(GLYPH.close, 'size-2.5 text-white/70 sm:size-3')}
        <span class="min-w-0 flex-1 text-[0.55rem] font-semibold sm:text-[0.75rem]">Edit</span>
        <span class="rounded-full px-1.5 py-0.5 text-[0.45rem] font-semibold transition-transform duration-150 sm:px-2.5 sm:py-1 sm:text-[0.6rem]"
          style={saveTap(editing && within(0.44, 0.5))}>{editing && p > 0.48 ? 'Saved' : 'Save'}</span>
      </div>
      {trackCard(EDITED)}
      <div class="mt-2 space-y-1.5">
        {field('Genre', phoneGenre, !editing || p > 0.42, phoneTyping)}
        {field('Year', phoneYear, editing && merged, false)}
      </div>
    </div>
  );

  const phone = (
    <div class="mx-auto w-full max-w-[14rem] rounded-[1.2rem] border-[1.5px] border-ink bg-ink p-1 shadow-sm sm:rounded-[2.2rem] sm:p-2">
      <div class="relative h-[17rem] overflow-hidden rounded-[1rem] bg-black pt-5 text-white sm:h-[27rem] sm:rounded-[1.7rem] sm:pt-7">
        <div class="absolute left-1/2 top-2 z-30 h-1 w-8 -translate-x-1/2 rounded-full bg-white/30 sm:h-1.5 sm:w-14" />
        {library}
        {activity}
        {miniPlayer}
        {tabs('Library', 'hidden lg:inline', 'inset-x-1 bottom-0.5 sm:inset-x-2.5 sm:bottom-2')}
        {nowPlaying}
        <div class={`absolute inset-0 z-[15] bg-black transition-opacity duration-300 ${greyUp || (is('leave') && within(0.08, 0.18)) || (editing && p > 0.04) ? 'opacity-55' : 'pointer-events-none opacity-0'}`} />
        {greySheet}
        {sendMenu}
        {editSheet}
      </div>
    </div>
  );

  // ── Companion ──
  // The header chip says how the phone is reached, and what is moving; its icon pulses while something does.
  const glow = receiving ? 0.5 + 0.5 * Math.sin(p * 40) : 0;
  const routeIcon = path === PATHS.wifi ? (
    <svg viewBox="0 0 16 16" class="size-2 sm:size-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
      <path d="M2 6.500a8.500 8.500 0 0 1 12 0" opacity={receiving ? 0.3 + 0.7 * glow : 1} />
      <path d="M4.800 9.500a4.500 4.500 0 0 1 6.400 0" opacity={receiving ? 1 - 0.7 * glow : 1} />
      <path d="M8 12.500h.01" />
    </svg>
  ) : icon(path === PATHS.direct ? 'M8 14.500a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM1.500 8h13M8 1.500c2.200 2.200 2.200 10.800 0 13M8 1.500c-2.200 2.200-2.200 10.800 0 13' : GLYPH.server, 'size-2 sm:size-3');
  const chip = (
    <span class="flex min-w-0 items-center gap-1 rounded-full border border-white/10 bg-[#1c1c1e] py-px pl-px pr-1.5 sm:gap-1.5 sm:py-0.5 sm:pl-0.5 sm:pr-2.5">
      <span class="grid size-3.5 flex-none place-items-center rounded-full transition-colors duration-500 sm:size-5"
        style={{ background: `${path.c}29`, color: path.c, boxShadow: receiving && path !== PATHS.wifi ? `0 0 0 ${glow * 4}px ${path.c}33` : undefined }}>{routeIcon}</span>
      <span class="min-w-0 leading-tight">
        <span class="block text-[0.4rem] font-semibold sm:text-[0.55rem]">Phone</span>
        <span class="hidden truncate text-[0.45rem] text-[#8e8e93] sm:block">
          {receiving ? 'Receiving 1 song' : path === PATHS.wifi ? 'Live · Wi-Fi' : path === PATHS.direct ? 'Live · Remote · direct' : 'Live · Remote · relayed'}
        </span>
      </span>
    </span>
  );
  const tab = editing ? 'Tools' : 'Library';
  const header = (
    <div class="flex items-center gap-1 px-1.5 sm:gap-2 sm:px-3">
      <span class="flex size-3.5 flex-none items-center justify-center gap-px rounded-[4px] sm:size-6 sm:rounded-lg" style={{ background: ACCENT }}>
        {[5, 9, 7, 4].map((h) => <span key={h} class="w-px rounded-full bg-[#111] sm:w-0.5" style={{ height: `${h * 9}%` }} />)}
      </span>
      <span class="text-[0.55rem] font-bold tracking-tight sm:text-sm">{editing ? 'Metadata' : 'Library'}</span>
      {chip}
      <span class="ml-auto hidden items-center gap-px text-[0.5rem] lg:flex">
        {['Home', 'Library', 'Hub', 'Tools', 'Sound'].map((l) => (
          <span key={l} class={`rounded-full px-1.5 py-1 transition-colors duration-150 ${l === tab ? 'font-semibold' : 'text-[#8e8e93]'}`}
            style={l === tab ? { background: `${ACCENT}1f`, boxShadow: `inset 0 0 0 1px ${ACCENT}6b` } : undefined}>{l}</span>
        ))}
      </span>
    </div>
  );
  const subTabs = (items: string[]) => (
    <p class="mx-3 mt-2 hidden rounded-full border border-white/10 bg-[#1c1c1e] p-0.5 text-center text-[0.48rem] sm:flex">
      {items.map((l, i) => <span key={l} class={`flex-1 rounded-full py-0.5 ${i ? 'text-[#8e8e93]' : 'font-semibold'}`} style={i ? undefined : { background: `${ACCENT}38` }}>{l}</span>)}
    </p>
  );

  // Tracks, with a Where chip for each device that holds the file.
  const where = (key: string, glyph: string, format?: string) => (
    <span key={key} class="fade-in flex items-center gap-0.5 rounded-[5px] border border-white/20 px-0.5 text-[0.4rem] font-semibold leading-[1.6] sm:px-1 sm:text-[0.45rem]">
      {icon(glyph, 'size-1.5 text-[#8e8e93] sm:size-2')}{format && <span class="hidden md:inline">{format}</span>}
    </span>
  );
  const cols = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1 sm:grid-cols-[0.8rem_minmax(0,1.4fr)_minmax(0,1fr)_auto] sm:gap-2 md:grid-cols-[0.8rem_minmax(0,1.4fr)_minmax(0,1fr)_6.6rem_1.6rem]';
  const table = (
    <>
      {subTabs(['Tracks', 'Genres', 'Albums', 'Artists', 'Playlists'])}
      <p class={`${cols} mx-1 mt-2 hidden border-b border-white/10 px-1 pb-1 text-[0.42rem] font-semibold uppercase tracking-wider text-[#8e8e93] sm:mx-2 sm:!grid`}>
        <span>#</span><span>Title</span><span>Artist</span><span>Where</span><span class="hidden md:block">Time</span>
      </p>
      <ul class="mx-1 mt-1.5 space-y-px sm:mx-2 sm:mt-0.5">
        {SONGS.map((s, i) => {
          const here = onMac(i);
          const arriving = receiving && i === SENT;
          const lit = i === sweep || (streaming && i === STREAMED) || (is('leave') && i === SENT && sendUp);
          return (
            <li key={i} class={`${cols} relative h-[1.05rem] rounded px-1 transition-colors duration-300 sm:h-[1.75rem] sm:rounded-md`} style={lit ? { background: `${ACCENT}26` } : undefined}>
              {arriving && <span class="absolute inset-y-0 left-0 rounded sm:rounded-md" style={{ width: `${sent * 100}%`, background: `${ACCENT}38` }} />}
              <span class="hidden text-right text-[0.45rem] tabular-nums text-[#8e8e93] sm:block">{i + 1}</span>
              <span class={`relative flex min-w-0 items-center gap-1 transition-opacity duration-500 sm:gap-2 ${here ? '' : 'opacity-50'}`}>
                <span class="size-3 flex-none rounded-[3px] sm:size-5 sm:rounded" style={cover(s.hue)} />
                {songBars(i)}
              </span>
              <span class={`hidden sm:block ${here ? '' : 'opacity-50'}`}>{bar(s.w[1] + 20, 'bg-white/30', 'h-1')}</span>
              <span class="relative flex justify-self-start gap-0.5">
                {onPhone(i) && where('phone', GLYPH.phone, s.f)}
                {here && where('mac', GLYPH.computer, s.f)}
                {is('server') && filled * SONGS.length > i && where('server', GLYPH.server)}
              </span>
              <span class="hidden text-right text-[0.45rem] tabular-nums text-[#8e8e93] md:block">{s.time}</span>
            </li>
          );
        })}
      </ul>
    </>
  );

  // Tools → Metadata: the albums on the left, the editor card that stays beside them.
  const macYear = p < 0.14 ? '1997' : year;
  const editor = (
    <>
      {subTabs(['Metadata', 'To review', 'Jarvis', 'Transfers', 'Updates'])}
      <div class="mt-1.5 grid grid-cols-[minmax(0,1fr)_55%] gap-1.5 px-1 sm:mt-2 sm:grid-cols-[minmax(0,1fr)_48%] sm:gap-2 sm:px-2">
        <ul class="space-y-px">
          {SONGS.map((s, i) => {
            const on = i === EDITED;
            return (
              <li key={i} class="flex h-[1.05rem] items-center gap-1 rounded px-1 sm:h-[1.75rem] sm:gap-1.5 sm:rounded-md"
                style={on ? { background: `${ACCENT}1f`, boxShadow: `inset 2px 0 0 ${ACCENT}` } : undefined}>
                <span class="size-3 flex-none rounded-[3px] sm:size-5 sm:rounded" style={cover(s.hue)} />
                {songBars(i)}
                <span class="hidden w-12 text-[0.45rem] text-[#8e8e93] md:block">{on ? (merged ? 'Trip hop' : 'Electronic') : bar(70, 'bg-white/20', 'h-1')}</span>
                <span class="hidden w-5 text-[0.45rem] tabular-nums text-[#8e8e93] md:block">{on ? (p > 0.36 ? '1998' : '1997') : bar(80, 'bg-white/20', 'h-1')}</span>
              </li>
            );
          })}
        </ul>
        <div class="self-start rounded-lg border border-white/10 bg-[#1c1c1e] p-1.5 sm:rounded-2xl sm:p-2.5">
          <div class="flex items-center gap-1.5 sm:gap-2">
            <span class="size-5 flex-none rounded sm:size-11 sm:rounded-lg" style={cover(SONGS[EDITED].hue)} />
            {songBars(EDITED)}
          </div>
          <div class="mt-1.5 space-y-1 sm:mt-2 sm:space-y-1.5">
            {['Title', 'Artist', 'Album'].map((n, k) => (
              <span key={n} class="hidden rounded-[10px] border border-[#38383a] bg-[#2c2c2e] px-2 py-1 sm:block">
                <span class="block text-[0.48rem] text-[#8e8e93]">{n}</span><span class="block py-1">{bar([72, 46, 60][k], 'bg-white/70', 'h-1')}</span>
              </span>
            ))}
            <div class="grid gap-1 sm:grid-cols-2 sm:gap-1.5">
              {field('Genre', merged ? 'Trip hop' : 'Electronic', merged, false)}
              {field('Year', macYear, p > 0.3, macTyping)}
            </div>
            <p class="ml-auto w-fit rounded-full px-1.5 py-0.5 text-[0.45rem] font-semibold transition-transform duration-150 sm:px-2.5 sm:py-1 sm:text-[0.55rem]"
              style={saveTap(within(0.32, 0.38))}>{p > 0.36 ? 'Saved' : 'Save'}</p>
          </div>
        </div>
      </div>
    </>
  );

  // The floating player: auto-play's switch, the transport with its scrubber, then the labelled buttons.
  const player = (
    <div class="absolute inset-x-1.5 bottom-1.5 flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#1c1c1e] p-1 sm:inset-x-3 sm:bottom-2.5 sm:gap-3 sm:rounded-[1.1rem] sm:p-1.5">
      <span class="size-5 flex-none rounded opacity-75 sm:size-9 sm:rounded-lg" style={cover(SONGS[RESTING].hue)} />
      <span class="flex w-[22%]">{songBars(RESTING)}</span>
      <span class="flex min-w-0 flex-1 flex-col items-center gap-1">
        <span class="flex items-center gap-2 sm:gap-2.5">
          <span class="hidden items-center rounded-full bg-white/10 p-px md:flex">
            <span class="grid size-3.5 place-items-center">{icon(GLYPH.shuffle, 'size-2 text-[#8e8e93]')}</span>
            <span class="grid size-3.5 place-items-center rounded-full" style={{ background: ACCENT, color: ON_ACCENT }}>{icon(GLYPH.sparkle, 'size-2', true)}</span>
          </span>
          {icon(GLYPH.prev, 'size-2 text-white sm:size-2.5', true)}
          <span class="grid size-3.5 flex-none place-items-center rounded-full bg-white sm:size-6">{icon(GLYPH.play, 'size-2 text-black sm:size-2.5', true)}</span>
          {icon(GLYPH.next, 'size-2 text-white sm:size-2.5', true)}
          <span class="hidden md:flex" style={{ color: ACCENT }}>{icon(GLYPH.repeat, 'size-2.5')}</span>
        </span>
        <span class="block h-0.5 w-full overflow-hidden rounded-full bg-white/15"><span class="block h-full w-[35%] bg-white/60" /></span>
      </span>
      <span class="hidden items-center gap-2 pr-1 text-[0.36rem] font-semibold uppercase tracking-wider text-[#8e8e93] lg:flex">
        {([['Lyrics', GLYPH.lyrics], ['Quality', 'M2 12V9M6 12V5M10 12V7M14 12V3'], ['Phone', GLYPH.phone]] as const).map(([l, g]) => (
          <span key={l} class="flex flex-col items-center gap-0.5">{icon(g, 'size-2.5')}{l}</span>
        ))}
      </span>
    </div>
  );
  const mac = (
    <div class="mx-auto w-full max-w-[32rem]">
      <div class="relative">
        <span class={`absolute inset-x-0 bottom-8 flex justify-center text-ink-3 transition-opacity duration-700 ${shut ? 'opacity-100 delay-700' : 'opacity-0'}`}>
          {icon('M13 10.2A5.6 5.6 0 0 1 6 2.6a5.8 5.8 0 1 0 7 7.6Z', 'size-6 sm:size-9', true)}
        </span>
        <div class="rounded-t-lg border-[1.5px] border-ink bg-ink p-1 transition-transform duration-1000 sm:rounded-t-2xl sm:p-2"
          style={{ transformOrigin: '50% 100%', transform: shut ? 'scaleY(.022)' : 'none' }}>
          <div class={`relative h-[13rem] overflow-hidden rounded-[4px] bg-black pt-1.5 text-white transition-opacity duration-700 sm:h-[27rem] sm:rounded-lg sm:pt-2.5 ${shut ? 'opacity-0' : ''}`}>
            {header}
            <div key={tab} class="fade-in">{editing ? editor : table}</div>
            {player}
          </div>
        </div>
      </div>
      <div class="-mx-1 h-2 rounded-b-xl border border-t-0 border-rule bg-gradient-to-b from-paper-2 to-rule sm:-mx-4 sm:h-3">
        <span class="mx-auto block h-1 w-[14%] rounded-b-md bg-rule" />
      </div>
    </div>
  );
  // ── Server: a headless rack. No screen: status lights, vents, and a disk bar per unit. ──
  const busy = syncing || (fromServer && !still.current);
  const server = (
    <svg viewBox="0 0 100 150" class="mx-auto block w-full max-w-[10rem]">
      {[0, 1, 2].map((u) => {
        const y = 3 + u * 46;
        const disk = is('server') ? clamp(filled * 3 - u) : 1;
        const blink = (k: number) => (busy && Math.sin(p * 260 + u * 2.1 + k * 1.7) > 0 ? ACCENT : 'rgba(255,255,255,.18)');
        return (
          <g key={u}>
            <rect x="2" y={y} width="96" height="42" rx="8" fill="#07090b" stroke="var(--color-ink)" stroke-width="3" />
            <circle cx="15" cy={y + 14} r="3" fill="#30D158" />
            <circle cx="25" cy={y + 14} r="3" fill={blink(0)} />
            <circle cx="35" cy={y + 14} r="3" fill={blink(1)} />
            {[0, 1, 2, 3, 4, 5, 6].map((k) => <rect key={k} x={49 + k * 6} y={y + 9} width="2.5" height="10" rx="1.2" fill="rgba(255,255,255,.22)" />)}
            <rect x="12" y={y + 28} width="76" height="5" rx="2.5" fill="rgba(255,255,255,.12)" />
            <rect x="12" y={y + 28} width={76 * disk * [0.82, 0.64, 0.46][u]} height="5" rx="2.5" fill={ACCENT} />
          </g>
        );
      })}
      <path d="M16 141v7M84 141v7" stroke="var(--color-ink)" stroke-width="5" stroke-linecap="round" />
    </svg>
  );

  // ── The links ──
  const fr = [3.4, 7.6 - 1.8 * j, 2.8 * j], total = fr[0] + fr[1] + fr[2];
  const X = { phone: (fr[0] / 2 / total) * 100, mac: ((fr[0] + fr[1] / 2) / total) * 100, server: ((fr[0] + fr[1] + fr[2] / 2) / total) * 100 };
  const template = { gridTemplateColumns: fr.map((c) => `minmax(0,${c}fr)`).join(' ') };

  type Link = { a: number; b: number; c: string; dash?: string };
  type Mark = { xy: Pt; key: string; c?: string; chip?: string[]; art?: number };
  let link: Link | null = null, marks: Mark[] = [], label: { x: number; c: string; text: string; short: string } | null = null;
  const dots = (a: number, b: number, c: string) => [0, 1, 2].map((k) => ({ xy: along(a, b, (p * 6 + k / 3) % 1), c, key: `d${k}` }));
  const near = (X.phone + X.mac) / 2;
  const lane = (xy: Pt, dy: number): Pt => [xy[0], xy[1] + dy * clamp((xy[1] - 8) / (RAIL - 8))];
  if (streaming) {
    link = { a: X.mac, b: X.phone, ...PATHS.wifi };
    marks = dots(X.mac, X.phone, PATHS.wifi.c);
    label = { x: near, c: PATHS.wifi.c, text: 'Wi-Fi · stream', short: 'Wi-Fi' };
  } else if (sendUp) {
    link = { a: X.phone, b: X.mac, ...path };
    if (sent > 0 && !arrived) marks = [0, 1].map((k) => ({ xy: along(X.phone, X.mac, (p * 4.5 + k / 2) % 1), art: SONGS[SENT].hue, key: `a${k}` }));
    label = { x: near, c: path.c, text: `${path.word} · ${path.ms}`, short: hop };
  } else if (travel > 0) {
    link = { a: X.phone, b: X.mac, c: 'var(--color-accent)' };
    if (!merged) marks = [
      { xy: lane(along(X.mac, X.phone, travel), -11), chip: ['year ', '1998'], key: 'y' },
      { xy: lane(along(X.phone, X.mac, travel), 11), chip: ['genre ', 'Trip hop'], key: 'g' },
    ];
    else label = { x: near, c: 'var(--color-accent)', text: 'merged, field by field', short: 'merged' };
  } else if (syncing) {
    link = { a: X.mac, b: X.server, c: 'var(--color-accent)' };
    marks = dots(X.mac, X.server, 'var(--color-accent)');
    label = { x: (X.mac + X.server) / 2, c: 'var(--color-accent)', text: 'catalogue', short: 'sync' };
  } else if (fromServer) {
    link = { a: X.server, b: X.phone, ...PATHS.direct };
    marks = dots(X.server, X.phone, PATHS.direct.c);
    label = { x: near, c: PATHS.direct.c, text: `${PATHS.direct.word} · stream`, short: 'direct' };
  }

  const name = (title: string, sub: string) => (
    <p class="min-w-0 text-center leading-tight">
      <span class="block text-xs font-medium text-ink sm:text-sm">{title}</span>
      <span class="block whitespace-nowrap font-mono text-[0.55rem] text-ink-3 sm:text-xs">{sub}</span>
    </p>
  );

  return (
    <div ref={root} class="card tile no-spot overflow-hidden p-3 sm:p-6 md:p-10">
      <div aria-hidden="true">
        <div class="grid items-end" style={template}>
          <div class="min-w-0 px-1 sm:px-3">{phone}</div>
          <div class="min-w-0 px-1 sm:px-5">{mac}</div>
          <div class="min-w-0 overflow-hidden" style={{ opacity: j }}><div class="px-1 sm:px-3" style={{ transform: `translateX(${(1 - j) * 40}px)` }}>{server}</div></div>
        </div>
        <div class="mt-2 grid" style={template}>
          {name('Phone', away ? 'away' : 'at home')}
          {name('Companion', shut ? 'asleep' : 'Mac or Linux')}
          <div class="min-w-0 overflow-hidden" style={{ opacity: j }}>{name('Server', 'always on')}</div>
        </div>

        <div class="relative mt-1.5 h-12">
          <svg viewBox={`0 0 100 ${RAIL * 2}`} preserveAspectRatio="none" class="absolute inset-x-0 top-0 h-[60px] w-full overflow-visible" fill="none">
            <path d={route(X.phone, X.mac)} stroke="var(--color-rule)" stroke-width="1.5" vector-effect="non-scaling-stroke" />
            {j > 0.02 && <path d={route(X.mac, X.server)} stroke="var(--color-rule)" stroke-width="1.5" vector-effect="non-scaling-stroke" opacity={j} />}
            {link && (
              <path d={route(link.a, link.b)} stroke={link.c} stroke-width="2.5" stroke-linecap="round" vector-effect="non-scaling-stroke"
                stroke-dasharray={link.dash?.split(' ').map((n) => Number(n) * 2).join(' ')} />
            )}
          </svg>
          {marks.map((m) => m.chip ? (
            <span key={m.key} class="absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[0.5rem] font-semibold sm:px-2 sm:text-[0.65rem]"
              style={{ left: `${m.xy[0]}%`, top: `${m.xy[1]}px`, background: ACCENT, color: ON_ACCENT }}><span class="hidden sm:inline">{m.chip[0]}</span>{m.chip[1]}</span>
          ) : m.art !== undefined ? (
            <span key={m.key} class="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded sm:size-5" style={{ left: `${m.xy[0]}%`, top: `${m.xy[1]}px`, ...cover(m.art) }} />
          ) : (
            <span key={m.key} class="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${m.xy[0]}%`, top: `${m.xy[1]}px`, background: m.c }} />
          ))}
          {label && (
            <span class="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border bg-paper px-2 py-0.5 font-mono text-[0.55rem] text-ink-2 sm:text-xs"
              style={{ left: `${label.x}%`, top: `${RAIL}px`, borderColor: label.c }}>
              <span class="size-1.5 rounded-full" style={{ background: label.c }} />
              <span class="hidden sm:inline">{label.text}</span><span class="sm:hidden">{label.short}</span>
            </span>
          )}
        </div>
      </div>

      <div class="mt-6 flex flex-wrap items-center gap-3">
        <span class="demo-tag">Illustration</span>
        {held && <button type="button" class="pill cursor-pointer" onClick={resume}>Play all</button>}
      </div>
      <ol class="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-5">
        {BEATS.map((b, i) => (
          <li key={b.id} class="last:col-span-2 sm:last:col-span-1">
            <button type="button" class="group block h-full w-full text-left" aria-current={i === beat} onClick={() => pick(i)}>
              <span class="block h-0.5 overflow-hidden rounded-full bg-rule">
                <span class="block h-full bg-accent" style={{ width: i === beat ? `${at * 100}%` : '0%' }} />
              </span>
              <span class={`mt-2 block font-serif text-lg leading-tight tracking-tight transition-colors duration-500 md:text-2xl ${i === beat ? 'text-ink' : 'text-ink-3/60 group-hover:text-ink-3'}`}>{b.line}</span>
            </button>
          </li>
        ))}
      </ol>
      <p key={id} class="swap mt-4 min-h-[5em] max-w-3xl text-sm leading-relaxed text-ink-2 sm:min-h-[3.5em] md:text-base">{BEATS[beat].sub}</p>
    </div>
  );
}
