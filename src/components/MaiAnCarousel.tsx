import { useEffect, useRef, useState } from 'preact/hooks';

// The screenshots as one carousel: a scroll-snapped track (swipe and trackpad work natively), arrows, and captioned
// tabs whose bar fills while a slide is shown. It advances by itself only while on screen, not hovered or focused,
// and never for reduced motion. The first slide keeps the hero's view-transition name, so the home card morphs into it.
type Shot = { src: string; alt: string; caption?: string; width: number; height: number };
const DWELL = 6000;

export default function MaiAnCarousel({ shots }: { shots: Shot[] }) {
  const track = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(false);
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(false);
  const n = shots.length;

  useEffect(() => setAuto(!window.matchMedia('(prefers-reduced-motion: reduce)').matches && n > 1), [n]);
  useEffect(() => {
    if (!root.current) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.4 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);

  const go = (k: number) => {
    const t = track.current; if (!t) return;
    const j = (k + n) % n;
    t.scrollTo({ left: j * t.clientWidth, behavior: 'smooth' });
    setI(j);
  };
  // The slide in view decides the index, whether it got there by a button, a swipe or the keyboard.
  const onScroll = () => {
    const t = track.current; if (!t) return;
    const j = Math.round(t.scrollLeft / t.clientWidth);
    if (j !== i) setI(j);
  };

  const running = auto && seen && !held;
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => go(i + 1), DWELL);
    return () => window.clearTimeout(t);
  }, [running, i]);

  return (
    <div ref={root} class="carousel" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}
      onFocusIn={() => setHeld(true)} onFocusOut={() => setHeld(false)} aria-roledescription="carousel" aria-label="Screenshots">
      <div class="relative">
        <div ref={track} onScroll={onScroll} class="carousel-track flex snap-x snap-mandatory overflow-x-auto rounded-xl border border-rule bg-paper-2 shadow-sm"
          tabIndex={0} onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); } }}>
          {shots.map((s, k) => (
            <figure key={s.src} class="w-full shrink-0 snap-center" aria-roledescription="slide" aria-label={`${k + 1} of ${n}`} aria-hidden={k !== i}>
              <img src={s.src} alt={s.alt} width={s.width} height={s.height} loading={k === 0 ? 'eager' : 'lazy'}
                class={`carousel-img block h-auto w-full ${k === i ? 'is-on' : ''}`} style={k === 0 ? { viewTransitionName: 'mai-img' } : undefined} />
            </figure>
          ))}
        </div>
        {n > 1 && (['prev', 'next'] as const).map((d) => (
          <button key={d} type="button" aria-label={d === 'prev' ? 'Previous screenshot' : 'Next screenshot'} onClick={() => go(i + (d === 'prev' ? -1 : 1))}
            class={`carousel-arrow absolute top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full border border-rule bg-paper/90 text-ink shadow-sm backdrop-blur sm:grid ${d === 'prev' ? 'left-3' : 'right-3'}`}>
            <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d={d === 'prev' ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} />
            </svg>
          </button>
        ))}
      </div>

      {n > 1 && (
        <ol class="mt-4 grid gap-x-4 gap-y-3" style={{ gridTemplateColumns: `repeat(${Math.min(n, 6)}, minmax(0, 1fr))` }}>
          {shots.map((s, k) => (
            <li key={s.src}>
              <button type="button" onClick={() => go(k)} aria-current={k === i} class="group block w-full text-left">
                <span class="block h-0.5 overflow-hidden rounded-full bg-rule">
                  <span key={`${k}-${i}-${running}`} class={`block h-full bg-accent ${k === i ? (running ? 'carousel-fill' : 'w-full') : k < i ? 'w-full opacity-40' : 'w-0'}`}
                    style={k === i && running ? { animationDuration: `${DWELL}ms` } : undefined} />
                </span>
                <span class={`mt-2 hidden text-sm leading-snug transition-colors sm:block ${k === i ? 'text-ink' : 'text-ink-3 group-hover:text-ink-2'}`}>{s.caption ?? s.alt}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      <p class="mt-3 text-sm text-ink-2 sm:hidden" aria-live="polite">{shots[i]?.caption ?? shots[i]?.alt}</p>
    </div>
  );
}
