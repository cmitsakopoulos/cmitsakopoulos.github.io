import { useEffect, useRef, useState } from 'preact/hooks';

// The Companion's reel, the laptop counterpart of the phone's: live screenshots inside a drawn laptop. A pointer
// clicks through the app's own navigation, each screen eases in on the part worth seeing, then the pointer moves on.
// It runs only while on screen and never for reduced motion; a click on a line holds that screen. Positions are percentages of the 1400×900
// screenshots (the nav sits in the same place on every page).
export type DeskShot = { src: string; alt: string; width: number; height: number };
type Step = { shot: string; click: [number, number]; focus: [number, number, number] }; // focus: x%, y%, zoom
type Beat = { line: string; sub: string; steps: Step[] };

const NAV = { home: [63.8, 3], library: [70, 3], hub: [76.1, 3], tools: [81.7, 3], sound: [87.9, 3], settings: [93, 3] } as const;
const BEATS: Beat[] = [
  { line: 'Home', sub: 'New releases from the artists you follow, your playlists and what just arrived, with the phone’s link at the top.',
    steps: [{ shot: 'home', click: [...NAV.home], focus: [30, 34, 1.22] }] },
  { line: 'Hub', sub: 'Every device in the household and how each pair is linked. The Music view shows which songs only one device holds.',
    steps: [{ shot: 'hub', click: [...NAV.hub], focus: [24, 47, 1.45] }, { shot: 'hub-music', click: [23.9, 25.8], focus: [10, 46, 1.5] }] },
  { line: 'Library', sub: 'The same library as the phone, counted on both, by album, artist, genre or playlist.',
    steps: [{ shot: 'library', click: [...NAV.library], focus: [25, 22, 1.2] }, { shot: 'lib-genres', click: [90.3, 10], focus: [30, 40, 1.18] }] },
  { line: 'Tools', sub: 'Fix tags, artwork and lyrics in bulk, or ask Jarvis to play, queue or look something up.',
    steps: [{ shot: 'tools', click: [...NAV.tools], focus: [60, 40, 1.25] }, { shot: 'tools-jarvis', click: [78.2, 10], focus: [50, 52, 1.3] }] },
  { line: 'Sound', sub: 'A ten-band equaliser, set here and heard live on the phone.',
    steps: [{ shot: 'sound', click: [...NAV.sound], focus: [50, 30, 1.45] }] },
  { line: 'Settings', sub: 'The phone’s settings and the computer’s, in one place, grouped by what they apply to.',
    steps: [{ shot: 'settings', click: [...NAV.settings], focus: [30, 30, 1.2] }] },
];
const STEPS = BEATS.flatMap((b, bi) => b.steps.map((s) => ({ ...s, beat: bi })));
const MS = 3400;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export default function MaiAnDesk({ shots }: { shots: Record<string, DeskShot> }) {
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [t, setT] = useState(0.5); // a still of Home until it runs
  const [live, setLive] = useState(false);
  const [held, setHeld] = useState(false);
  const [open, setOpen] = useState(false); // the lid opens once, the first time it is seen
  const stop = useRef(false);

  useEffect(() => {
    if (!root.current) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) { setOpen(true); return; }
    const io = new IntersectionObserver(([e]) => { setLive(e.isIntersecting); if (e.isIntersecting) setOpen(true); }, { threshold: 0.35 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!live || held) return;
    stop.current = false;
    let s = step, start = performance.now() - t * MS, raf = 0;
    const tick = (now: number) => {
      if (stop.current) return;
      let p = (now - start) / MS;
      if (p >= 1) { s = (s + 1) % STEPS.length; setStep(s); start = now; p = 0; }
      setT(p); raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live, held]);

  const cur = STEPS[step], next = STEPS[(step + 1) % STEPS.length];
  const running = live && !held;
  // Zoom in on the step's focus, hold, ease back out; then the pointer travels to the next click.
  const z = running ? 1 + (cur.focus[2] - 1) * (ease(seg(t, 0.1, 0.42)) - ease(seg(t, 0.58, 0.78))) : 1;
  const m = running ? ease(seg(t, 0.8, 0.94)) : 0;
  const px = cur.click[0] + (next.click[0] - cur.click[0]) * m, py = cur.click[1] + (next.click[1] - cur.click[1]) * m;
  const cursorOn = running ? t < 0.1 || t > 0.74 : true;
  const pressed = running && t > 0.95;
  const beat = cur.beat;

  return (
    <div ref={root} class="card tile grid items-center gap-10 overflow-hidden p-6 md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] md:p-12">
      {/* the laptop */}
      <div class="desk" aria-hidden="true">
        <div class={`desk-lid ${open ? 'is-open' : ''} rounded-t-[1rem] border border-black/40 bg-[#0c0d0f] p-[1.6%] pb-[2.4%] shadow-sm`}>
          <span class="mx-auto mb-[0.9%] block size-1 rounded-full bg-white/20" />
          <div class="relative aspect-[1400/900] overflow-hidden rounded-[3px] bg-[#f4f4f6]">
            <div class="absolute inset-0" style={{ transform: `scale(${z})`, transformOrigin: `${cur.focus[0]}% ${cur.focus[1]}%` }}>
              {STEPS.map((s, k) => {
                const sh = shots[s.shot];
                return sh && (
                  <img key={s.shot} src={sh.src} alt="" width={sh.width} height={sh.height} loading={k === 0 ? 'eager' : 'lazy'} decoding="async"
                    class={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${k === step ? 'opacity-100' : 'opacity-0'}`} />
                );
              })}
            </div>
            <span class="desk-cursor" style={{ left: `${px}%`, top: `${py}%`, opacity: cursorOn ? 1 : 0 }}>
              {pressed && <span class="desk-click" />}
              <svg viewBox="0 0 16 20" class={`h-[18px] w-auto drop-shadow transition-transform duration-150 ${pressed ? 'scale-90' : ''}`}>
                <path d="M1 1v15l4-3.6 2.6 6 2.6-1.1-2.6-6H13z" fill="#111" stroke="#fff" stroke-width="1.3" stroke-linejoin="round" />
              </svg>
            </span>
          </div>
        </div>
        <div class="desk-base mx-[-5%] h-[0.9rem] rounded-b-[0.9rem] border border-t-0 border-rule bg-gradient-to-b from-paper-2 to-rule">
          <span class="mx-auto block h-1 w-[14%] rounded-b-md bg-rule" />
        </div>
      </div>

      <div>
        <p class="mb-6 flex flex-wrap items-center gap-3">
          <span class="demo-tag">Live screenshots</span>
          {held && <button type="button" class="pill cursor-pointer" onClick={() => setHeld(false)}>Play again</button>}
        </p>
        <ol class="space-y-3">
          {BEATS.map((b, i) => (
            <li key={i}>
              <button type="button" class="group block text-left" aria-current={i === beat}
                onClick={() => { stop.current = true; setStep(STEPS.findIndex((s) => s.beat === i)); setT(0.5); setHeld(true); }}>
                <span class={`block font-serif text-3xl tracking-tight transition-colors duration-500 md:text-4xl ${i === beat ? 'text-ink' : 'text-ink-3/50 group-hover:text-ink-3'}`}>{b.line}</span>
                <span class={`block max-w-md overflow-hidden text-sm text-ink-2 transition-all duration-500 md:text-base ${i === beat ? 'mt-1 max-h-24 opacity-100' : 'max-h-0 opacity-0'}`}>{b.sub}</span>
              </button>
            </li>
          ))}
        </ol>
        <p class="sr-only" aria-live="polite">{shots[cur.shot]?.alt}</p>
      </div>
    </div>
  );
}
