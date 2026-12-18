import { useEffect, useRef, useState } from 'preact/hooks';
import { useSmall } from '../lib/useSmall';

// The household as one demo: a phone, a Companion and a server, the paths between them, and three lenses
// (Connections, Sync, Music) like the app's own Network page. It plays its first moment once, on view, and then
// stays still: things move only while a moment plays. Either computer can be taken away with its ×: the phone
// works on its own. Copy comes from Mai-An-Lab/docs/site.json (network); the states each moment steps through are
// drawn here. An illustration of the behaviour, not live data.
export type NetPath = { id: string; name: string; body: string };
type Device = { id: string; name: string; role?: string; preview?: boolean };
type Scenario = { id: string; name: string; steps: string[]; line?: string };
type Music = { body: string; modes: { id: string; name: string }[]; rule?: string; line?: string };
type Props = {
  paths: NetPath[]; devices: Device[]; scenarios: Scenario[]; sync?: string; syncLine?: string; music?: Music;
  alone?: string; aloneLine?: string; shot?: string;
};

type Id = 'phone' | 'mac' | 'server';
type Comp = 'mac' | 'server';
type Kind = 'cable' | 'wifi' | 'direct' | 'relay' | 'lan' | null;
type State = {
  pc: Kind; ps: Kind; cs: Kind;            // phone–Companion, phone–server, Companion–server
  uses: Comp | null;                       // which computer the phone is using
  serverOff?: boolean; asleep?: boolean; push?: boolean;
  stream?: Comp;                           // where a playing song is streamed from
  cached?: boolean;                        // the streamed song is now in the phone's cache
  sending?: boolean;                       // a send in progress over the link in use
  round?: boolean;                         // the two computers syncing a round
};
const HOME: State = { pc: 'wifi', ps: 'wifi', cs: 'lan', uses: 'server' };
// What each moment needs: 'mac' and 'server' by name, or 'any' computer.
const PLAN: Record<string, { needs: (Comp | 'any')[]; states: State[] }> = {
  home: { needs: ['mac', 'server'], states: [HOME, { ...HOME, round: true }] },
  stream: { needs: ['any'], states: [{ ...HOME, stream: 'server' }, { ...HOME, stream: 'server', cached: true }] },
  cable: { needs: ['mac', 'server'], states: [HOME, { ...HOME, pc: 'cable', uses: 'mac' }] },
  leave: { needs: ['mac', 'server'], states: [
    { ...HOME, uses: 'mac', sending: true },
    { pc: 'direct', ps: null, cs: 'lan', uses: 'mac', sending: true },
    { pc: 'relay', ps: null, cs: 'lan', uses: 'mac', sending: true },
    { ...HOME },
  ] },
  failover: { needs: ['mac', 'server'], states: [
    { ...HOME, stream: 'server' },
    { pc: 'wifi', ps: null, cs: null, uses: 'mac', serverOff: true, stream: 'mac' },
  ] },
  wake: { needs: ['mac'], states: [
    { pc: null, ps: null, cs: 'lan', uses: null, asleep: true },
    { pc: null, ps: null, cs: 'lan', uses: null, asleep: true, push: true },
    { pc: 'relay', ps: null, cs: 'lan', uses: 'mac' },
  ] },
};
// The moments shown, in order; the rest of site.json's scenarios are left out to keep the demo short.
const KEEP = ['home', 'leave', 'failover', 'wake'];
const fits = (needs: (Comp | 'any')[], on: Record<Comp, boolean>) => needs.every((n) => (n === 'any' ? on.mac || on.server : on[n]));
// A state with the computers that are switched off taken out: their links go, and the phone uses what is left.
function present(s: State, on: Record<Comp, boolean>): State {
  const t = { ...s };
  if (!on.mac) { t.pc = null; t.cs = null; }
  if (!on.server) { t.ps = null; t.cs = null; }
  const other = (c: Comp): Comp | null => (c === 'mac' ? (on.server ? 'server' : null) : on.mac ? 'mac' : null);
  if (t.uses && !on[t.uses]) t.uses = other(t.uses);
  if (t.stream && !on[t.stream]) t.stream = other(t.stream) ?? undefined;
  return t;
}

