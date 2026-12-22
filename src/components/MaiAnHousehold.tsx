import { useEffect, useRef, useState } from 'preact/hooks';
import { CYAN, NOTE, PATHS, bar, clamp, cover, icon, levels, sheetHandle, tabs } from './maiAnKit';

// The household, in the phone reel's look: a phone and a Companion holding one catalogue, the link between them
// underneath, and in the last beat an optional server. Five beats: one catalogue; a grey song streaming; a send that
// stays up while the phone leaves home; two edits to one song merging field by field; a server joining, so the music
// still plays with the laptop shut. Clicking a beat plays it once and holds. Songs are shapes, not names.
// An illustration of the behaviour, not live data.
const SONGS = [
  { hue: 150, w: [72, 44], phone: true, mac: true },
  { hue: 210, w: [58, 36], phone: false, mac: true },
  { hue: 330, w: [80, 50], phone: true, mac: false },
  { hue: 30, w: [64, 40], phone: false, mac: true },
  { hue: 265, w: [52, 30], phone: true, mac: true },
  { hue: 180, w: [68, 46], phone: false, mac: true },
  { hue: 350, w: [60, 34], phone: true, mac: true },
  { hue: 55, w: [76, 42], phone: false, mac: true },
];
const EDITED = 0, FAR = 1, SENT = 2, STREAMED = 3; // FAR streams from the server once the laptop is shut

