import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useSmall } from '../lib/useSmall';

// Auto-play as a demo: a station walks an acoustic map from an anchor track. The rules mirror
// mai_an_flutter/lib/player/autoplay.dart (caps, buffer of 4, removals never come back);
// the copy comes from Mai-An-Lab/docs/site.json (autoplay). The tracks and the map are synthetic.
type Rule = { id: string; name: string; body: string };
type Props = { rules: Rule[]; queue?: string; note?: string };
type Track = { id: number; x: number; y: number; u: number; artist: string; album: string; title: string };

const W = 640, H = 420, BUFFER = 4, WINDOW = 24, ARTIST_CAP = 5, ALBUM_CAP = 1;
const UMBRELLAS = [
  { name: 'Electronic', x: 0.22, y: 0.32 },
  { name: 'Jazz', x: 0.76, y: 0.3 },
  { name: 'Folk', x: 0.5, y: 0.74 },
];

// Deterministic pseudo-random so the map is the same on every visit.
function rng(seed: number) { return () => ((seed = (seed * 48271) % 2147483647) - 1) / 2147483646; }
function makeTracks(): Track[] {
  const r = rng(20261213), out: Track[] = [];
  const letters = 'ABCDEFGHIJKLMNOPQR';
  UMBRELLAS.forEach((u, ui) => {
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2 + r() * 0.8, d = 0.09 + r() * 0.05;
      const ax = u.x + Math.cos(ang) * d * 1.3, ay = u.y + Math.sin(ang) * d;
      const artist = `Artist ${letters[ui * 6 + a]}`;
      for (let al = 0; al < 5; al++) for (let t = 0; t < 2; t++) {
        out.push({ id: out.length, u: ui, artist, album: `${artist} · LP ${al + 1}`, title: `Track ${out.length + 1}`,
          x: ax + (r() - 0.5) * 0.09, y: ay + (r() - 0.5) * 0.1 });
      }
    }
  });
  return out;
}
const dist = (a: Track, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

type St = {
  anchor: number; playing: number; from: number; picks: number[]; buffer: number[];
  history: number[]; banned: number[]; log: string;
};

export default function MaiAnAutoplay({ rules, queue, note }: Props) {
  const T = useMemo(makeTracks, []);
  const k = useSmall() ? 1.8 : 1;

  // Plan the next tracks from `from`: nearest first, inside the anchor's umbrella, never a track twice,
  // within the artist and album caps, and never a removed track.
  const plan = (st: Omit<St, 'buffer' | 'log'>): number[] => {
    const u = T[st.anchor].u, out: number[] = [];
    let at = T[st.from];
    let seen = new Set([...st.history, st.playing, ...st.picks]);
    for (let k = 0; k < BUFFER; k++) {
      const recent = [...st.history, st.playing, ...out].slice(-WINDOW).map((i) => T[i]);
      const ok = (t: Track) => t.u === u && !seen.has(t.id) && !st.banned.includes(t.id)
        && recent.filter((r) => r.artist === t.artist).length < ARTIST_CAP
        && recent.filter((r) => r.album === t.album).length < ALBUM_CAP;
      let cands = T.filter(ok);
      if (!cands.length) { // the genre is played out: start it over
        seen = new Set([st.playing, ...out]);
        cands = T.filter(ok);
        if (!cands.length) break;
      }
      const next = cands.reduce((b, t) => (dist(t, at) < dist(b, at) ? t : b));
      out.push(next.id); at = next;
    }
    return out;
  };

  const start = (id: number, log?: string): St => {
    const base = { anchor: id, playing: id, from: id, picks: [], history: [], banned: [] };
    return { ...base, buffer: plan(base), log: log ?? `Radio started from ${T[id].title} (${T[id].artist}).` };
  };
  const [st, setSt] = useState<St>(() => start(T.findIndex((t) => t.u === 0) + 5, 'Radio started from an anchor track. Pick any dot to start from another.'));

  const advance = (s: St, extra: Partial<St>, log: string): St => {
    const history = [...s.history, s.playing];
    if (s.picks.length) { // your picks play first; the station resumes from where it was
      const [p, ...rest] = s.picks;
      const n = { ...s, ...extra, history, playing: p, picks: rest };
      return { ...n, buffer: plan(n), log };
    }
    const [next, ...rest] = s.buffer;
    if (next === undefined) return s;
    const n = { ...s, ...extra, history, playing: next, from: next, buffer: rest };
    return { ...n, buffer: plan(n), log };
  };
  // On first view the station plays a few tracks by itself, so the walk is seen before anything is clicked.
  const root = useRef<HTMLDivElement>(null);
  const auto = useRef<number[]>([]);
  const stopAuto = () => { auto.current.forEach((t) => window.clearTimeout(t)); auto.current = []; };
  useEffect(() => {
    if (!root.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      for (let i = 1; i <= 3; i++) auto.current.push(window.setTimeout(next, 1600 * i));
    }, { threshold: 0.5 });
    io.observe(root.current);
    return () => { io.disconnect(); stopAuto(); };
  }, []);
  function next() {
    setSt((s) => advance(s, {}, s.picks.length
      ? `Now playing your pick, ${T[s.picks[0]].title}. Auto-play carries on after it.`
      : `Now playing ${T[s.buffer[0] ?? s.playing].title}: the nearest unplayed track that fits the caps.`));
  }
  const remove = (id: number) => setSt((s) => {
    const n = { ...s, banned: [...s.banned, id], buffer: s.buffer.filter((b) => b !== id) };
    return { ...n, buffer: plan(n), log: `Removed ${T[id].title}: it won't be offered again this session.` };
  });
  const pick = () => setSt((s) => {
    const other = T.find((t) => t.u !== T[s.anchor].u && ![...s.history, s.playing, ...s.picks].includes(t.id) && t.id % 5 === (s.picks.length + s.history.length) % 5)!;
    return { ...s, picks: [...s.picks, other.id], log: `You queued ${other.title}. Your picks play before auto-play.` };
  });

  const X = (t: { x: number }) => t.x * W, Y = (t: { y: number }) => t.y * H;
  const u = T[st.anchor].u;
  const route = [T[st.from], ...st.buffer.map((i) => T[i])];
  const row = (id: number, tag: string, rm?: boolean) => (
    <li key={tag + id} class="flex items-center gap-3 py-2">
      <span class="w-16 flex-none font-mono text-[0.65rem] uppercase tracking-wide text-ink-3">{tag}</span>
      <span class="min-w-0 flex-1 truncate text-sm"><span class="text-ink">{T[id].title}</span> <span class="text-ink-3">· {T[id].artist}</span></span>
      {rm && <button type="button" class="flex-none rounded-full px-2 text-ink-3 hover:text-accent" aria-label={`Remove ${T[id].title}`} onClick={() => { stopAuto(); remove(id); }}>×</button>}
    </li>
  );

  return (
    <div ref={root} class="card overflow-hidden">
      <div class="flex items-center gap-2 border-b border-rule px-4 py-3">
        <span class="text-sm text-ink-2">Tap any dot to start a station from it</span>
        <span class="demo-tag ml-auto">Illustration</span>
      </div>
      <div class="grid lg:grid-cols-[1fr_22rem]">
        <div class="relative">
          <svg viewBox={`0 0 ${W} ${H}`} class="block h-auto w-full" role="img"
            aria-label={`An acoustic map of synthetic tracks in three genre umbrellas. The station plays ${T[st.playing].title} and plans ${st.buffer.length} more.`}>
            <defs><pattern id="apdots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="var(--color-rule)" /></pattern></defs>
            <rect width={W} height={H} fill="url(#apdots)" />
            {UMBRELLAS.map((m, i) => (
              <text key={m.name} x={m.x * W} y={m.y * H - 70} text-anchor="middle" font-family="var(--font-mono)" font-size={12 * k}
                fill={i === u ? 'var(--color-ink)' : 'var(--color-ink-3)'} opacity={i === u ? 1 : 0.6}>{m.name.toLowerCase()}{i === u ? ' · this station' : ''}</text>
            ))}
            {T.map((t) => {
              const played = st.history.includes(t.id), banned = st.banned.includes(t.id);
              return banned
                ? <path key={t.id} d={`M${X(t) - 4} ${Y(t) - 4}l8 8m0 -8l-8 8`} stroke="var(--color-ink-3)" stroke-width="1.5" />
                : <circle key={t.id} cx={X(t)} cy={Y(t)} r={played ? 3.5 : 4.5} class="cursor-pointer"
                  fill={played ? 'var(--color-ink-3)' : t.u === u ? 'var(--color-ink-2)' : 'var(--color-rule)'}
                  onClick={() => { stopAuto(); setSt(start(t.id)); }}><title>{`${t.title} · ${t.artist}: start radio here`}</title></circle>;
            })}
            <polyline points={route.map((t) => `${X(t)},${Y(t)}`).join(' ')} fill="none" stroke="var(--color-accent)" stroke-width="2" stroke-dasharray="5 5" class="flow" />
            <circle cx={X(T[st.anchor])} cy={Y(T[st.anchor])} r="15" fill="none" stroke="var(--color-ink)" stroke-width="1.5" stroke-dasharray="3 3" />
            <g class="glide" style={{ transform: `translate(${X(T[st.playing])}px, ${Y(T[st.playing])}px)` }}>
              <circle r="8" fill="var(--color-accent)" />
              <circle r="8" fill="none" stroke="var(--color-accent)" stroke-width="2">
                <animate attributeName="r" from="8" to="22" dur="1.6s" repeatCount="indefinite" />
                <animate attributeName="opacity" from=".8" to="0" dur="1.6s" repeatCount="indefinite" />
              </circle>
            </g>
            {st.buffer.map((i, n) => (
              <g key={i} class="fade-in">
                <circle cx={X(T[i])} cy={Y(T[i])} r={10 * k} fill="var(--color-paper)" stroke="var(--color-accent)" stroke-width="2" />
                <text x={X(T[i])} y={Y(T[i]) + 4 * k} text-anchor="middle" font-family="var(--font-mono)" font-size={11 * k} fill="var(--color-accent)">{n + 1}</text>
              </g>
            ))}
          </svg>
          <p class="px-3 pb-2 font-mono text-[0.65rem] text-ink-3 sm:absolute sm:bottom-0 sm:left-0">dashed ring: where the station started · numbers: what plays next</p>
        </div>

        <div class="border-t border-rule p-5 lg:border-l lg:border-t-0">
          <p class="eyebrow">Queue</p>
          <ol class="mt-2 divide-y divide-rule border-y border-rule">
            {row(st.playing, 'playing')}
            {st.picks.map((p) => row(p, 'your pick'))}
            {st.buffer.map((b) => row(b, 'auto-play', true))}
          </ol>
          <div class="mt-4 grid grid-cols-2 gap-2">
            <button type="button" class="btn justify-center !px-2 text-sm" onClick={() => { stopAuto(); next(); }}>Next track</button>
            <button type="button" class="btn justify-center !px-2 text-sm" onClick={() => { stopAuto(); pick(); }}>Add a pick</button>
          </div>
          <p key={st.log} class="swap mt-3 min-h-10 text-sm text-ink" aria-live="polite">{st.log}</p>
          {queue && <p class="mt-2 text-xs leading-relaxed text-ink-3">{queue}</p>}
        </div>
      </div>

      <details class="border-t border-rule px-4 py-3">
        <summary class="cursor-pointer text-sm text-ink-2">How it decides</summary>
        <ul class="mt-3 grid gap-4 pb-1 sm:grid-cols-2">
          {rules.map((r) => (
            <li key={r.id}>
              <p class="text-sm font-medium">{r.name}</p>
              <p class="mt-1 text-xs leading-relaxed text-ink-3">{r.body}</p>
            </li>
          ))}
        </ul>
      </details>
      {note && <p class="border-t border-rule px-4 py-3 text-xs text-ink-3">{note}</p>}
    </div>
  );
}