const W = 960, H = 470;
const PL = { phone: { x: 170, y: 300 }, mac: { x: 790, y: 300 }, server: { x: 480, y: 90 } };
// Small screens: taller, so the scaled-up drawings and labels have room.
const PS = { phone: { x: 160, y: 420 }, mac: { x: 770, y: 420 }, server: { x: 480, y: 130 } };
// Half width and half height of each device drawing.
const BOX: Record<Id, [number, number]> = { phone: [30, 52], mac: [72, 44], server: [50, 32] };
const STROKE: Record<string, { w: number; dash?: string }> = {
  cable: { w: 4.5 }, wifi: { w: 2.5 }, lan: { w: 2.5 }, direct: { w: 2.5, dash: '9 7' }, relay: { w: 2.5, dash: '1 7' },
};
const line = (a: { x: number; y: number }, b: { x: number; y: number }) => `M${a.x} ${a.y} L${b.x} ${b.y}`;

// Eight example songs and which device holds each file under each storage choice: 'f' file, 'c' cached stream.
const SONGS = 8, SQ = 13;
const HOLD: Record<string, Record<Id, string>> = {
  everywhere: { phone: 'ffffffff', mac: 'ffffffff', server: 'ffffffff' },
  server: { phone: 'f-f--c-f', mac: '-ff-f-c-', server: 'ffffffff' },
  own: { phone: 'fff--c--', mac: 'c--fff--', server: '-----fff' },
};

