import { Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

// The shared catalogue as one picture: three devices above, the one catalogue they all hold below. The catalogue
// records every song and which devices hold its file, so each device lists every song and greys the ones it
// doesn't hold. Four moments loop: the same list everywhere; an edit on the Mac reaching the others; a grey song on
// the phone streaming from the server; Keep on this device making it the phone's own. Songs are shapes, not names.
// An illustration of the behaviour, not live data.
type Dev = 'phone' | 'mac' | 'server';
const DEVS: { id: Dev; name: string; icon: string }[] = [
  { id: 'phone', name: 'Phone', icon: 'M8 2h8v20H8zM11 19h2' },
  { id: 'mac', name: 'Mac', icon: 'M4 5h16v10H4zM2 19h20' },
  { id: 'server', name: 'Server', icon: 'M4 4h16v6H4zM4 14h16v6H4zM7 7h.01M7 17h.01' },
];
const SONGS: { hue: number; w: [number, number]; on: Dev[] }[] = [
  { hue: 18, w: [72, 44], on: ['phone', 'mac', 'server'] },
  { hue: 200, w: [58, 36], on: ['mac', 'server'] },
  { hue: 280, w: [80, 50], on: ['phone'] },
  { hue: 140, w: [64, 40], on: ['server'] },
  { hue: 45, w: [52, 30], on: ['phone', 'server'] },
];
const EDITED = 1, STREAMED = 3;
const MOMENTS = [
  { line: 'One catalogue', sub: 'Every device holds the same SQLite catalogue: every song and field, playlists, play history and audio analysis. Files stay where they are.' },
  { line: 'Edit anywhere', sub: 'Change a tag on the Mac and the change reaches every device, field by field, through whichever devices are connected.' },
  { line: 'Grey means elsewhere', sub: 'A song this device doesn’t hold shows grey and says where it is. Play it and it streams from a device that has it, in its original quality.' },
  { line: 'Keep it here', sub: 'Keep on this device turns the streamed copy into the phone’s own, and the catalogue records it for everyone.' },
];
const MS = 4200;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

const Icon = ({ d, cls = 'size-3.5' }: { d: string; cls?: string }) => (
  <svg viewBox="0 0 24 24" class={cls} fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={d} /></svg>
);

export default function MaiAnCatalogue() {
  const root = useRef<HTMLDivElement>(null);
  const [mo, setMo] = useState(0);
  const [t, setT] = useState(1);
  const [live, setLive] = useState(false);
  const [held, setHeld] = useState(false);
  const stop = useRef(false);

  useEffect(() => {
    if (!root.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { threshold: 0.35 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!live || held) return;
    stop.current = false;
    let k = mo, start = performance.now() - (t >= 1 ? 0 : t) * MS, raf = 0;
    if (t >= 1) { k = 0; setMo(0); }
    const tick = (now: number) => {
      if (stop.current) return;
      let p = (now - start) / MS;
      if (p >= 1) { k = (k + 1) % MOMENTS.length; setMo(k); start = now; p = 0; }
      setT(p); raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live, held]);

  const p = held || !live ? 1 : t;
  // Moment 1: the edit leaves the Mac (to 0.35), reaches the catalogue, then every device (0.35–0.7).
  const editOut = mo === 1 ? clamp(p / 0.35) : 0, editIn = mo === 1 ? clamp((p - 0.35) / 0.35) : 0;
  const edited = mo > 1 || (mo === 1 && editIn >= 1);
  const editedAt = (d: Dev) => mo > 1 || (mo === 1 && (d === 'mac' ? p > 0.08 : editIn >= 1));
  // Moment 2: the phone taps the grey song, then it streams from the server. Moment 3: it is kept.
  const streaming = mo === 2 && p > 0.25;
  const kept = mo === 3 && p > 0.3;
  const holds = (i: number, d: Dev) => SONGS[i].on.includes(d) || (i === STREAMED && d === 'phone' && kept);

  return (
    <div ref={root} class="card tile overflow-hidden p-5 md:p-10">
      <div class="relative">
        {/* the stream: an arc over the cards, from the server to the phone */}
        <svg viewBox="0 0 300 30" preserveAspectRatio="none" class="h-7 w-full overflow-visible md:h-9" aria-hidden="true">
          <path d="M250 30 C 230 2, 70 2, 50 30" fill="none" stroke="currentColor" class={`text-accent transition-opacity duration-500 ${streaming ? 'opacity-100' : 'opacity-0'}`}
            stroke-width="2.2" stroke-dasharray="6 5" vector-effect="non-scaling-stroke" style={{ animation: streaming ? 'cat-flow .9s linear infinite' : undefined }} />
        </svg>
        <span class={`absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-accent/40 bg-paper px-2.5 py-0.5 font-mono text-[0.6rem] text-accent transition-opacity duration-500 sm:text-xs ${streaming ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true">streaming from the server</span>

        <div class="grid grid-cols-3 gap-2 sm:gap-4">
          {DEVS.map((d) => (
            <div key={d.id} class={`rounded-xl border bg-paper p-2 transition-colors duration-500 sm:p-3 ${mo === 1 && d.id === 'mac' && editOut < 1 ? 'border-accent' : 'border-rule'}`}>
              <p class="flex items-center gap-1.5 text-xs font-medium text-ink sm:text-sm"><Icon d={d.icon} />{d.name}</p>
              <ul class="mt-2 space-y-1.5 sm:space-y-2">
                {SONGS.map((s, i) => {
                  const has = holds(i, d.id);
                  const playing = d.id === 'phone' && i === STREAMED && (streaming || (mo === 3 && !kept));
                  const tapped = d.id === 'phone' && i === STREAMED && mo === 2 && p > 0.12 && p < 0.3;
                  const fresh = i === EDITED && editedAt(d.id);
                  return (
                    <li key={i} class={`flex items-center gap-1.5 rounded-md px-1 py-0.5 transition-all duration-500 ${has ? '' : 'opacity-40 grayscale'} ${tapped ? 'bg-accent/15' : playing ? 'bg-accent/10' : ''} ${fresh && mo === 1 ? 'bg-accent/10' : ''}`}>
                      <span class="size-3.5 flex-none rounded-[3px] sm:size-4" style={{ background: `linear-gradient(135deg, hsl(${s.hue} 70% 62%), hsl(${s.hue + 30} 60% 42%))` }} />
                      <span class="min-w-0 flex-1 space-y-1">
                        <span class="block h-1 rounded-full bg-ink/70 transition-all duration-500" style={{ width: `${fresh ? s.w[0] - 18 : s.w[0]}%` }} />
                        <span class="block h-1 rounded-full bg-ink/25" style={{ width: `${s.w[1]}%` }} />
                      </span>
                      {playing ? (
                        <span class="flex h-2.5 flex-none items-end gap-px" aria-hidden="true">
                          {[0, 1, 2].map((b) => <span key={b} class="cat-eq w-0.5 rounded-full bg-accent" style={{ animationDelay: `${b * 0.15}s` }} />)}
                        </span>
                      ) : !has && (
                        <span class="hidden flex-none font-mono text-[0.55rem] text-ink-3 sm:inline">{s.on.includes('server') ? 'server' : s.on[0]}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        {/* the links down to the one catalogue, with the edit travelling along them */}
        <div class="relative h-10 sm:h-12" aria-hidden="true">
          {DEVS.map((d, k) => {
            const x = `${(k * 2 + 1) * (100 / 6)}%`;
            const dot = d.id === 'mac' ? (editOut > 0 && editOut < 1 ? 1 - editOut : null) : editIn > 0 && editIn < 1 ? editIn : null;
            return (
              <span key={d.id} class="absolute inset-y-0 w-px bg-rule" style={{ left: x }}>
                {dot !== null && <span class="absolute -left-[3px] size-[7px] rounded-full bg-accent" style={{ top: `${dot * 100}%` }} />}
              </span>
            );
          })}
        </div>

        <div class={`mx-auto max-w-xl rounded-xl border bg-paper-2 p-3 transition-colors duration-500 sm:p-4 ${mo === 1 && editOut >= 1 && editIn < 1 ? 'border-accent' : 'border-rule'}`}>
          <p class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-medium text-ink">
            <Icon d="M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" cls="size-4 text-accent" />
            The catalogue <span class="whitespace-nowrap font-mono text-xs font-normal text-ink-3">SQLite · on every device</span>
          </p>
          <div class="mt-3 grid grid-cols-[1fr_repeat(3,2.75rem)] gap-x-2 gap-y-1.5 text-[0.65rem] sm:grid-cols-[1fr_repeat(3,3.5rem)] sm:text-xs">
            <span class="text-ink-3">Song</span>
            {DEVS.map((d) => <span key={d.id} class="text-center text-ink-3">{d.name}</span>)}
            {SONGS.map((s, i) => (
              <Fragment key={i}>
                <span class="flex items-center gap-1.5">
                  <span class="size-3 flex-none rounded-[3px]" style={{ background: `linear-gradient(135deg, hsl(${s.hue} 70% 62%), hsl(${s.hue + 30} 60% 42%))` }} />
                  <span class={`block h-1 rounded-full bg-ink/60 transition-all duration-500 ${i === EDITED && mo === 1 && editOut >= 1 && editIn < 1 ? 'bg-accent' : ''}`}
                    style={{ width: `${i === EDITED && (edited || (mo === 1 && editOut >= 1)) ? s.w[0] - 18 : s.w[0]}%` }} />
                </span>
                {DEVS.map((d) => (
                  <span key={`${i}${d.id}`} class="grid place-items-center">
                    <span class={`size-2 rounded-full border transition-all duration-500 ${holds(i, d.id) ? 'border-accent bg-accent' : 'border-ink-3/50'} ${i === STREAMED && d.id === 'phone' && kept && mo === 3 && p < 0.6 ? 'scale-150' : ''}`} />
                  </span>
                ))}
              </Fragment>
            ))}
          </div>
        </div>
      </div>

      <div class="mt-8 flex flex-wrap items-center gap-3">
        <span class="demo-tag">Illustration</span>
        {held && <button type="button" class="pill cursor-pointer" onClick={() => setHeld(false)}>Play again</button>}
      </div>
      <ol class="mt-4 grid gap-x-6 gap-y-3 sm:gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
        {MOMENTS.map((m, i) => (
          <li key={i}>
            <button type="button" class="group block w-full text-left" aria-current={i === mo}
              onClick={() => { stop.current = true; setMo(i); setT(1); setHeld(true); }}>
              <span class="block h-0.5 overflow-hidden rounded-full bg-rule">
                <span class="block h-full bg-accent" style={{ width: i < mo ? '100%' : i === mo ? `${p * 100}%` : '0%', opacity: i < mo ? 0.4 : 1 }} />
              </span>
              <span class={`mt-2 block text-lg transition-colors ${i === mo ? 'text-ink' : 'text-ink-3 group-hover:text-ink-2'}`}>{m.line}</span>
              <span class={`mt-1 text-sm leading-relaxed transition-colors ${i === mo ? 'block text-ink-2' : 'hidden text-ink-3/70 sm:block'}`}>{m.sub}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
