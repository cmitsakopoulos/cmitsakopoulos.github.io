import { useEffect, useRef, useState } from 'preact/hooks';

// The Companion's reel, the laptop counterpart of the phone's: live screenshots inside a drawn laptop.
// Screenshots stay calm and crisp at 100% scale and cross-fade gently; clicking a line holds that screen.
export type DeskShot = { src: string; alt: string; width: number; height: number };
type Step = { shot: string };
type Beat = { line: string; sub: string; steps: Step[] };

const BEATS: Beat[] = [
  { line: 'Home', sub: 'New releases from the artists you follow, your playlists and what just arrived, with the phone’s link at the top.',
    steps: [{ shot: 'home' }] },
  { line: 'Hub', sub: 'Every device in the household and how each pair is linked. The Music view shows which songs only one device holds.',
    steps: [{ shot: 'hub' }, { shot: 'hub-music' }] },
  { line: 'Library', sub: 'The same library as the phone, counted on both, by album, artist, genre or playlist.',
    steps: [{ shot: 'library' }, { shot: 'lib-genres' }] },
  { line: 'Tools', sub: 'Fix tags, artwork and lyrics in bulk, or ask Jarvis to play, queue or look something up.',
    steps: [{ shot: 'tools' }, { shot: 'tools-jarvis' }] },
  { line: 'Sound', sub: 'A ten-band equaliser, set here and heard live on the phone.',
    steps: [{ shot: 'sound' }] },
  { line: 'Settings', sub: 'The phone’s settings and the computer’s, in one place, grouped by what they apply to.',
    steps: [{ shot: 'settings' }] },
];
const STEPS = BEATS.flatMap((b, bi) => b.steps.map((s) => ({ ...s, beat: bi })));
const MS = 3400;

export default function MaiAnDesk({ shots }: { shots: Record<string, DeskShot> }) {
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [live, setLive] = useState(false);
  const [held, setHeld] = useState(false);
  const [open, setOpen] = useState(false); // the lid opens once, the first time it is seen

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
    const id = window.setInterval(() => setStep((s) => (s + 1) % STEPS.length), MS);
    return () => window.clearInterval(id);
  }, [live, held]);

  const cur = STEPS[step];
  // Keep live screenshots calm and crisp at 100% scale (no automatic zooming or jumping cursor).
  const beat = cur.beat;

  return (
    <div ref={root} class="card tile grid items-center gap-10 overflow-hidden p-6 md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] md:p-12">
      {/* the laptop */}
      <div class="desk" aria-hidden="true">
        <div class={`desk-lid ${open ? 'is-open' : ''} rounded-t-[1rem] border border-black/40 bg-[#0c0d0f] p-[1.6%] pb-[2.4%] shadow-sm`}>
          <span class="mx-auto mb-[0.9%] block size-1 rounded-full bg-white/20" />
          <div class="relative aspect-[1400/900] overflow-hidden rounded-[3px] bg-[#f4f4f6]">
            {STEPS.map((s, k) => {
              const sh = shots[s.shot];
              return sh && (
                <img key={s.shot} src={sh.src} alt="" width={sh.width} height={sh.height} loading={k === 0 ? 'eager' : 'lazy'} decoding="async"
                  class={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${k === step ? 'opacity-100' : 'opacity-0'}`} />
              );
            })}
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
                onClick={() => { setStep(STEPS.findIndex((s) => s.beat === i)); setHeld(true); }}>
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