// `still` is the frame shown for reduced motion: the moment that says most about the beat.
const BEATS = [
  { id: 'same', ms: 6000, still: 1, line: 'One catalogue', sub: 'The phone and the computer hold the same SQLite catalogue: every song, playlist and play. A file that lives only on the other one shows grey.' },
  { id: 'stream', ms: 8000, still: 0.5, line: 'Stream what’s grey', sub: 'Play it and it streams from the computer that holds it, in its original quality. Keep on this device makes it a real file on the phone.' },
  { id: 'leave', ms: 9000, still: 0.55, line: 'Leave the house', sub: 'A send starts on Wi-Fi. Walk out and the same session moves to a direct route across the internet, or through a relay, and carries on.' },
  { id: 'edit', ms: 9500, still: 1, line: 'Edit anywhere', sub: 'Change the year on the computer and the genre on the phone. Edits merge field by field, newest wins, so both survive on each.' },
  { id: 'server', ms: 11500, still: 0.9, line: 'Add a server', sub: 'Optional, headless and always on. It takes the same catalogue, holds your library and keeps serving it with the laptop shut. It never plays anything itself.' },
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

  // Stream: tap the grey song, Now Playing rises, then Keep on this device.
  const tapStream = is('stream') && p > 0.08 && p < 0.2;
  const kept = is('stream') && p >= 0.76;
  // Server: joins, takes the catalogue, the laptop shuts, and the phone plays from the server.
  const syncing = is('server') && p > 0.12 && p < 0.4;
  const filled = is('server') ? clamp((p - 0.12) / 0.28) : 0;
  const shut = is('server') && p > 0.46;
  const tapFar = is('server') && p > 0.6 && p < 0.7;
  const fromServer = is('server') && p >= 0.7;
  const np = (is('stream') && p >= 0.2) || fromServer; // Now Playing is up
  const song = useRef(STREAMED); // the sheet keeps its song while it slides away
  if (np || tapStream || tapFar) song.current = is('server') ? FAR : STREAMED;
  const playingNow = np ? song.current : -1;
  // Leave: one send, one progress bar, three paths.
  const away = (is('leave') && p >= 0.34) || (is('server') && p >= 0.5);
  const path = !(is('leave') && p >= 0.34) ? PATHS.wifi : p < 0.66 ? PATHS.direct : PATHS.relay;
  const hop = path === PATHS.wifi ? 'Wi-Fi' : path === PATHS.direct ? 'direct' : 'relay'; // the path's name on small screens
  const sent = is('leave') ? clamp((p - 0.08) / 0.82) : 0;
  const arrived = is('leave') && sent >= 1;
  // Edit: the Companion types a year, the phone types a genre, then the two changes cross.
  const year = typed('1998', (p - 0.14) / 0.14), genre = typed('Trip hop', (p - 0.2) / 0.22);
  const travel = is('edit') ? clamp((p - 0.52) / 0.2) : 0;
  const merged = travel >= 1;

  const onPhone = (i: number) => SONGS[i].phone || (i === STREAMED && kept);
  const onMac = (i: number) => SONGS[i].mac || (i === SENT && arrived);
  const count = (f: (i: number) => boolean) => SONGS.filter((_, i) => f(i)).length;
  const sweep = is('same') ? Math.floor(p * 11) - 1 : -1; // the same song lights on both screens at once

  // ── Phone ──
  const rows = (
    <ul class="mt-2 space-y-1 px-1.5 sm:space-y-1.5 sm:px-3">
      {SONGS.map((s, i) => {
        const here = onPhone(i), playing = i === playingNow;
        const touch = (tapStream && i === STREAMED) || (tapFar && i === FAR);
        const lit = touch || playing || i === sweep || (is('leave') && i === SENT) || (is('edit') && i === EDITED);
        return (
          <li key={i} class="relative flex items-center gap-1.5 rounded-md px-1 py-0.5 transition-colors duration-300 sm:gap-2"
            style={lit ? { background: `${CYAN}${touch ? '55' : '33'}` } : undefined}>
            <span class={`size-3.5 flex-none rounded-[3px] transition-all duration-500 sm:size-7 sm:rounded-md ${here || playing ? '' : 'opacity-40 grayscale'}`} style={cover(s.hue)} />
            <span class={`min-w-0 flex-1 space-y-1 transition-opacity duration-500 ${here || playing ? '' : 'opacity-40'}`}>{bar(s.w[0], 'bg-white/80', 'h-1')}{bar(s.w[1], 'bg-white/30', 'h-1')}</span>
            {playing ? levels(p, [3, 7, 5]) : here ? icon(NOTE, 'hidden size-3 text-white/40 sm:block', true)
              : <span class="hidden text-[0.5rem] text-white/45 sm:inline">away</span>}
            {touch && <span class="absolute right-4 size-6 animate-ping rounded-full" style={{ background: `${CYAN}88` }} />}
          </li>
        );
      })}
    </ul>
  );
  const library = (
    <>
      <p class="flex items-baseline gap-1.5 px-2 sm:px-3.5"><span class="text-[0.7rem] font-bold tracking-tight sm:text-xl">Library</span>
        <span class="hidden text-[0.55rem] text-white/50 sm:inline">{count(onPhone)} of {SONGS.length} here</span></p>
      <div class="mx-3.5 mt-2 hidden h-7 items-center gap-2 rounded-full border border-white/15 px-3 text-[0.6rem] text-white/45 sm:flex">
        {icon('M10.5 10.5 14 14M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0')}Search your library
      </div>
      {rows}
      <div class="hidden sm:block">{tabs('Library')}</div>
    </>
  );

  const sheet = 'absolute inset-x-0 bottom-0 rounded-t-[1rem] border-t border-white/12 px-2 pb-3 pt-2 transition-transform duration-700 sm:rounded-t-[1.6rem] sm:px-3.5 sm:pb-4';
  const s = SONGS[song.current];
  const played = is('server') ? clamp((p - 0.7) / 0.3) : clamp((p - 0.2) / 0.8);
  const nowPlaying = (
    <div class={`${sheet} h-[93%] ${np ? 'translate-y-0' : 'translate-y-[105%]'}`} style={{ background: `linear-gradient(180deg, hsl(${s.hue} 45% 14%), #050608 80%)` }}>
      {sheetHandle}
      <div class="mx-auto mt-3 aspect-square w-[86%] rounded-lg shadow-lg sm:mt-5 sm:w-44 sm:rounded-xl" style={cover(s.hue)} />
      <p class="mt-2 text-center text-[0.45rem] font-semibold uppercase leading-tight sm:mt-4 sm:text-[0.55rem] sm:tracking-wider" style={{ color: CYAN }}>
        <span class="hidden sm:inline">Streaming from </span>{is('server') ? 'Server' : 'Companion'}
      </p>
      <div class="mx-auto mt-1.5 w-3/5 space-y-1.5">{bar(100, 'bg-white/90')}<span class="mx-auto block w-3/4">{bar(100)}</span></div>
      <div class="relative mt-3 h-1 rounded-full bg-white/15 sm:mt-4">
        <span class="absolute inset-y-0 left-0 rounded-full bg-white/60" style={{ width: `${8 + played * 30}%` }} />
        <span class="absolute -top-1 size-3 -translate-x-1/2 rounded-full bg-white" style={{ left: `${8 + played * 30}%` }} />
      </div>
      <div class="mt-3 flex items-center justify-center gap-2 sm:mt-4 sm:gap-7">
        {icon('M12 3v10L5 8zM3 3h1.6v10H3z', 'size-3 sm:size-4 text-white', true)}
        <span class="grid size-7 flex-none place-items-center rounded-full bg-white/20 sm:size-12">{icon('M4 3h3v10H4zM9 3h3v10H9z', 'size-3 sm:size-4 text-white', true)}</span>
        {icon('M4 3v10l7-5zM11.4 3H13v10h-1.6z', 'size-3 sm:size-4 text-white', true)}
      </div>
      <p class="mx-auto mt-3 w-fit whitespace-nowrap rounded-full border px-2 py-1 text-[0.45rem] font-semibold transition-colors duration-300 sm:mt-4 sm:px-3 sm:text-[0.6rem]"
        style={{ borderColor: `${CYAN}55`, color: kept ? '#fff' : CYAN, background: is('stream') && p > 0.68 && p < 0.77 ? `${CYAN}66` : `${CYAN}14` }}>
        {is('server') ? <>Original<span class="hidden sm:inline"> quality</span></> : kept ? '✓ On this phone' : <>Keep<span class="hidden sm:inline"> on this device</span></>}
      </p>
    </div>
  );

  const sendUp = is('leave') && p > 0.03;
  const f = is('leave') ? sent : 1;
  const sendSheet = (
    <div class={`${sheet} bg-[#15181c] ${sendUp ? 'translate-y-0' : 'translate-y-[105%]'}`}>
      {sheetHandle}
      <p class="mt-2 text-[0.55rem] font-bold sm:text-[0.8rem]">{f >= 1 ? 'Sent' : 'Sending'}<span class="hidden sm:inline"> to Companion</span></p>
      <div class="mt-2 flex items-center gap-2">
        <span class="size-6 flex-none rounded sm:size-10 sm:rounded-md" style={cover(SONGS[SENT].hue)} />
        <span class="min-w-0 flex-1 space-y-1">{bar(SONGS[SENT].w[0], 'bg-white/80')}{bar(SONGS[SENT].w[1])}</span>
        <span class="hidden text-[0.65rem] font-semibold tabular-nums sm:inline" style={{ color: CYAN }}>{Math.floor(f * 100)}%</span>
      </div>
      <span class="mt-2 block h-1 overflow-hidden rounded-full bg-white/15"><span class="block h-full" style={{ width: `${f * 100}%`, background: CYAN }} /></span>
      <p class="mt-2 flex items-center gap-1.5 text-[0.45rem] text-white/70 sm:text-[0.55rem]">
        <span class="size-1.5 flex-none rounded-full" style={{ background: path.c, transition: 'background .4s' }} />
        <span class="truncate capitalize sm:hidden">{hop}</span>
        <span class="hidden truncate sm:inline">{path.word} · {path.ms}</span>
      </p>
    </div>
  );

  // One field of the edited song. A changed field is ringed; a field being typed into shows a cursor.
  const field = (name: string, value: string, changed: boolean, cursor: boolean) => (
    <span class="block rounded-md border px-1.5 py-1 transition-colors duration-300 sm:rounded-lg sm:px-2.5 sm:py-1.5"
      style={{ borderColor: changed || cursor ? CYAN : 'rgba(255,255,255,.14)', background: changed ? `${CYAN}1f` : 'rgba(255,255,255,.04)' }}>
      <span class="block text-[0.4rem] uppercase tracking-wider text-white/45 sm:text-[0.5rem]">{name}</span>
      <span class="flex h-[1.2em] items-center text-[0.55rem] font-semibold sm:text-[0.7rem]">
        <span class="truncate">{value}</span>{cursor && <span class="ml-px h-3 w-px animate-pulse" style={{ background: CYAN }} />}
      </span>
    </span>
  );
  const editing = is('edit');
  const phoneTyping = editing && p > 0.16 && p < 0.44, macTyping = editing && p > 0.1 && p < 0.32;
  const phoneGenre = !editing ? 'Trip hop' : p < 0.2 ? 'Electronic' : genre;
  const phoneYear = !editing || merged ? '1998' : '1997';
  const editSheet = (
    <div class={`${sheet} bg-[#15181c] ${editing && p > 0.04 ? 'translate-y-0' : 'translate-y-[105%]'}`}>
      {sheetHandle}
      <div class="mt-2 flex items-center gap-2">
        <span class="size-6 flex-none rounded sm:size-10 sm:rounded-md" style={cover(SONGS[EDITED].hue)} />
        <span class="min-w-0 flex-1 space-y-1">{bar(SONGS[EDITED].w[0], 'bg-white/80')}{bar(SONGS[EDITED].w[1])}</span>
      </div>
      <div class="mt-2 space-y-1.5">
        {field('Year', phoneYear, editing && merged, false)}
        {field('Genre', phoneGenre, !editing || p > 0.42, phoneTyping)}
      </div>
      <p class="mt-2 rounded-full py-1 text-center text-[0.5rem] font-semibold text-black transition-transform duration-150 sm:py-1.5 sm:text-[0.65rem]"
        style={{ background: CYAN, transform: editing && p > 0.44 && p < 0.5 ? 'scale(.94)' : undefined }}>{editing && p > 0.48 ? 'Saved' : 'Save'}</p>
    </div>
  );

  const phone = (
    <div class="mx-auto w-full max-w-[14rem] rounded-[1.2rem] border-[1.5px] border-ink bg-ink p-1 shadow-sm sm:rounded-[2.2rem] sm:p-2">
      <div class="relative h-[17rem] overflow-hidden rounded-[1rem] bg-black pt-5 text-white sm:h-[27rem] sm:rounded-[1.7rem] sm:pt-7">
        <div class="absolute left-1/2 top-2 z-20 h-1 w-8 -translate-x-1/2 rounded-full bg-white/30 sm:h-1.5 sm:w-14" />
        {library}
        {nowPlaying}
        {sendSheet}
        {editSheet}
      </div>
    </div>
  );

  // ── Companion ──
  const tab = is('leave') || editing ? 'Tools' : 'Library';
  const inspecting = editing && p > 0.03;
  const grid = (
    <ul class={`grid gap-x-2 gap-y-2 px-2 transition-[padding] duration-700 sm:gap-x-3 sm:gap-y-3 sm:px-4 ${inspecting ? 'grid-cols-2 !pr-[47%]' : 'grid-cols-4'}`}>
      {SONGS.map((s, i) => {
        const here = onMac(i);
        const arriving = is('leave') && i === SENT;
        const serving = is('stream') && np && !kept && i === STREAMED;
        const lit = i === sweep || serving || arriving || (editing && i === EDITED);
        return (
          <li key={i} class="min-w-0">
            <span class="relative block aspect-square overflow-hidden rounded-md transition-shadow duration-300 sm:rounded-lg" style={lit ? { boxShadow: `0 0 0 2px ${CYAN}` } : undefined}>
              <span class={`absolute inset-0 transition-all duration-500 ${here ? '' : 'opacity-35 grayscale'}`} style={cover(s.hue)} />
              {/* an arriving file colours its cover from the bottom up */}
              {arriving && <span class="absolute inset-0" style={{ ...cover(s.hue), clipPath: `inset(${(1 - sent) * 100}% 0 0 0)` }} />}
              {arriving && !arrived && sent > 0 && <span class="absolute inset-0 grid place-items-center text-[0.6rem] font-bold tabular-nums sm:text-sm">{Math.floor(sent * 100)}%</span>}
              {serving && <span class="absolute inset-0 grid place-items-center bg-black/45">{levels(p, [6, 10, 8])}</span>}
              {!here && !arriving && <span class="absolute inset-0 grid place-items-center text-[0.45rem] text-white/60 sm:text-[0.55rem]">on phone</span>}
            </span>
            <span class={`mt-1 block space-y-1 transition-opacity duration-500 ${here ? '' : 'opacity-40'}`}>{bar(s.w[0], 'bg-white/80', 'h-1')}{bar(s.w[1], 'bg-white/30', 'h-1')}</span>
          </li>
        );
      })}
    </ul>
  );
  const macYear = !editing ? '1998' : p < 0.14 ? '1997' : year;
  const inspector = (
    <div class={`absolute inset-y-1.5 right-1.5 w-[44%] rounded-lg border border-white/12 bg-[#15181c] p-1.5 transition-transform duration-700 sm:inset-y-2 sm:right-2 sm:rounded-xl sm:p-3 ${inspecting ? 'translate-x-0' : 'translate-x-[110%]'}`}>
      <div class="flex items-center gap-2">
        <span class="size-6 flex-none rounded sm:size-12 sm:rounded-md" style={cover(SONGS[EDITED].hue)} />
        <span class="min-w-0 flex-1 space-y-1">{bar(90, 'bg-white/80')}{bar(60)}</span>
      </div>
      <div class="mt-2 space-y-1.5 sm:mt-3 sm:space-y-2">
        {field('Year', macYear, !editing || p > 0.3, macTyping)}
        {field('Genre', !editing || merged ? 'Trip hop' : 'Electronic', editing && merged, false)}
        {[72, 54].map((w) => <span key={w} class="hidden rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-3 sm:block">{bar(w)}</span>)}
      </div>
    </div>
  );
  const bottomBar = (
    <div class="absolute inset-x-2 bottom-1.5 flex items-center gap-2 rounded-lg border border-white/12 bg-white/[0.06] p-1 sm:inset-x-4 sm:bottom-3 sm:rounded-2xl sm:p-2">
      <span class="size-5 flex-none rounded sm:size-9 sm:rounded-md" style={cover(SONGS[6].hue)} />
      <span class="w-[22%] space-y-1">{bar(90, 'bg-white/80', 'h-1')}{bar(60, 'bg-white/30', 'h-1')}</span>
      <span class="grid size-5 flex-none place-items-center rounded-full bg-white sm:size-8">{icon('M5 3v10l8-5z', 'size-2.5 sm:size-3.5 text-black', true)}</span>
      <span class="h-1 flex-1 overflow-hidden rounded-full bg-white/15"><span class="block h-full bg-white/60" style={{ width: `${30 + p * 8}%` }} /></span>
    </div>
  );
  const toast = (on: boolean, text: string) => (
    <p class={`absolute left-1/2 top-9 z-10 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/10 bg-[#24282e] px-2 py-1 text-[0.5rem] transition-all duration-500 sm:top-12 sm:text-[0.65rem] ${on ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'}`}>
      <span style={{ color: CYAN }}>✓</span>{text}
    </p>
  );
  const mac = (
    <div class="mx-auto w-full max-w-[32rem]">
      <div class="relative">
        <span class={`absolute inset-x-0 bottom-8 flex justify-center text-ink-3 transition-opacity duration-700 ${shut ? 'opacity-100 delay-700' : 'opacity-0'}`}>
          {icon('M13 10.2A5.6 5.6 0 0 1 6 2.6a5.8 5.8 0 1 0 7 7.6Z', 'size-6 sm:size-9', true)}
        </span>
        <div class="rounded-t-lg border-[1.5px] border-ink bg-ink p-1 transition-transform duration-1000 sm:rounded-t-2xl sm:p-2"
          style={{ transformOrigin: '50% 100%', transform: shut ? 'scaleY(.022)' : 'none' }}>
          <div class={`relative h-[13rem] overflow-hidden rounded-[4px] bg-black pt-1.5 text-white transition-opacity duration-700 sm:h-[27rem] sm:rounded-lg sm:pt-3 ${shut ? 'opacity-0' : ''}`}>
            <div class="mb-3 hidden items-center justify-between px-4 sm:flex">
              <span class="grid size-6 place-items-center rounded-md" style={{ background: `${CYAN}22` }}>{levels(np ? p : 0, [5, 9, 7])}</span>
              <span class="flex rounded-full border border-white/15 bg-white/[0.06] p-0.5 text-[0.6rem]">
                {['Home', 'Library', 'Hub', 'Tools', 'Sound'].map((l) => (
                  <span key={l} class={`rounded-full border px-2.5 py-1 transition-colors duration-300 ${l === tab ? 'font-semibold' : 'border-transparent text-white/45'}`}
                    style={l === tab ? { borderColor: `${CYAN}55`, background: `${CYAN}22` } : undefined}>{l}</span>
                ))}
              </span>
            </div>
            <p class="mb-1.5 flex items-baseline gap-2 px-2 sm:mb-3 sm:px-4">
              <span class="text-[0.65rem] font-bold tracking-tight sm:text-lg">{is('leave') ? 'Transfers' : editing ? 'Metadata' : 'Library'}</span>
              <span class="text-[0.45rem] text-white/50 sm:text-[0.6rem]">{count(onMac)} of {SONGS.length} here</span>
            </p>
            <div class="relative h-[calc(100%-2.5rem)] sm:h-[calc(100%-5.5rem)]">
              {grid}
              {inspector}
            </div>
            <div class={`transition-opacity duration-300 ${editing ? 'opacity-0' : ''}`}>{bottomBar}</div>
            {toast(arrived, 'Received from Phone')}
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
        const blink = (k: number) => (busy && Math.sin(p * 260 + u * 2.1 + k * 1.7) > 0 ? CYAN : 'rgba(255,255,255,.18)');
        return (
          <g key={u}>
            <rect x="2" y={y} width="96" height="42" rx="8" fill="#07090b" stroke="var(--color-ink)" stroke-width="3" />
            <circle cx="15" cy={y + 14} r="3" fill="#30D158" />
            <circle cx="25" cy={y + 14} r="3" fill={blink(0)} />
            <circle cx="35" cy={y + 14} r="3" fill={blink(1)} />
            {[0, 1, 2, 3, 4, 5, 6].map((k) => <rect key={k} x={49 + k * 6} y={y + 9} width="2.5" height="10" rx="1.2" fill="rgba(255,255,255,.22)" />)}
            <rect x="12" y={y + 28} width="76" height="5" rx="2.5" fill="rgba(255,255,255,.12)" />
            <rect x="12" y={y + 28} width={76 * disk * [0.82, 0.64, 0.46][u]} height="5" rx="2.5" fill={CYAN} />
          </g>
        );
      })}
      <path d="M16 141v7M84 141v7" stroke="var(--color-ink)" stroke-width="5" stroke-linecap="round" />
    </svg>
  );

  // ── The links ──
  const cols = [3.4, 7.6 - 1.8 * j, 2.8 * j], total = cols[0] + cols[1] + cols[2];
  const X = { phone: (cols[0] / 2 / total) * 100, mac: ((cols[0] + cols[1] / 2) / total) * 100, server: ((cols[0] + cols[1] + cols[2] / 2) / total) * 100 };
  const template = { gridTemplateColumns: cols.map((c) => `minmax(0,${c}fr)`).join(' ') };

  type Link = { a: number; b: number; c: string; dash?: string };
  type Mark = { xy: Pt; key: string; c?: string; chip?: string[]; art?: number };
  let link: Link | null = null, marks: Mark[] = [], label: { x: number; c: string; text: string; short: string } | null = null;
  const dots = (a: number, b: number, c: string) => [0, 1, 2].map((k) => ({ xy: along(a, b, (p * 6 + k / 3) % 1), c, key: `d${k}` }));
  const near = (X.phone + X.mac) / 2;
  const lane = (xy: Pt, dy: number): Pt => [xy[0], xy[1] + dy * clamp((xy[1] - 8) / (RAIL - 8))];
  if (is('stream') && np && !kept) {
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
            <span key={m.key} class="absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[0.5rem] font-semibold text-black sm:px-2 sm:text-[0.65rem]"
              style={{ left: `${m.xy[0]}%`, top: `${m.xy[1]}px`, background: CYAN }}><span class="hidden sm:inline">{m.chip[0]}</span>{m.chip[1]}</span>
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