export default function MaiAnHousehold({ paths, devices, scenarios: all, sync, syncLine, music, alone, aloneLine, shot }: Props) {
  const kept = KEEP.map((id) => all.find((x) => x.id === id)).filter((x): x is Scenario => !!x);
  const scenarios = kept.length ? kept : all;
  const name = (id: string, f: string) => devices.find((d) => d.id === id)?.name ?? f;
  const pathOf = (k: Kind) => paths.find((p) => p.id === k);
  const pathName = (k: Kind) => (k === 'lan' ? 'network' : pathOf(k)?.name ?? '');
  const small = useSmall();
  const k = small ? 1.9 : 1.3; // drawing and text scale; larger again on small screens
  const P = small ? PS : PL;
  const root = useRef<HTMLDivElement>(null);
  const [reduce, setReduce] = useState(false);
  useEffect(() => setReduce(window.matchMedia('(prefers-reduced-motion: reduce)').matches), []);

  const [on, setOn] = useState<Record<Comp, boolean>>({ mac: true, server: true });
  const [lens, setLens] = useState<'conn' | 'sync' | 'music'>('conn');
  const [scn, setScn] = useState(scenarios[0]?.id ?? 'home');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState(music?.modes[0]?.id ?? 'everywhere');
  const [mine, setMine] = useState(HOLD[mode]?.phone ?? ''); // the phone's own songs, changed by taps in Music
  const [tap, setTap] = useState<{ i: number; from: Comp } | null>(null);
  const [note, setNote] = useState('');
  const [edit, setEdit] = useState<0 | 1 | 2 | 3>(0); // sync lens: 0 idle, 1 on phone, 2 at first computer, 3 everywhere
  const [byte, setByte] = useState(0);
  const timers = useRef<number[]>([]);

  const avail = scenarios.filter((x) => fits(PLAN[x.id]?.needs ?? [], on));
  const solo = !on.mac && !on.server;
  const plan = (PLAN[scn] ?? PLAN.home).states;
  const base: State = lens === 'conn' ? plan[Math.min(step, plan.length - 1)] : lens === 'music' ? { ...HOME, stream: tap?.from } : HOME;
  const s = present(base, on);
  const cur = scenarios.find((x) => x.id === scn);
  const text = cur?.steps ?? [];
  const headline = lens === 'sync' ? syncLine : lens === 'music' ? music?.line : solo ? aloneLine : cur?.line;

  const clear = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; };
  const run = (id: string) => {
    clear(); setLens('conn'); setScn(id); setStep(0); setByte(0); setPlaying(true); setEdit(0); setNote('');
    const n = (PLAN[id] ?? PLAN.home).states.length;
    for (let i = 1; i < n; i++) timers.current.push(window.setTimeout(() => setStep(i), 2800 * i));
    timers.current.push(window.setTimeout(() => setPlaying(false), 2800 * (n - 1) + 400));
  };
  useEffect(() => clear, []);

  // Play the first moment once, when the demo first scrolls into view (not for reduced motion).
  useEffect(() => {
    if (reduce || !root.current) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { run(scenarios[0]?.id ?? 'home'); io.disconnect(); } }, { threshold: 0.5 });
    io.observe(root.current);
    return () => io.disconnect();
  }, [reduce]);

  // Taking a computer away: a moment that needs it gives way to one that doesn't.
  const toggle = (c: Comp) => {
    const next = { ...on, [c]: !on[c] };
    setOn(next); clear(); setPlaying(false); setTap(null);
    setNote(next[c] ? `${nodeLabel(c)} is back in the household.` : `${nodeLabel(c)} switched off. What it added is gone; the rest keeps working.`);
    if (!fits(PLAN[scn]?.needs ?? [], next)) { const first = scenarios.find((x) => fits(PLAN[x.id]?.needs ?? [], next)); if (first) setScn(first.id); setStep(0); }
  };

  // A send or a stream moves only while a moment plays (or a tapped song streams); otherwise it holds still.
  const moving = (playing && !!s.uses && (s.sending || s.stream)) || !!tap;
  useEffect(() => {
    const t = window.setInterval(() => setByte((b) => (moving ? Math.min(100, b + 1.2) : b)), 60);
    return () => window.clearInterval(t);
  }, [moving]);
  useEffect(() => setByte(0), [scn]);
  useEffect(() => { setMine(HOLD[mode]?.phone ?? ''); setTap(null); setNote(''); }, [mode]);

  const sendEdit = () => {
    clear(); setEdit(1);
    timers.current.push(window.setTimeout(() => setEdit(2), 1300), window.setTimeout(() => setEdit(3), 2700));
  };

  const hold = HOLD[mode] ?? HOLD.everywhere;
  const nodeLabel = (id: Id) => (id === 'server' ? name('server', 'Server') : id === 'mac' ? name('mac', 'Companion') : name('phone', 'Phone'));
  const role = (id: string) => devices.find((d) => d.id === id)?.role ?? '';

  // Music lens: a tap on one of the phone's songs streams it, keeps it, or removes it under the last-copy rule.
  const holders = (i: number) => (['server', 'mac'] as Comp[]).filter((c) => on[c] && hold[c][i] === 'f');
  const tapSong = (i: number) => {
    const h = mine[i], set = (v: string) => setMine((m) => m.slice(0, i) + v + m.slice(i + 1));
    clear();
    if (h === '-') {
      const from = holders(i)[0];
      if (!from) { setNote(`Song ${i + 1} is only on a device that is switched off, so it can't play here now.`); return; }
      setTap({ i, from }); setByte(0); setNote(`Song ${i + 1} streams from the ${nodeLabel(from)}, in its original quality…`);
      timers.current.push(window.setTimeout(() => { set('c'); setTap(null); setNote(`Song ${i + 1} is in the phone's cache now. Tap again: Keep on this device.`); }, 1800));
    } else if (h === 'c') {
      set('f'); setNote(`Song ${i + 1} kept on this device: a real file now, not a cached copy.`);
    } else if (h === 'f') {
      if (holders(i).length) { set('-'); setNote(`Song ${i + 1} removed from the phone. Another device holds an identical copy, so it still plays.`); }
      else setNote(`Song ${i + 1} is the last copy, so Remove from this device says so and keeps it.`);
    }
  };

  // Edges as the current state draws them.
  const via = s.uses === 'server' ? 'ps' : 'pc';
  const edges = [
    { id: 'pc', a: P.phone, b: P.mac, k: s.pc, show: on.mac },
    { id: 'ps', a: P.phone, b: P.server, k: s.ps, show: on.server },
    { id: 'cs', a: P.mac, b: P.server, k: s.cs, show: on.mac && on.server },
  ];
  const first: Comp = s.uses ?? (on.server ? 'server' : 'mac');
  const hop1 = first === 'server' ? 'ps' : 'pc';
  const second: Comp | null = first === 'server' ? (on.mac ? 'mac' : null) : on.server ? 'server' : null;
  const reached = (id: Id) => lens === 'sync' && edit > 0 && (id === 'phone' || (id === first && edit >= 2) || (id === second && edit >= 3));
  const serverThroughOthers = on.server && !s.serverOff && !s.ps && !!s.cs;
  const flowFrom = s.stream ? P[s.stream] : null;
  const active = lens === 'conn' ? s.uses : lens === 'music' ? tap?.from ?? null : null;
  const linkInUse = lens === 'conn' && s.uses ? (s.uses === 'server' ? s.ps : s.pc) : null;
  const phoneScreen = s.asleep && lens === 'conn' ? 'sleep' : (lens === 'conn' && s.stream && s.uses) || (lens === 'music' && tap) ? 'play' : 'list';
  const H2 = H + (small ? 240 : 10);

  // One device drawn around its own centre; scaled with the text on small screens.
  const drawDevice = (id: Id, hit: boolean, dim: boolean) => {
    const [hw, hh] = BOX[id], stroke = hit ? 'var(--color-accent)' : 'var(--color-ink)', sw = hit ? 2.5 : 1.5, dash = dim ? '5 5' : undefined;
    if (id === 'phone') return (
      <g>
        <rect x={-hw} y={-hh} width={hw * 2} height={hh * 2} rx="10" fill="var(--color-paper)" stroke={stroke} stroke-width={sw} stroke-dasharray={dash} />
        <rect x={-hw + 4} y={-hh + 6} width={hw * 2 - 8} height={hh * 2 - 12} rx="6" fill={phoneScreen === 'sleep' ? 'var(--color-ink)' : 'var(--color-paper-2)'} style={{ transition: 'fill .5s' }} />
        {phoneScreen === 'sleep' && <path class="fade-in" d="M4 -10a9 9 0 1 0 9 12a7 7 0 0 1 -9 -12z" fill="var(--color-paper)" />}
        {phoneScreen === 'play' && (
          <g class="fade-in">
            <rect x="-18" y="-36" width="36" height="36" rx="4" fill="var(--color-accent-soft)" stroke="var(--color-accent)" stroke-width="1.2" />
            <path d="M-4 -24v12l10 -6z" fill="var(--color-accent)" />
            <rect x="-18" y="6" width="30" height="4" rx="2" fill="var(--color-ink-2)" />
            <rect x="-18" y="14" width="20" height="3" rx="1.5" fill="var(--color-ink-3)" />
            <rect x="-18" y="26" width="36" height="2" rx="1" fill="var(--color-rule)" />
            <rect x="-18" y="26" width={(36 * byte) / 100} height="2" rx="1" fill="var(--color-accent)" />
          </g>
        )}
        {phoneScreen === 'list' && [0, 1, 2, 3, 4].map((i) => (
          <g key={i} class="fade-in"><rect x="-19" y={-36 + i * 15} width="9" height="9" rx="2" fill="var(--color-rule)" /><rect x="-6" y={-34 + i * 15} width={22 - (i % 3) * 5} height="3" rx="1.5" fill="var(--color-ink-3)" /></g>
        ))}
      </g>
    );
    if (id === 'mac') return (
      <g>
        <clipPath id="hhscreen"><rect x={-hw + 14} y={-hh + 4} width={hw * 2 - 28} height={hh * 2 - 16} rx="2" /></clipPath>
        <rect x={-hw + 10} y={-hh} width={hw * 2 - 20} height={hh * 2 - 8} rx="5" fill="var(--color-paper)" stroke={stroke} stroke-width={sw} stroke-dasharray={dash} />
        {shot
          ? <image href={shot} x={-hw + 14} y={-hh + 4} width={hw * 2 - 28} height={hh * 2 - 16} preserveAspectRatio="xMidYMin slice" clip-path="url(#hhscreen)" opacity={dim ? 0.4 : 1} />
          : <rect x={-hw + 14} y={-hh + 4} width={hw * 2 - 28} height={hh * 2 - 16} fill="var(--color-paper-2)" />}
        <path d={`M${-hw} ${hh - 4}h${hw * 2}l-6 7h${-hw * 2 + 12}z`} fill="var(--color-paper)" stroke={stroke} stroke-width={sw} stroke-linejoin="round" stroke-dasharray={dash} />
      </g>
    );
    const busy = !dim && (active === 'server' || (lens === 'conn' && (s.round || (s.uses === 'mac' && !!s.cs))));
    const blink = busy && (playing || !!tap);
    return (
      <g>
        <rect x={-hw} y={-hh} width={hw * 2} height={hh * 2} rx="6" fill="var(--color-paper)" stroke={stroke} stroke-width={sw} stroke-dasharray={dash} />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect x={-hw + 9} y={-hh + 8 + i * 18} width={hw * 2 - 18} height="12" rx="2" fill="var(--color-paper-2)" stroke="var(--color-ink-3)" />
            <path d={`M${-hw + 16} ${-hh + 14 + i * 18}h22`} stroke="var(--color-ink-3)" stroke-linecap="round" />
            <circle cx={hw - 17} cy={-hh + 14 + i * 18} r="2.5" fill={busy ? 'var(--color-accent)' : 'var(--color-ink-3)'}>
              {blink && <animate attributeName="opacity" values="1;.25;1" dur={`${0.8 + i * 0.3}s`} repeatCount="indefinite" />}
            </circle>
          </g>
        ))}
      </g>
    );
  };

  return (
    <div ref={root}>
      <div>
        <div class="mb-5 flex flex-wrap items-end justify-between gap-4">
          <p key={headline} class="swap min-h-[2.5em] max-w-3xl text-2xl leading-tight tracking-tight md:min-h-0 md:text-4xl" aria-live="polite">{headline}</p>
        </div>

        <div class="card overflow-hidden">
          <div class="flex flex-wrap items-center gap-2 border-b border-rule px-4 py-3" role="tablist" aria-label="Lens">
            {([['conn', 'Connections'], ['sync', 'Sync'], ['music', 'Music']] as const).map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={lens === id}
                class={`pill cursor-pointer ${lens === id ? '!border-accent !text-accent' : ''}`} onClick={() => { clear(); setLens(id); setEdit(0); setTap(null); setNote(''); }}>{label}</button>
            ))}
            <span class="demo-tag ml-auto">Illustration</span>
          </div>

          <div class="grid lg:grid-cols-[1fr_20rem]">
            <svg viewBox={`0 0 ${W} ${H2}`} class="block h-auto w-full"
              aria-label={`${nodeLabel('phone')}, ${nodeLabel('mac')} and ${nodeLabel('server')}. ${solo ? (alone ?? '') : text[Math.min(step, text.length - 1)] ?? ''}`}>
              <defs><pattern id="hhdots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="var(--color-rule)" /></pattern></defs>
              <rect width={W} height={H2} fill="url(#hhdots)" />

              {/* a soft light behind the device in use; it glides from one device to the next */}
              <ellipse cx="0" cy="0" rx="110" ry="92" fill="var(--color-accent-soft)" class="glide"
                style={{ transform: `translate(${P[active ?? 'phone'].x}px, ${P[active ?? 'phone'].y}px) scale(${k})`, opacity: active ? 0.9 : 0 }} />

              {edges.filter((e) => e.show).map((e) => {
                const hot = lens === 'conn' ? (e.id === via && !!s.uses) || (e.id === 'cs' && !!s.round)
                  : lens === 'sync' ? (edit >= 2 && e.id === hop1) || (edit >= 3 && e.id === 'cs')
                  : !!tap && e.id === (tap.from === 'server' ? 'ps' : 'pc');
                const st = e.k ? STROKE[e.k] : { w: 1.5, dash: '2 10' };
                const f = small && e.id !== 'pc' ? 0.4 : 0.5; // keep labels clear of the server's name on small screens
                const mx = e.a.x + (e.b.x - e.a.x) * f, my = e.a.y + (e.b.y - e.a.y) * f;
                const label = lens === 'sync' ? (e.k ? 'change log' : '') : lens === 'music' ? (hot ? 'stream' : '') : e.k ? pathName(e.k).toLowerCase() : '';
                const lw = Math.max(64, label.length * 7.6 + 24) * k;
                const dot = (lens === 'conn' && playing && (s.sending || s.stream)) || (lens === 'music' && tap);
                return (
                  <g key={e.id + e.k} class="fade-in" opacity={e.k ? 1 : 0.5}>
                    <path d={line(e.a, e.b)} fill="none" stroke-linecap="round" stroke-width={hot ? st.w + 1 : st.w} stroke-dasharray={st.dash}
                      stroke={hot ? 'var(--color-accent)' : e.k ? 'var(--color-ink-3)' : 'var(--color-rule)'} style={{ transition: 'stroke .4s, stroke-width .4s' }} />
                    {label && (
                      <g>
                        <rect x={mx - lw / 2} y={my - 14 * k} width={lw} height={28 * k} rx={14 * k} fill="var(--color-paper)" stroke={hot ? 'var(--color-accent)' : 'var(--color-rule)'} />
                        <text x={mx} y={my + 4 * k} text-anchor="middle" font-family="var(--font-mono)" font-size={12 * k} fill={hot ? 'var(--color-accent)' : 'var(--color-ink-3)'}>{label}</text>
                      </g>
                    )}
                    {hot && dot && e.k && [0, 0.8, 1.6].map((d) => (
                      <circle key={`${e.id}${e.k}${d}`} r={6 * Math.sqrt(k)} fill="var(--color-accent)">
                        <animateMotion dur="2.4s" begin={`${d}s`} repeatCount="indefinite"
                          {...({ path: flowFrom ? line(flowFrom, P.phone) : tap ? line(P[tap.from], P.phone) : line(P.phone, P[s.uses ?? 'mac']) } as Record<string, string>)} />
                      </circle>
                    ))}
                  </g>
                );
              })}

              {/* the wake push: from the Companion, through a gateway, to the sleeping phone */}
              {lens === 'conn' && s.push && (
                <g class="fade-in">
                  <path d={`M${P.mac.x} ${P.mac.y} Q${(P.mac.x + P.phone.x) / 2} ${P.mac.y + 150} ${P.phone.x} ${P.phone.y}`} fill="none" stroke="var(--color-accent)" stroke-width="2" class="flow" />
                  <rect x={W / 2 - 66 * k} y={P.mac.y + 76 - 14 * k} width={132 * k} height={28 * k} rx={14 * k} fill="var(--color-paper)" stroke="var(--color-accent)" />
                  <text x={W / 2} y={P.mac.y + 76 + 4 * k} text-anchor="middle" font-family="var(--font-mono)" font-size={12 * k} fill="var(--color-accent)">push · gateway</text>
                </g>
              )}

              {(['phone', 'mac', 'server'] as const).map((id) => {
                const c = P[id], [hw, hh] = BOX[id], gone = id !== 'phone' && !on[id];
                const off = id === 'server' && s.serverOff, asleep = id === 'phone' && s.asleep;
                const dashed = id === 'server' && serverThroughOthers && lens === 'conn';
                const sub = gone ? 'switched off' : off ? 'off' : asleep ? 'asleep' : dashed ? 'through the others'
                  : id === 'phone' && lens === 'conn' && s.cached ? 'song in cache' : role(id).split(' · ')[1] ?? '';
                const nameY = c.y + (hh + 24) * k, subY = nameY + 18 * k;
                return (
                  <g key={id}>
                    <g opacity={gone ? 0.35 : off ? 0.4 : 1} style={{ transition: 'opacity .5s' }}>
                      <g transform={`translate(${c.x} ${c.y}) scale(${k})`}>
                        {drawDevice(id, reached(id), !!(dashed || off || gone))}
                        {lens === 'conn' && id !== 'phone' && s.uses === id && (
                          <text class="fade-in" y={-hh - 14} text-anchor="middle" font-family="var(--font-mono)" font-size="11" fill="var(--color-accent)">{s.stream === id ? 'streaming' : 'in use'}</text>
                        )}
                        {lens === 'sync' && reached(id) && (
                          <text class="fade-in" y={-hh - 14} text-anchor="middle" font-family="var(--font-mono)" font-size="11" fill="var(--color-accent)">{id === 'phone' ? 'edited here' : 'has the edit'}</text>
                        )}
                      </g>
                      <text x={c.x} y={nameY} text-anchor="middle" font-family="var(--font-sans)" font-size={16 * k} font-weight="600" fill="var(--color-ink)" stroke="var(--color-paper)" stroke-width="5" paint-order="stroke">{nodeLabel(id)}</text>
                      <text x={c.x} y={subY} text-anchor="middle" font-family="var(--font-mono)" font-size={11 * k} fill={id === 'phone' && s.cached && lens === 'conn' ? 'var(--color-accent)' : 'var(--color-ink-3)'} stroke="var(--color-paper)" stroke-width="5" paint-order="stroke">{sub}</text>
                      {lens === 'music' && !gone && (
                        <g transform={`translate(${c.x - (SONGS * (SQ + 4) * k) / 2} ${subY + 14 * k}) scale(${k})`}>
                          {[...(id === 'phone' ? mine : hold[id])].map((h, i) => {
                            const live = tap?.i === i && id === 'phone';
                            const sq = (
                              <rect x={i * (SQ + 4) + 2} y="0" width={SQ} height={SQ} rx="2.5" style={{ transition: 'fill .4s' }}
                                fill={h === 'f' ? 'var(--color-accent)' : live ? 'var(--color-accent-soft)' : 'var(--color-paper)'} stroke={h === '-' && !live ? 'var(--color-ink-3)' : 'var(--color-accent)'} stroke-width="1.5"
                                stroke-dasharray={h === 'c' || live ? '2 2' : undefined} />
                            );
                            return id === 'phone'
                              ? <g key={i} class="cursor-pointer" role="button" tabIndex={0} aria-label={`Song ${i + 1} on the phone: ${h === 'f' ? 'file here' : h === 'c' ? 'cached' : 'not here'}`}
                                  onClick={() => tapSong(i)} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tapSong(i); } }}>
                                  <rect x={i * (SQ + 4)} y="-2" width={SQ + 4} height={SQ + 4} fill="transparent" />{sq}</g>
                              : <g key={i}>{sq}</g>;
                          })}
                        </g>
                      )}
                    </g>
                    {id !== 'phone' && (
                      <g class="cursor-pointer" role="button" tabIndex={0} aria-pressed={!gone} transform={`translate(${c.x + (hw + 4) * k} ${c.y - (hh + 4) * k}) scale(${k})`}
                        aria-label={gone ? `Add the ${nodeLabel(id)} back` : `Switch off the ${nodeLabel(id)}`}
                        onClick={() => toggle(id)} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(id); } }}>
                        <circle r="13" fill="var(--color-paper)" stroke={gone ? 'var(--color-accent)' : 'var(--color-ink-3)'} stroke-width="1.5" />
                        <path d={gone ? 'M-5 0h10M0 -5v10' : 'M-4 -4l8 8m0 -8l-8 8'} stroke={gone ? 'var(--color-accent)' : 'var(--color-ink-2)'} stroke-width="2" stroke-linecap="round" />
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>

            <div class="border-t border-rule p-5 lg:border-l lg:border-t-0">
              {lens === 'conn' && solo && (
                <div class="swap">
                  <p class="eyebrow">Just the phone</p>
                  {alone && <p class="mt-3 text-sm leading-relaxed text-ink">{alone}</p>}
                  <button type="button" class="btn mt-4 w-full justify-center" onClick={() => { setOn({ mac: true, server: true }); setNote(''); }}>Bring the computers back</button>
                </div>
              )}
              {lens === 'conn' && !solo && (
                <div>
                  <ul class="flex flex-wrap gap-1.5" aria-label="Moments">
                    {avail.map((x) => (
                      <li key={x.id}><button type="button" class={`pill cursor-pointer ${scn === x.id ? '!border-accent !text-accent' : ''}`} onClick={() => run(x.id)}>{x.name}</button></li>
                    ))}
                  </ul>
                  <div class="mt-5 flex gap-1" aria-hidden="true">
                    {text.map((_, i) => <span key={i} class={`h-1 flex-1 rounded-full transition-colors duration-500 ${i <= step ? 'bg-accent' : 'bg-rule'}`} />)}
                  </div>
                  <p key={scn + step} class="swap mt-3 min-h-[6rem] text-sm leading-relaxed text-ink" aria-live="polite">{text[Math.min(step, text.length - 1)]}</p>
                  {(s.sending || s.stream) && s.uses && (
                    <div class="mt-2">
                      <div class="flex justify-between font-mono text-xs text-ink-3">
                        <span>{s.stream ? `Stream · from ${nodeLabel(s.stream)}` : `Send · over ${pathName(linkInUse)}`}</span><span>{Math.floor(byte)}%</span>
                      </div>
                      <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper-2"><div class="h-full rounded-full bg-accent" style={{ width: `${byte}%` }} /></div>
                    </div>
                  )}
                  {linkInUse && linkInUse !== 'lan' && pathOf(linkInUse) && (
                    <p key={linkInUse} class="swap mt-4 border-t border-rule pt-3 text-xs leading-relaxed text-ink-3">
                      <span class="font-medium text-ink-2">{pathOf(linkInUse)!.name}.</span> {pathOf(linkInUse)!.body}
                    </p>
                  )}
                  {!playing && step < plan.length - 1 && <button type="button" class="btn mt-4 w-full justify-center" onClick={() => run(scn)}>Play</button>}
                  {note && <p class="mt-3 text-xs text-ink-3" aria-live="polite">{note}</p>}
                </div>
              )}
              {lens === 'sync' && (
                <div>
                  <button type="button" class="btn w-full justify-center" disabled={solo} onClick={sendEdit}>Edit a song on the phone</button>
                  <p class="mt-3 font-mono text-xs text-ink-3" aria-live="polite">
                    {solo ? 'no other device to sync with: the edit stays on the phone' : edit === 0 ? 'waiting' : edit === 1 ? `${nodeLabel('phone')}: change logged` : edit === 2 ? `${nodeLabel(first)}: merged, newest wins` : second ? `${nodeLabel(second)}: passed on` : `${nodeLabel(first)}: merged, newest wins`}
                  </p>
                  {sync && <p class="mt-4 text-sm leading-relaxed text-ink-2">{sync}</p>}
                </div>
              )}
              {lens === 'music' && music && (
                <div>
                  <div class="flex flex-col gap-1.5">
                    {music.modes.map((x) => (
                      <label key={x.id} class="flex cursor-pointer items-center gap-2 text-sm">
                        <input type="radio" name="hhmode" checked={mode === x.id} onChange={() => setMode(x.id)} class="accent-[var(--color-accent)]" />{x.name}
                      </label>
                    ))}
                  </div>
                  <p class="mt-4 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-ink-3">
                    <span><span class="mr-1 inline-block size-2.5 rounded-[2px] bg-accent align-middle" />file here</span>
                    <span><span class="mr-1 inline-block size-2.5 rounded-[2px] border border-dashed border-accent align-middle" />cached</span>
                    <span><span class="mr-1 inline-block size-2.5 rounded-[2px] border border-ink-3 align-middle" />streams</span>
                  </p>
                  <p key={note} class="swap mt-4 text-sm font-medium text-ink" aria-live="polite">{note || 'Tap a song under the phone: stream it, keep it, or remove it.'}</p>
                  <details class="mt-4 text-sm text-ink-2">
                    <summary class="cursor-pointer text-xs text-ink-3">How storage works</summary>
                    <p class="mt-2 leading-relaxed">{music.body}</p>
                    {music.rule && <p class="mt-2 leading-relaxed text-ink-3">{music.rule}</p>}
                  </details>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
