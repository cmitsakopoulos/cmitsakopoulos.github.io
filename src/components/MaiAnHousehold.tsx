import { useEffect, useRef, useState } from 'preact/hooks';
import { CYAN, NOTE, PATHS, bar, clamp, cover, icon, levels } from './maiAnKit';

// The household as one picture, in the phone reel's look: a phone, a Companion and a server holding the same
// catalogue, with the links between them underneath. Each lists every song and greys the ones whose file it doesn't
// hold. Four beats: one catalogue; a grey song streaming; a send that stays up while the phone leaves home; two edits
// to one song merging field by field. Clicking a beat plays it once and holds. Songs are shapes, not names.
// An illustration of the behaviour, not live data.
type Dev = 'phone' | 'mac' | 'server';
const DEVS: Dev[] = ['phone', 'mac', 'server'];
const NAME: Record<Dev, string> = { phone: 'Phone', mac: 'Companion', server: 'Server' };

const SONGS: { hue: number; w: [number, number]; on: Dev[] }[] = [
  { hue: 150, w: [72, 44], on: ['phone', 'mac', 'server'] },
  { hue: 210, w: [58, 36], on: ['mac', 'server'] },
  { hue: 330, w: [80, 50], on: ['phone'] },
  { hue: 30, w: [64, 40], on: ['server'] },
  { hue: 265, w: [52, 30], on: ['phone', 'server'] },
];
const EDITED = 0, SENT = 2, STREAMED = 3;

const BEATS = [
  { id: 'same', ms: 5000, still: 1, line: 'One catalogue', sub: 'Every device holds the same SQLite catalogue: every song, playlist and play. Files stay where they are, and a song that isn’t here shows grey.' },
  { id: 'stream', ms: 7500, still: 0.5, line: 'Stream what’s grey', sub: 'Play it and it streams from a computer that holds it, in its original quality. Keep on this device makes it a real file here.' },
  { id: 'leave', ms: 9000, still: 0.55, line: 'Leave the house', sub: 'A send starts on Wi-Fi. Walk out and the same session moves to a direct route across the internet, or through a relay, and carries on.' },
  { id: 'edit', ms: 7500, still: 1, line: 'Edit anywhere', sub: 'Change the year on the computer and the genre on the phone. Edits merge field by field, newest wins, so both survive everywhere.' },
] as const;

// The links: column centres in % of the width (the columns are 3 : 6 : 3), and the rail's depth in px.
const X: Record<Dev, number> = { phone: 12.5, mac: 50, server: 87.5 };
const RAIL = 28;
const route = (a: Dev, b: Dev) => `M${X[a]} 0V${RAIL}H${X[b]}V0`;
// The point a fraction f of the way along a route: x in %, y in px.
function along(a: Dev, b: Dev, f: number): [number, number] {
  const run = Math.abs(X[b] - X[a]) * 8, d = f * (run + 2 * RAIL);
  if (d < RAIL) return [X[a], d];
  if (d < RAIL + run) return [X[a] + (X[b] - X[a]) * ((d - RAIL) / run), RAIL];
  return [X[b], RAIL - (d - RAIL - run)];
}

export default function MaiAnHousehold() {
  const root = useRef<HTMLDivElement>(null);
  const [{ beat, at }, setClock] = useState({ beat: 0, at: 1 }); // a still of the first beat until it runs
  const [live, setLive] = useState(false);
  const [held, setHeld] = useState(false);
  const hold = useRef(false);
  const still = useRef(false); // reduced motion: each beat is one still frame
  const started = useRef(false);

  useEffect(() => {
    still.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!root.current || still.current) return;
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { threshold: 0.35 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!live) return;
    if (!started.current) { started.current = true; if (!hold.current) setClock({ beat: 0, at: 0 }); }
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;
      setClock((c) => {
        const next = c.at + dt / BEATS[c.beat].ms;
        if (next < 1) return { beat: c.beat, at: next };
        if (hold.current) return c.at === 1 ? c : { beat: c.beat, at: 1 };
        return { beat: (c.beat + 1) % BEATS.length, at: 0 };
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live]);

  const pick = (i: number) => { hold.current = true; setHeld(true); setClock({ beat: i, at: still.current ? BEATS[i].still : 0 }); };
  const resume = () => { hold.current = false; setHeld(false); };

  const id = BEATS[beat].id;
  const p = Math.min(1, at / 0.92); // each beat rests on its end state for a moment
  // Stream: the phone taps the grey song, it plays from the server, then Keep on this device is tapped.
  const tapped = id === 'stream' && p > 0.1 && p < 0.22;
  const playing = id === 'stream' && p >= 0.22;
  const keeping = id === 'stream' && p > 0.68 && p < 0.78;
  const kept = id === 'stream' && p >= 0.76;
  // Leave: one send, one progress bar, three paths.
  const away = id === 'leave' && p >= 0.32;
  const path = !away ? PATHS.wifi : p < 0.66 ? PATHS.direct : PATHS.relay;
  const sent = id === 'leave' ? clamp((p - 0.04) / 0.9) : 0;
  const arrived = sent >= 1;
  // Edit: the Companion changes the year, the phone changes the genre, then each change travels.
  const macEdit = id === 'edit' && p > 0.1, phoneEdit = id === 'edit' && p > 0.22;
  const travel = id === 'edit' ? clamp((p - 0.36) / 0.3) : 0;
  const merged = travel >= 1;

  const has = (i: number, d: Dev) => SONGS[i].on.includes(d) || (i === STREAMED && d === 'phone' && kept) || (i === SENT && d === 'mac' && arrived);
  const where = (i: number) => (SONGS[i].on.includes('server') ? 'server' : SONGS[i].on[0]);
  const count = (d: Dev) => SONGS.filter((_, i) => has(i, d)).length;

  // The same five rows on every screen: that sameness is the catalogue.
  const rows = (d: Dev) => (
    <ul class="space-y-1 px-1 sm:px-2">
      {SONGS.map((s, i) => {
        const here = has(i, d);
        const on = d === 'phone' && i === STREAMED && playing;
        const touch = d === 'phone' && i === STREAMED && tapped;
        const changed = i === EDITED && ((d === 'mac' && macEdit) || (d === 'phone' && phoneEdit) || merged);
        const lit = touch || on || changed || (id === 'leave' && i === SENT && d !== 'server');
        return (
          <li key={i} class={`flex items-center gap-1 rounded-md px-1 py-0.5 transition-all duration-500 sm:gap-2 ${here || on || touch ? '' : 'opacity-45 grayscale'}`}
            style={lit ? { background: `${CYAN}${touch ? '44' : '1f'}` } : undefined}>
            <span class="size-3.5 flex-none rounded-[3px] sm:size-5" style={cover(s.hue)} />
            <span class="min-w-0 flex-1 space-y-1">{bar(s.w[0], 'bg-white/80', 'h-1')}{bar(s.w[1], 'bg-white/30', 'h-1')}</span>
            {on ? levels(p, [3, 7, 5]) : here
              ? icon(NOTE, 'hidden size-3 text-white/40 sm:block', true)
              : <span class="hidden flex-none text-[0.55rem] text-white sm:inline">{where(i) === 'mac' ? 'Companion' : where(i)}</span>}
          </li>
        );
      })}
    </ul>
  );

  const meter = (label: string, f: number) => (
    <>
      <p class="flex flex-col text-[0.5rem] font-semibold sm:flex-row sm:items-center sm:justify-between sm:gap-1 sm:text-[0.62rem]"><span>{label}</span><span class="tabular-nums" style={{ color: CYAN }}>{Math.floor(f * 100)}%</span></p>
      <span class="mt-1.5 block h-1 overflow-hidden rounded-full bg-white/15"><span class="block h-full" style={{ width: `${f * 100}%`, background: CYAN }} /></span>
    </>
  );

  // The edited song's row as each device's database holds it.
  const record = (d: Dev) => {
    const year = (d === 'mac' && macEdit) || merged, genre = (d === 'phone' && phoneEdit) || merged;
    const cell = (name: string, value: string, changed: boolean) => (
      <span class="block rounded-md border px-1 py-0.5 transition-colors duration-500 sm:px-2 sm:py-1"
        style={{ borderColor: changed ? CYAN : 'rgba(255,255,255,.12)', background: changed ? `${CYAN}1f` : 'transparent' }}>
        <span class="block text-[0.42rem] uppercase tracking-wider text-white/45 sm:text-[0.5rem]">{name}</span>
        <span class="block truncate text-[0.55rem] font-semibold sm:text-[0.68rem]">{value}</span>
      </span>
    );
    return (
      <div class={`grid gap-1 ${d === 'mac' ? 'grid-cols-2' : ''}`}>
        {cell('year', year ? '1998' : '1997', year)}
        {cell('genre', genre ? 'Trip hop' : 'Electronic', genre)}
      </div>
    );
  };

  const summary = (d: Dev) => (
    <>
      <p class="text-[0.5rem] font-semibold sm:text-[0.62rem]">SQLite<span class="hidden sm:inline"> catalogue</span></p>
      <p class="mt-1 text-[0.48rem] leading-snug text-white/55 sm:text-[0.6rem]">{SONGS.length} songs<span class="hidden sm:inline"> · </span><br class="sm:hidden" />{count(d)} files here</p>
    </>
  );

  // The strip at the foot of each screen: what this device is doing in this beat.
  const foot = (d: Dev) => {
    if (id === 'edit') return record(d);
    if (id === 'leave' && d !== 'server') return meter(d === 'phone' ? (arrived ? 'Sent' : 'Sending') : arrived ? 'Received' : 'Receiving', sent);
    if (playing && !kept && d === 'server') return (
      <p class="flex flex-col items-start gap-1 text-[0.5rem] font-semibold sm:flex-row sm:items-center sm:justify-between sm:text-[0.62rem]">
        <span>Streaming</span>{levels(p, [4, 8, 6])}
      </p>
    );
    if (playing && d === 'phone') return (
      <>
        <div class="flex items-center gap-1.5">
          <span class="size-5 flex-none rounded sm:size-7" style={cover(SONGS[STREAMED].hue)} />
          <span class="min-w-0 flex-1 space-y-1">{bar(80, 'bg-white/80', 'h-1')}
            <span class="block h-0.5 overflow-hidden rounded-full bg-white/15"><span class="block h-full bg-white/70" style={{ width: `${(p - 0.22) * 90}%` }} /></span>
          </span>
        </div>
        <p class="mt-1.5 rounded-md border px-1 py-1 text-center text-[0.45rem] font-semibold leading-tight transition-colors duration-200 sm:mt-2 sm:rounded-full sm:text-[0.6rem]"
          style={{ borderColor: `${CYAN}55`, color: kept ? '#fff' : CYAN, background: keeping ? `${CYAN}55` : kept ? 'transparent' : `${CYAN}14` }}>
          {kept ? '✓ ' : ''}{kept ? <>On <span class="hidden sm:inline">this </span>phone</> : <>Keep<span class="hidden sm:inline"> on this device</span></>}
        </p>
      </>
    );
    return summary(d);
  };
  const footer = (d: Dev) => (
    <div class={`absolute inset-x-1 bottom-1 flex flex-col justify-center rounded-xl border border-white/12 bg-[#15181c] p-1.5 sm:inset-x-2 sm:bottom-2 sm:p-2 ${d === 'mac' ? 'h-[4.5rem]' : 'h-[5.5rem]'}`}>{foot(d)}</div>
  );
  const heading = (title: string) => <p class="truncate px-2 pb-2 text-[0.65rem] font-bold tracking-tight sm:px-3 sm:text-base">{title}</p>;

  const phone = (
    <div class="mx-auto w-full max-w-[12.5rem] rounded-[1.1rem] border-[1.5px] border-ink bg-ink p-1 sm:rounded-[1.9rem] sm:p-1.5">
      <div class="relative h-[17rem] overflow-hidden rounded-[0.95rem] bg-black pt-5 text-white sm:h-[19.5rem] sm:rounded-[1.55rem] sm:pt-6">
        <div class="absolute left-1/2 top-1.5 h-1 w-8 -translate-x-1/2 rounded-full bg-white/30 sm:w-12" />
        {heading('Library')}
        {rows('phone')}
        {footer('phone')}
      </div>
    </div>
  );

  const tab = id === 'leave' || id === 'edit' ? 'Tools' : 'Library';
  const mac = (
    <div>
      <div class="rounded-t-lg border-[1.5px] border-ink bg-ink p-1 sm:rounded-t-2xl sm:p-1.5">
        <div class="relative h-[16rem] overflow-hidden rounded-[4px] bg-black pt-2 text-white sm:h-[19.5rem] sm:rounded-lg sm:pt-3">
          <div class="mb-2 hidden items-center justify-between px-3 sm:flex">
            <span class="grid size-5 place-items-center rounded-md" style={{ background: `${CYAN}22` }}>{levels(0, [5, 9, 7])}</span>
            <span class="flex rounded-full border border-white/15 bg-white/[0.06] p-0.5 text-[0.55rem]">
              {['Home', 'Library', 'Hub', 'Tools', 'Sound'].map((l) => (
                <span key={l} class={`rounded-full border px-2 py-1 ${l === tab ? 'font-semibold' : 'border-transparent text-white/45'}`}
                  style={l === tab ? { borderColor: `${CYAN}55`, background: `${CYAN}22` } : undefined}>{l}</span>
              ))}
            </span>
          </div>
          {heading(id === 'leave' ? 'Transfers' : id === 'edit' ? 'Metadata' : 'Library')}
          {rows('mac')}
          {footer('mac')}
        </div>
      </div>
      <div class="-mx-1 h-2 rounded-b-xl border border-t-0 border-rule bg-gradient-to-b from-paper-2 to-rule sm:-mx-4 sm:h-3">
        <span class="mx-auto block h-1 w-[14%] rounded-b-md bg-rule" />
      </div>
    </div>
  );

  const server = (
    <div class="mx-auto w-full max-w-[12.5rem] rounded-lg border-[1.5px] border-ink bg-ink p-1 sm:rounded-2xl sm:p-1.5">
      <div class="relative h-[17rem] overflow-hidden rounded-md bg-black pt-2 text-white sm:h-[19.5rem] sm:rounded-xl sm:pt-3">
        <div class="mb-2 flex items-center gap-1 px-2 sm:px-3">
          {[0, 1, 2].map((k) => (
            <span key={k} class="size-1.5 rounded-full transition-colors duration-300"
              style={{ background: (playing && !kept) || (travel > 0 && !merged) ? (Math.sin(p * 90 + k * 2) > 0 ? CYAN : `${CYAN}44`) : k === 0 ? '#30D158' : 'rgba(255,255,255,.2)' }} />
          ))}
          <span class="ml-auto block h-1 w-6 rounded-full bg-white/15 sm:w-10" />
        </div>
        {heading('Catalogue')}
        {rows('server')}
        {footer('server')}
      </div>
    </div>
  );

  // Which link is busy, what it carries, and where its packets are.
  const links: { a: Dev; b: Dev; c: string; dash?: string; flow: boolean }[] =
    playing && !kept ? [{ a: 'server', b: 'phone', c: PATHS.wifi.c, dash: PATHS.wifi.dash, flow: true }]
      : id === 'leave' ? [{ a: 'phone', b: 'mac', c: path.c, dash: path.dash, flow: sent > 0 && !arrived }]
        : travel > 0 ? [
          { a: 'mac', b: 'phone', c: 'var(--color-accent)', flow: !merged },
          { a: 'mac', b: 'server', c: 'var(--color-accent)', flow: !merged },
        ] : [];
  const label = playing && !kept ? { c: PATHS.wifi.c, text: 'Wi-Fi · stream' }
    : id === 'leave' ? { c: path.c, text: `${path.word} · ${path.ms}` }
      : travel > 0 ? { c: 'var(--color-accent)', text: merged ? 'in step' : 'change log' } : null;
  const dots = links.filter((l) => l.flow).flatMap((l) => {
    if (id === 'edit') {
      const both = l.b === 'phone' ? [along('mac', 'phone', travel), along('phone', 'mac', travel)] : [along('mac', 'server', travel)];
      return both.map((xy, k) => ({ xy, c: l.c, key: `${l.b}${k}` }));
    }
    return [0, 1, 2].map((k) => ({ xy: along(l.a, l.b, (p * 5 + k / 3) % 1), c: l.c, key: `${l.b}${k}` }));
  });

  return (
    <div ref={root} class="card tile no-spot overflow-hidden p-3 sm:p-6 md:p-10">
      <div aria-hidden="true">
        <div class="grid grid-cols-[3fr_6fr_3fr] items-end">
          <div class="px-1 sm:px-3">{phone}</div>
          <div class="px-1 sm:px-4">{mac}</div>
          <div class="px-1 sm:px-3">{server}</div>
        </div>
        <div class="mt-2 grid grid-cols-[3fr_6fr_3fr] text-center">
          {DEVS.map((d) => (
            <p key={d} class="leading-tight">
              <span class="block text-xs font-medium text-ink sm:text-sm">{NAME[d]}</span>
              <span class="block font-mono text-[0.55rem] text-ink-3 sm:text-xs">
                {d === 'phone' ? (away ? 'away' : 'at home') : d === 'mac' ? 'Mac or Linux' : 'always on'}
              </span>
            </p>
          ))}
        </div>

        <div class="relative mt-1.5 h-11">
          <svg viewBox={`0 0 100 ${RAIL * 2}`} preserveAspectRatio="none" class="absolute inset-x-0 top-0 h-14 w-full overflow-visible" fill="none">
            {(['mac', 'server'] as const).map((d) => <path key={d} d={route('phone', d)} stroke="var(--color-rule)" stroke-width="1.5" vector-effect="non-scaling-stroke" />)}
            {links.map((l) => (
              <path key={`${l.a}${l.b}`} d={route(l.a, l.b)} stroke={l.c} stroke-width="2.5" stroke-linecap="round" vector-effect="non-scaling-stroke"
                stroke-dasharray={l.dash?.split(' ').map((n) => Number(n) * 2).join(' ')} />
            ))}
          </svg>
          {dots.map((d) => <span key={d.key} class="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${d.xy[0]}%`, top: `${d.xy[1]}px`, background: d.c }} />)}
          {label && (
            <span class="absolute left-[31.25%] flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border bg-paper px-2 py-0.5 font-mono text-[0.55rem] text-ink-2 sm:text-xs"
              style={{ top: `${RAIL}px`, borderColor: label.c }}>
              <span class="size-1.5 rounded-full" style={{ background: label.c }} />{label.text}
            </span>
          )}
        </div>
      </div>

      <div class="mt-6 flex flex-wrap items-center gap-3">
        <span class="demo-tag">Illustration</span>
        {held && <button type="button" class="pill cursor-pointer" onClick={resume}>Play all</button>}
      </div>
      <ol class="mt-4 grid grid-cols-2 gap-x-5 gap-y-4 lg:grid-cols-4">
        {BEATS.map((b, i) => (
          <li key={b.id}>
            <button type="button" class="group block w-full text-left" aria-current={i === beat} onClick={() => pick(i)}>
              <span class="block h-0.5 overflow-hidden rounded-full bg-rule">
                <span class="block h-full bg-accent" style={{ width: i === beat ? `${at * 100}%` : '0%' }} />
              </span>
              <span class={`mt-2 block font-serif text-xl tracking-tight transition-colors md:text-2xl ${i === beat ? 'text-ink' : 'text-ink-3 group-hover:text-ink-2'}`}>{b.line}</span>
              <span class={`mt-1 hidden text-sm leading-relaxed lg:block ${i === beat ? 'text-ink-2' : 'text-ink-3'}`}>{b.sub}</span>
            </button>
          </li>
        ))}
      </ol>
      <p class="mt-4 min-h-[5em] text-sm leading-relaxed text-ink-2 lg:hidden">{BEATS[beat].sub}</p>
    </div>
  );
}
