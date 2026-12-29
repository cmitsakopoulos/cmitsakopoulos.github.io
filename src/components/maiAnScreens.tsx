import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { ACCENT, GLYPH, ON_ACCENT, bar, clamp, cover, icon, levels, tabs } from './maiAnKit';

// The phone app's screens, as mai_an_flutter draws them, for both demos: the player and its dial (player_controls.dart),
// the queue sheet with its List and its road (queue_sheet.dart, queue_road.dart), the Hub with its stage (hub_stage.dart,
// friends_orbit.dart) and a chat (chat_page.dart). Each is a plain function of its size and of the moment it shows, in
// the units of a phone about 237 wide; <Fit> scales them to the phone they are in, so the small one stays in proportion.
type Pt = { x: number; y: number };
type Style = Record<string, string>;
export const GREEN = '#30D158', DIM = '#8e8e93', LINE = '#38383a', CARD = '#1c1c1e';
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
const mid = (a: Pt, b: Pt, f: number): Pt => ({ x: mix(a.x, b.x, f), y: mix(a.y, b.y, f) });
export const ease = (f: number) => { const x = clamp(f); return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
/** 0 before `from`, 1 after `to`, eased between. */
export const span = (t: number, from: number, to: number) => ease((t - from) / (to - from));

/** Measures itself and lays its screen out for that shape. Narrow phones get a smaller scale, not smaller words only. */
export function Fit({ init, children }: { init: [number, number]; children: (w: number, h: number) => ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);
  const [[pw, ph], set] = useState(init);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const look = () => { const w = el.clientWidth, h = el.clientHeight; if (w && h) set((o) => (o[0] === w && o[1] === h ? o : [w, h])); };
    look();
    const ro = new ResizeObserver(look);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const w = 90 + pw * 0.62, k = pw / w;
  return (
    <div ref={ref} class="absolute inset-0 overflow-hidden">
      <div class="absolute left-0 top-0" style={{ width: `${w}px`, height: `${ph / k}px`, transform: `scale(${k})`, transformOrigin: '0 0' }}>{children(w, ph / k)}</div>
    </div>
  );
}

// ── Small parts ──
const box = (x: number, y: number, w: number, h: number): Style => ({ position: 'absolute', left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
/** Centred on a point. */
const on = (p: Pt, size: number): Style => box(p.x - size / 2, p.y - size / 2, size, size);
const tap = (p: Pt, show: boolean) => show && <span class="absolute z-30 animate-ping rounded-full" style={{ ...on(p, 26), background: `${ACCENT}99` }} />;
const SPEAKER = 'M4 1.5h8v13H4zM8 11.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 4.2h.01', QUEUE = 'M2 4h8M2 8h8M2 12h5M13 4v7a1.5 1.5 0 1 1-1.5-1.5';
const TURN = { left: 'M18 19v-6a3 3 0 0 0-3-3H6M10.5 5.5 6 10l4.5 4.5', right: 'M6 19v-6a3 3 0 0 1 3-3h9M13.5 5.5 18 10l-4.5 4.5', ahead: 'M12 19V5M6.5 10.5 12 5l5.5 5.5' };
const turn = (k: keyof typeof TURN, size: number, c: string) => (
  <svg viewBox="0 0 24 24" class="flex-none" width={size} height={size} fill="none" stroke={c} stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d={TURN[k]} /></svg>
);
const PERSON = 'M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 14c.4-3 2.8-4.6 6-4.6s5.6 1.6 6 4.6z';
export const CHAT = 'M2 3h9v6H5.5L3 11V9H2zM13 6h1.5v6H13.5v2L11 12H6.5v-1';
const PARTY = 'M2 14 5.5 5.5l5 5zM10 5.5c0-1.5.8-2.5 2.2-2.5M11.5 8c1-.8 2-.8 3-.2M8 2.5v1M13.5 5.5h.01';

/** Previous, play and next as the queue sheet has them. */
const transport = (w: number, y: number) => (
  <div class="flex items-center justify-center gap-5" style={box(0, y, w, 32)}>
    {icon(GLYPH.prev, 'size-3.5 text-white', true)}
    <span class="grid size-8 place-items-center rounded-full" style={{ background: ACCENT, color: ON_ACCENT }}>{icon(GLYPH.pause, 'size-4', true)}</span>
    {icon(GLYPH.next, 'size-3.5 text-white', true)}
  </div>
);

/** The mini player over the dock: cover, play and next, and how far the song is along its bottom edge. */
export const miniBar = (hue: number, at: number, { playing = true, auto = false } = {}) => (
  <div class="absolute inset-x-2.5 bottom-[3.1rem] overflow-hidden rounded-[1.1rem] border border-white/10 bg-[#1c1c1e]/95 backdrop-blur">
    <div class="flex items-center gap-2 p-1.5 pb-2">
      <span class="size-8 flex-none rounded-lg" style={{ ...cover(hue), boxShadow: auto ? `0 0 0 1.5px ${ACCENT}` : undefined }} />
      <span class="min-w-0 flex-1 space-y-1">{bar(64, 'bg-white/80')}{bar(40)}</span>
      <span class="flex" style={{ color: ACCENT }}>{icon(playing ? GLYPH.pause : GLYPH.play, 'size-4', true)}</span>
      <span class="mr-1 flex">{icon(GLYPH.next, 'size-3.5 text-white/90', true)}</span>
    </div>
    <span class="absolute inset-x-3 bottom-0.5 h-[2px] overflow-hidden rounded-full bg-white/10"><span class="block h-full rounded-full" style={{ width: `${at * 100}%`, background: ACCENT }} /></span>
  </div>
);

// ── The player ──
type Player = {
  w: number; h: number; hue: number; at: number; secs?: number; quality?: string;
  /** The button on the dial under the finger, or lit. */
  press?: 'Lyrics' | 'Plays on' | 'Queue';
  /** 0..1: the cover gives way to the words. `sung` counts words. */
  lyrics?: number; sung?: number;
  /** The next song's cover, pulled in by the finger. */
  swipe?: { hue: number; f: number };
};
const LYRICS = [[34, 22, 30], [26, 40, 18], [30, 20, 36], [44, 24], [22, 34, 26], [38, 28]]; // word lengths, line by line
export function player({ w, h, hue, at, secs = 252, quality = 'FLAC · 44.1 kHz', press, lyrics = 0, sung = 0, swipe }: Player) {
  const k = Math.min(1, 0.62 + (w - 120) / 300);
  const side = 16 * k, c = Math.min(w - 2 * side, h * 0.42);
  const r = Math.min(70, (w - 40 * k) / 2 - 4), hub = 42 * k;
  const need = c + 16 + 30 + 32 + r + 15 + hub / 2, top = 30 + Math.max(0, (h - 30 - 18 - need) / 2);
  const y1 = top + c + 7, y2 = y1 + 17, y3 = y2 + 33, cy = y3 + 27 + r + 6, cx = w / 2;
  const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const round = (a: number, p = r): Pt => ({ x: cx - p * Math.cos(a), y: cy - p * Math.sin(a) });
  const art = swipe && swipe.f > 0.5 ? swipe.hue : hue;
  let word = 0;
  const line = LYRICS.findIndex((l) => { word += l.length; return sung < word; });
  const cur = line < 0 ? LYRICS.length - 1 : line;
  let seen = 0;
  return (
    <div class="absolute inset-0 text-white" style={{ background: `radial-gradient(130% 70% at 50% 22%, hsl(${art} 55% 22%), transparent 78%), #000` }}>
      <span class="absolute h-1 w-8 rounded-full bg-white/30" style={{ left: `${cx - 16}px`, top: '18px' }} />
      <div class="overflow-hidden" style={box(0, top - 10, w, c + 14)}>
        <div style={{ opacity: 1 - lyrics, transform: `translateX(${swipe ? -swipe.f * w : 0}px) scale(${1 - lyrics * 0.06})` }}>
          <span class="rounded-[14px]" style={{ ...box((w - c) / 2, 10, c, c), ...cover(hue), boxShadow: '0 14px 30px rgb(0 0 0 / .5)' }} />
          {swipe && <span class="rounded-[14px]" style={{ ...box((w - c) / 2 + w, 10, c, c), ...cover(swipe.hue) }} />}
        </div>
        {lyrics > 0 && (
          <div style={{ ...box(side, 10, c, c), opacity: lyrics, maskImage: 'linear-gradient(transparent, #000 14%, #000 80%, transparent)' }}>
            <div class="space-y-3 transition-transform duration-300 ease-out" style={{ transform: `translateY(${c * 0.36 - cur * 22 * k}px)` }}>
              {LYRICS.map((l, i) => {
                const far = Math.abs(i - cur);
                return (
                  <div key={i} class="flex origin-left gap-1.5 transition-all duration-300" style={{ height: `${10 * k}px`, opacity: far ? Math.max(0.12, 0.5 - far * 0.13) : 1, transform: `scale(${far ? 0.86 : 1})` }}>
                    {l.map((x, j) => {
                      const lit = i === cur && seen + j <= sung;
                      if (j === l.length - 1) seen += l.length;
                      return <span key={j} class="h-full rounded-full transition-all duration-150" style={{ width: `${x}%`, background: '#fff', opacity: i === cur && !lit ? 0.6 : 1, boxShadow: lit ? `0 0 10px ${ACCENT}88` : undefined }} />;
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <p class="text-center font-semibold text-white/55" style={{ ...box(0, y1, w, 12), fontSize: `${8.5 * k}px`, lineHeight: '12px' }}>{quality}</p>
      <div class="flex items-center" style={box(side + 2, y2, w - 2 * side - 4, 24)}>
        <span class="flex-1 space-y-1.5">{bar(62, 'bg-white/90', 'h-2')}{bar(38, 'bg-white/35')}</span>
        {icon('M8 3.5h.01M8 8h.01M8 12.5h.01', 'size-3.5 text-white/80')}
      </div>
      <span class="rounded-full bg-white/15" style={box(side + 2, y3, w - 2 * side - 4, 4)}>
        <span class="absolute inset-y-0 left-0 rounded-full" style={{ width: `${at * 100}%`, background: ACCENT }} />
        <span class="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" style={{ left: `${at * 100}%` }} />
      </span>
      <p class="flex justify-between tabular-nums text-white/50" style={{ ...box(side + 2, y3 + 8, w - 2 * side - 4, 10), fontSize: `${8 * k}px`, lineHeight: '10px' }}>
        <span>{clock(at * secs)}</span><span>-{clock((1 - at) * secs)}</span>
      </p>
      {([['Lyrics', GLYPH.lyrics], ['Plays on', SPEAKER], ['Queue', QUEUE]] as const).map(([name, d], i) => {
        const p = round((Math.PI / 4) * (i + 1)), lit = press === name || (name === 'Lyrics' && lyrics > 0.5);
        return (
          <span key={name} class="flex flex-col items-center gap-[3px] transition-colors duration-200" style={{ ...box(p.x - 26, p.y - 8, 52, 28), color: lit ? ACCENT : 'rgba(255,255,255,.85)' }}>
            {icon(d, 'size-4')}<span class="whitespace-nowrap font-medium" style={{ fontSize: `${7.5 * k}px`, lineHeight: 1 }}>{name}</span>
          </span>
        );
      })}
      {press && tap(round((Math.PI / 4) * (['Lyrics', 'Plays on', 'Queue'].indexOf(press) + 1)), true)}
      <span class="grid place-items-center" style={on(round(0), 24)}>{icon(GLYPH.prev, 'size-5 text-white', true)}</span>
      <span class="grid place-items-center" style={on(round(Math.PI), 24)}>{icon(GLYPH.next, 'size-5 text-white', true)}</span>
      <span class="grid place-items-center rounded-full" style={{ ...on({ x: cx, y: cy }, hub), background: ACCENT, color: ON_ACCENT }}>{icon(GLYPH.pause, 'size-5', true)}</span>
    </div>
  );
}

// ── The queue sheet: the list, and the same songs as stops on a road ──
type Queue = {
  w: number; h: number; now: number;
  /** 0 is the list, 1 the road; the covers travel between. */
  road: number;
  /** How far the arrow is to the next stop, 0..1. */
  drive: number;
  /** Looking at the left road, 0..1; then taking it, 0..1, which straightens it. */
  look?: number; took?: number;
  found?: number; press?: 'Roadmap' | 'Jazz' | 'Take';
  t: number;
};
const AHEAD = [30, 265, 180], JAZZ = [330, 200, 45];
export function queueSheet({ w, h, now, road, drive, look = 0, took = 0, found = 3, press, t }: Queue) {
  const list = 1 - road, foot = h - 42;
  // The road, measured from the top of the sheet.
  const top = 84, bottom = foot - 30, len = bottom - top;
  const cx = w / 2, start = bottom - 18, next = top + len * 0.36, fork = next + len * 0.2;
  const lane = Math.min(86, w * 0.32), turnY = next + 4;
  const reach = fork - turnY;
  const way = (x: number) => `M${cx} ${fork}C${cx} ${fork - reach * 0.55} ${x} ${turnY + reach * 0.62} ${x} ${turnY}`;
  const left = mix(cx - lane, cx, took), right = cx + lane;
  const goal = mix(next, turnY, Math.max(look, took));
  const y = mix(start, goal + 34, drive);
  const stops: Pt[] = [{ x: cx, y: next }, { x: cx, y: next - len * 0.2 }, { x: cx, y: next - len * 0.37 }];
  const others = (1 - 0.72 * look) * (1 - took); // the own road while another is looked at, or left behind
  const secs = Math.max(5, Math.round(197 * (1 - drive)));
  const rows = [143, 171, 199];
  const title = (x: number, yy: number, wide: number, o = 1, c = 'rgba(255,255,255,.85)') => (
    <span class="space-y-[4px]" style={{ ...box(x, yy - 6, wide, 12), opacity: o }}>
      <span class="block h-[5px] rounded-full" style={{ width: '100%', background: c }} /><span class="block h-[4px] w-3/5 rounded-full bg-white/25" />
    </span>
  );
  const row = (yy: number, hue: number, wide: number, time: string, own = true) => (
    <>
      {!own && <span class="rounded-[5px]" style={{ ...on({ x: 25, y: yy }, 22), ...cover(hue) }} />}
      {title(44, yy, (w - 110) * wide)}
      <span class="text-right tabular-nums text-white/40" style={{ ...box(w - 62, yy - 1, 26, 8), fontSize: '7px', lineHeight: '8px' }}>{time}</span>
      <span class="space-y-[3px]" style={box(w - 26, yy - 3, 12, 6)}><span class="block h-px bg-white/45" /><span class="block h-px bg-white/45" /></span>
    </>
  );
  const sign = (x: number, name: string, k: 'left' | 'right', f: number, o: number) => (
    <div style={{ opacity: o }}>
      <span class="grid place-items-center rounded-[6px]" style={{ ...on({ x, y: turnY }, 22), background: f > 0.5 ? ACCENT : '#3a3a3c' }}>{turn(k, 13, f > 0.5 ? ON_ACCENT : '#fff')}</span>
      <span class="text-center font-bold" style={{ ...box(x - 36, turnY - 34, 72, 9), fontSize: '8.5px', lineHeight: '9px', opacity: 1 - look * (k === 'left' ? 1 : 0) }}>{name}</span>
      <span class="rounded-full bg-white/25" style={{ ...box(x - 14, turnY - 21, 28, 4), opacity: 1 - look * (k === 'left' ? 1 : 0) }} />
    </div>
  );
  return (
    <div class="absolute inset-0 overflow-hidden rounded-t-[1.4rem] text-white" style={{ background: `radial-gradient(90% 60% at 60% 30%, hsl(${now} 40% 9%), transparent), #050505`, borderTop: '1px solid rgba(255,255,255,.12)' }}>
      <span class="absolute h-1 w-8 rounded-full bg-white/30" style={{ left: `${cx - 16}px`, top: '7px' }} />
      <div class="flex rounded-full border border-white/12 bg-[#1c1c1e] p-[2px] text-center font-semibold" style={{ ...box(10, 18, w - 56, 24), fontSize: '9px', lineHeight: '17px' }}>
        {['List', 'Roadmap'].map((l, i) => {
          const sel = (i === 1) === road > 0.5;
          return <span key={l} class={`flex-1 rounded-full border transition-colors duration-200 ${sel ? '' : 'border-transparent text-[#8e8e93]'}`} style={sel ? { background: `${ACCENT}38`, borderColor: `${ACCENT}66` } : undefined}>{l}</span>;
        })}
      </div>
      <span class="font-bold" style={{ ...box(w - 38, 18, 30, 24), fontSize: '9px', lineHeight: '24px', color: ACCENT, opacity: list }}>Clear</span>

      {list > 0 && (
        <div style={{ opacity: list }}>
          <div class="flex gap-1.5 text-center font-semibold" style={{ ...box(10, 50, w - 20, 20), fontSize: '8.5px', lineHeight: '20px' }}>
            {([['Shuffle', GLYPH.shuffle, false], ['Auto-Play', GLYPH.sparkle, true], ['Repeat', GLYPH.repeat, false]] as const).map(([l, d, sel]) => (
              <span key={l} class="flex flex-1 items-center justify-center gap-1 rounded-full" style={sel ? { background: ACCENT, color: ON_ACCENT } : { background: '#2c2c2e' }}>{icon(d, 'size-2.5', sel)}{l}</span>
            ))}
          </div>
          <span class="rounded-[6px]" style={{ ...on({ x: 25, y: 91 }, 26), ...cover(now) }} />
          {title(46, 91, w * 0.42, 1, ACCENT)}
          <span class="rounded-full bg-white/15" style={box(12, 109, w - 24, 2)}><span class="block h-full rounded-full" style={{ width: `${40 + t * 20}%`, background: ACCENT }} /></span>
          <p style={{ ...box(44, 117, w - 60, 10), fontSize: '8px', lineHeight: '10px', color: DIM }}><b class="text-white/80">Next up</b>  7 songs · 29 min</p>
          <span style={{ ...box(24.25, rows[0], 1.5, rows[2] - rows[0] + 24), background: `${ACCENT}99` }} />
          <span style={{ ...box(24.25, rows[2] + 34, 1.5, Math.max(0, found - 1) * 28 + 14), background: `${ACCENT}48` }} />
          {rows.map((yy, i) => <div key={yy}>{row(yy, 0, [0.8, 0.62, 0.72][i], ['21:40', '21:44', '21:49'][i])}</div>)}
          <span class="flex justify-center" style={{ ...box(18, 219, 14, 12), color: ACCENT }}>{icon(GLYPH.sparkle, 'size-3', true)}</span>
          <p style={{ ...box(44, 220, w - 60, 10), fontSize: '8px', lineHeight: '10px', color: DIM }}><b class="text-white/80">Auto-Play</b>  from this song</p>
          {[200, 215, 190, 230].map((hue, i) => (i < 3 || h > 430) && 248 + i * 28 < foot - 8 && (
            <div key={hue} class="transition-all duration-500" style={{ opacity: i < found ? 1 : 0, transform: `translateX(${i < found ? 0 : 14}px)` }}>{row(248 + i * 28, hue, [0.66, 0.84, 0.58, 0.7][i], ['21:53', '21:58', '22:02', '22:07'][i], false)}</div>
          ))}
        </div>
      )}

      {road > 0 && (
        <div style={{ opacity: road }}>
          <div class="flex items-center gap-2.5 rounded-[10px] px-2.5" style={{ ...box(10, 48, w - 20, 32), background: '#2c2c2e' }}>
            {turn(took ? 'ahead' : look > 0.5 ? 'left' : 'ahead', 16, ACCENT)}
            <span class="min-w-0 flex-1 space-y-1">
              <span class="block h-[5px] w-3/5 rounded-full bg-white/90" />
              <span class="block tabular-nums" style={{ fontSize: '7.5px', lineHeight: '8px', color: DIM }}>{look > 0.5 && !took ? 'Jazz · after this song' : `${took ? 'Jazz · ' : ''}in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`}</span>
            </span>
          </div>
          <div class="absolute inset-x-0 overflow-hidden" style={{ top: 0, height: `${bottom}px`, maskImage: `linear-gradient(transparent ${top - 4}px, #000 ${top + 46}px)` }}>
            <svg class="absolute left-0 top-0" width={w} height={bottom} fill="none" stroke-linecap="butt">
              <g stroke="#262628" stroke-width="9"><path d={way(right)} opacity={1 - took} /></g>
              <g stroke="#3a3a3c" stroke-width="9">
                <path d={`M${cx} ${fork + 2}V${top - 20}`} opacity={others} />
                <path d={way(left)} stroke={look > 0.02 || took ? '#3a3a3c' : '#262628'} />
                <path d={`M${left} ${turnY}V${top - 20}`} opacity={look} />
                <path d={`M${cx} ${bottom}V${fork}`} />
              </g>
              <g stroke={ACCENT} stroke-width="2.5" stroke-opacity=".7">
                <path d={`M${cx} ${Math.min(y, fork)}V${next}`} opacity={1 - look} />
                <path d={`M${cx} ${y}V${Math.min(y, fork)}`} />
                {y > fork - 4 && <path d={way(left)} opacity={look} />}
                <path d={`M${left} ${turnY}V${stops[1].y}`} opacity={look} />
              </g>
              <path d={`M${cx} ${bottom + 8}V${y}`} stroke={ACCENT} stroke-width="9" />
            </svg>
            {sign(right, 'Calmer', 'right', 0, (1 - 0.55 * look) * (1 - took))}
            {sign(left, 'Jazz', 'left', look, 1 - took)}
            {took > 0 && <span class="rounded-[8px]" style={{ ...on({ x: left, y: turnY }, 32), ...cover(JAZZ[0]), opacity: took, boxShadow: `0 0 0 2px ${ACCENT}` }} />}
            {[1, 2].map((i) => (
              <div key={i} style={{ opacity: look }}>
                <span class="rounded-[6px]" style={{ ...on({ x: left, y: stops[i].y }, 23), ...cover(JAZZ[i]) }} />
                {title(left + 18, stops[i].y, 40)}
              </div>
            ))}
            <span class="grid place-items-center rounded-full" style={{ ...on({ x: cx, y }, 25), background: ACCENT, boxShadow: '0 0 0 2.5px #050505' }}>
              <svg viewBox="0 0 24 24" width="15" height="15" fill={ON_ACCENT}><path d="M12 3.6 18.6 19 12 15.9 5.4 19z" /></svg>
            </span>
            {title(cx + 20, y, 52, clamp((y - fork - 6) / 20))}
          </div>
          {/* what can be done about it */}
          <div class="flex items-center justify-center gap-2 text-center font-semibold" style={{ ...box(10, bottom + 4, w - 20, 22), fontSize: '8.5px', lineHeight: '20px' }}>
            {took > 0.5 ? <span class="rounded-full border border-white/20 px-3">My queue</span>
              : look > 0.5 ? <><span class="rounded-full px-2.5 text-white/70">Cancel</span><span class="rounded-full px-3" style={{ background: ACCENT, color: ON_ACCENT }}>Take this route</span></>
                : <span class="font-normal" style={{ color: DIM }}>Tap a grey road to change direction</span>}
          </div>
        </div>
      )}

      {/* the covers themselves, on their way between the two */}
      <div class="absolute inset-x-0 top-0 overflow-hidden" style={{ height: `${foot}px`, maskImage: road > 0.5 ? `linear-gradient(transparent ${top - 4}px, #000 ${top + 46}px)` : undefined }}>
        {AHEAD.map((hue, i) => {
          const p = mid({ x: 25, y: rows[i] }, stops[i], road), size = mix(22, i ? 23 : 32, road);
          return (
            <div key={hue} style={{ opacity: mix(1, others, road) }}>
              <span style={{ ...on(p, size), ...cover(hue), borderRadius: `${size / 4}px`, boxShadow: i === 0 && road > 0.5 && look < 0.5 ? `0 0 0 2px ${ACCENT}` : undefined }} />
              {road > 0.9 && i > 0 && title(p.x + 18, p.y, 44, (1 - look) * (road - 0.9) * 10)}
            </div>
          );
        })}
      </div>
      {transport(w, foot + 2)}
      {tap({ x: w - 56 - (w - 56) * 0.22, y: 30 }, press === 'Roadmap')}
      {tap({ x: cx - lane, y: turnY }, press === 'Jazz')}
      {tap({ x: cx + 22, y: bottom + 15 }, press === 'Take')}
    </div>
  );
}

// ── The Hub: a stage with you in the middle, one card of what is going on, and the ways on ──
type Hub = {
  w: number; h: number; view: 'Devices' | 'Friends'; t: number;
  stage: (w: number, h: number) => ComponentChildren;
  card?: ComponentChildren; unread?: number; press?: 'card' | 'Messages'; mini?: ComponentChildren;
};
export const count = (n: number, cls = '') => (
  <span class={`grid h-[11px] min-w-[11px] place-items-center rounded-full px-[3px] font-bold tabular-nums ${cls}`} style={{ background: ACCENT, color: ON_ACCENT, fontSize: '7.5px', lineHeight: 1 }}>{n}</span>
);
export function hub({ w, h, view, stage, card, unread = 0, press, mini }: Hub) {
  // Friends keeps room for its card, so that nothing moves when one comes.
  const low = mini ? 98 : 52, waysY = h - low - 34, cardY = waysY - 46, top = 84, end = (card || view === 'Friends' ? cardY : waysY) - 4;
  const wide = w > 180;
  const ways: [string, string][] = view === 'Friends' ? [['Messages', CHAT], ['All friends', GLYPH.people], ['Party', PARTY]] : [['Messages', CHAT], ['Devices & Sync', GLYPH.computer], ['Party', PARTY]];
  return (
    <div class="absolute inset-0 bg-black text-white">
      <p class="font-extrabold tracking-tight" style={{ ...box(14, 24, 80, 24), fontSize: '20px', lineHeight: '24px' }}>Hub</p>
      <span class="flex justify-end gap-3 text-white/55" style={box(w - 64, 30, 50, 14)}>
        {icon('M6.5 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM2 13.5c.4-2.6 2.2-4 4.5-4s4.1 1.4 4.5 4M12.5 5v4M10.5 7h4', 'size-3.5')}
        {icon('M8 5.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM8 1.8v2M8 12.2v2M1.8 8h2M12.2 8h2M3.6 3.6 5 5M11 11l1.4 1.4M12.4 3.6 11 5M5 11l-1.4 1.4', 'size-3.5')}
      </span>
      <div class="flex rounded-full border border-white/12 bg-[#1c1c1e] p-[2px] text-center font-semibold" style={{ ...box(12, 54, w - 24, 24), fontSize: wide ? '9px' : '8px', lineHeight: '17px' }}>
        {(['Devices', 'Music', 'Friends'] as const).map((l) => (
          <span key={l} class={`flex flex-1 items-center justify-center gap-1 rounded-full border ${l === view ? '' : 'border-transparent text-[#8e8e93]'}`} style={l === view ? { background: `${ACCENT}38`, borderColor: `${ACCENT}66` } : undefined}>
            {wide && <span class="flex" style={l === view ? { color: ACCENT } : undefined}>{icon(l === 'Devices' ? 'M8 8 3.5 3.5M8 8l5-4M8 8v5.5M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z' : l === 'Music' ? GLYPH.library : GLYPH.people, 'size-2.5')}</span>}{l}
          </span>
        ))}
      </div>
      <div style={box(0, top, w, end - top)}>{stage(w, end - top)}</div>
      {card && <div class="flex items-center gap-2 rounded-[11px] border border-white/10 px-2" style={{ ...box(12, cardY, w - 24, 38), background: CARD }}>{card}</div>}
      {ways.map(([name, d], i) => {
        const x = 12 + ((w - 24) / 3) * (i + 0.5);
        return (
          <div key={name}>
            <span class="flex flex-col items-center gap-[4px]" style={{ ...box(x - 40, waysY, 80, 28) }}>
              <span class="relative flex" style={{ color: ACCENT }}>{icon(d, 'size-4')}{i === 0 && unread > 0 && <span class="absolute -right-2 -top-1">{count(unread)}</span>}</span>
              <span class="whitespace-nowrap font-semibold" style={{ fontSize: wide ? '8px' : '6.5px', lineHeight: 1 }}>{name}</span>
            </span>
            {tap({ x, y: waysY + 8 }, press === name)}
          </div>
        );
      })}
      {tap({ x: w - 44, y: cardY + 19 }, press === 'card')}
      {mini}
      {tabs('Hub', w > 200 ? '' : 'hidden')}
    </div>
  );
}

const glow = (c: Pt) => <span class="absolute rounded-full" style={{ ...on(c, 210), background: `radial-gradient(circle, ${ACCENT}2e, transparent 68%)` }} />;
const label = (p: Pt, name: string, sub: string | undefined, c: string, above = false) => (
  <span class="absolute flex w-0 flex-col items-center whitespace-nowrap font-semibold" style={{ left: `${p.x}px`, top: `${p.y}px`, transform: above ? 'translateY(-100%)' : undefined, fontSize: '8px', lineHeight: 1.25 }}>
    <span>{name}</span>{sub && <span class="font-medium" style={{ color: c, fontSize: '7.5px' }}>{sub}</span>}
  </span>
);
const you = (c: Pt, d: string, size = 44) => (
  <span class="grid place-items-center rounded-full" style={{ ...on(c, size), background: '#463f12', border: `1.5px solid ${ACCENT}`, color: ACCENT }}>{icon(d, 'size-5')}</span>
);

/** Friends around you: who is playing, who wrote, and whose song you are listening along to. */
export type Friend = { name: string; hue: number; sub?: string; playing?: boolean; unread?: number; ring?: number };
export const tint = (hue: number) => ({ background: `hsl(${hue} 55% 14%)`, border: `1px solid hsl(${hue} 55% 38%)`, color: `hsl(${hue} 62% 62%)` });
export const face = (name: string, hue: number, size: number) => (
  <span class="grid flex-none place-items-center rounded-full font-bold" style={{ width: `${size}px`, height: `${size}px`, fontSize: `${size * 0.42}px`, ...tint(hue) }}>{name[0]}</span>
);
export function orbit(w: number, h: number, friends: Friend[], along: { i: number; f: number; t: number } | null) {
  const c = { x: w / 2, y: h / 2 }, rx = Math.min(w / 2 - 28, 92), ry = Math.min(h / 2 - 30, rx * 1.2), size = w > 180 ? 32 : 27;
  const at = (i: number): Pt => { const a = ((i + 0.5) / friends.length) * 2 * Math.PI - Math.PI / 2; return { x: c.x + Math.cos(a) * rx, y: c.y + Math.sin(a) * ry }; };
  const from = along ? at(along.i) : c, dx = c.x - from.x, dy = c.y - from.y, d = Math.hypot(dx, dy) || 1;
  const a = { x: from.x + (dx / d) * (size / 2 + 3), y: from.y + (dy / d) * (size / 2 + 3) }, b = { x: c.x - (dx / d) * 26, y: c.y - (dy / d) * 26 };
  return (
    <>
      {glow(c)}
      <svg class="absolute left-0 top-0 overflow-visible" width={w} height={h} fill="none">
        <ellipse cx={c.x} cy={c.y} rx={rx} ry={ry} stroke="#fff" stroke-opacity=".1" />
        {along && <g opacity={along.f}>
          <path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke={ACCENT} stroke-opacity=".55" stroke-width="1.5" />
          {[0, 1, 2].map((k) => { const p = mid(a, b, (along.t + k / 3) % 1); return <circle key={k} cx={p.x} cy={p.y} r="2" fill={ACCENT} />; })}
        </g>}
      </svg>
      {you(c, PERSON)}
      {label({ x: c.x, y: c.y + 25 }, 'You', along && along.f > 0.5 ? 'Listening along' : undefined, ACCENT)}
      {friends.map((f, i) => {
        const p = at(i);
        return (
          <div key={f.name}>
            {f.ring !== undefined && f.ring > 0 && f.ring < 1 && <span class="rounded-full" style={{ ...on(p, size + f.ring * 34), border: `1.5px solid ${ACCENT}`, opacity: 1 - f.ring }} />}
            <span class="rounded-full bg-black" style={on(p, size)}>{face(f.name, f.hue, size)}</span>
            {f.playing && <span class="grid place-items-center rounded-full" style={{ ...on({ x: p.x + size * 0.36, y: p.y + size * 0.36 }, 11), background: ACCENT, boxShadow: '0 0 0 1.5px #000' }}>
              <svg viewBox="0 0 10 10" width="7" height="7" fill={ON_ACCENT}><path d="M1 6h2v3H1zM4 3.5h2V9H4zM7 1.5h2V9H7z" /></svg></span>}
            {!!f.unread && <span class="absolute" style={{ left: `${p.x + size * 0.2}px`, top: `${p.y - size * 0.62}px` }}>{count(f.unread)}</span>}
            {p.y < c.y - ry * 0.4 ? label({ x: p.x, y: p.y - size / 2 - 3 }, f.name, f.sub, ACCENT, true) : label({ x: p.x, y: p.y + size / 2 + 2 }, f.name, f.sub, ACCENT)}
          </div>
        );
      })}
    </>
  );
}

/** Your devices: a server above, the Companion beside it, this phone in the middle, with the song on its way to it. */
export const LINKS = [
  { sub: 'Wi-Fi · 12 ms', dash: '.1 5', w: 2.2 }, { sub: 'direct · 48 ms', dash: '6 4', w: 1.8 }, { sub: 'relay · 91 ms', dash: '.1 3.4', w: 1.8 },
];
export function devices(w: number, h: number, phase: number, away: number, t: number) {
  const c = { x: w / 2, y: mix(h * 0.56, h * 0.7, away) }, server = { x: w / 2, y: 46 }, mac = { x: w * 0.2, y: h * 0.38 }, tab = { x: w * 0.82, y: h * 0.42 };
  const l = LINKS[phase], a = server.y + 20, b = c.y - 25;
  const node = (p: Pt, d: string, on_: boolean) => (
    <>
      <span class="grid place-items-center rounded-full border border-white/20" style={{ ...on(p, 34), background: '#2c2c2e', color: on_ ? '#fff' : DIM }}>{icon(d, 'size-4')}</span>
      <span class="rounded-full" style={{ ...on({ x: p.x + 13, y: p.y + 13 }, 7), background: on_ ? GREEN : '#636366', boxShadow: '0 0 0 1.5px #000' }} />
    </>
  );
  return (
    <>
      {glow(c)}
      <svg class="absolute left-0 top-0" width={w} height={h} fill="none" stroke-linecap="round">
        <path d={`M${server.x - 18} ${server.y + 4}Q${mac.x + 6} ${server.y + 8} ${mac.x + 3} ${mac.y - 19}`} stroke="#fff" stroke-opacity=".5" stroke-width="1.5" />
        <path d={`M${server.x + 18} ${server.y + 4}Q${tab.x - 4} ${server.y + 10} ${tab.x - 2} ${tab.y - 19}`} stroke="#fff" stroke-opacity=".3" stroke-width="1.5" stroke-dasharray=".1 5" />
        <path d={`M${c.x} ${a}V${b}`} stroke={ACCENT} stroke-opacity=".6" stroke-width={l.w} stroke-dasharray={l.dash} />
        {phase === 2 && <circle cx={c.x} cy={(a + b) / 2} r="4" fill="#000" stroke={ACCENT} stroke-width="1.5" />}
        {[0, 1, 2].map((k) => <circle key={k} cx={c.x} cy={mix(a, b, (t + k / 3) % 1)} r="2.4" fill={ACCENT} />)}
      </svg>
      {node(server, GLYPH.server, true)}{label({ x: server.x, y: server.y - 20 }, 'Server', l.sub, DIM, true)}
      {node(mac, GLYPH.computer, true)}{label({ x: mac.x, y: mac.y + 20 }, 'Companion', '1 ms', DIM)}
      {node(tab, GLYPH.phone, false)}{label({ x: tab.x, y: tab.y + 20 }, 'Tablet', 'Asleep', DIM)}
      {you(c, GLYPH.phone)}{label({ x: c.x, y: c.y + 25 }, 'This phone', 'Streaming', ACCENT)}
    </>
  );
}

// ── A chat ──
/** `state`: 0 being sent, 1 sent, 2 with your friend. */
export type Note = { text?: string; song?: number; mine?: boolean; time: string; state?: 0 | 1 | 2 };
export const ticks = (state: 0 | 1 | 2) => icon(state === 0 ? 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM8 5v3.2l2 1.2' : state === 1 ? 'm4 8.5 3 3L13 5' : 'm1.5 8.5 3 3 6-6.5M8 11l.6.5 6-6.5', 'size-[1.5em]');
/** Drawn in em: the text size around them is their scale. */
export function bubbles(notes: Note[]) {
  return notes.map((n) => (
    <div key={`${n.time}${n.mine}`} class={`swap flex ${n.mine ? 'justify-end' : ''}`}>
      <div class="max-w-[82%] rounded-[1.15em] px-[.85em] py-[.55em] leading-[1.3] text-white" style={{ [n.mine ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: '.35em', background: n.mine ? '#554b17' : '#232326' }}>
        {n.song !== undefined && (
          <span class="mb-[.4em] flex min-w-[12em] items-center gap-[.6em]">
            <span class="size-[2.7em] flex-none rounded-[.6em]" style={cover(n.song)} />
            <span class="min-w-0 flex-1 space-y-[.45em]">{bar(86, 'bg-white/85', 'h-[.45em]')}{bar(52, 'bg-white/30', 'h-[.45em]')}
              <span class="inline-block rounded-full border px-[.5em] text-[.72em] font-semibold leading-[1.35]" style={{ borderColor: `${GREEN}66`, color: GREEN }}>You have this</span></span>
          </span>
        )}
        {n.text}
        <span class="float-right ml-[1.1em] mt-[.5em] flex items-center gap-[.2em] text-[.72em] tabular-nums text-white/45">{n.time}{n.mine && n.state !== undefined && ticks(n.state)}</span>
      </div>
    </div>
  ));
}
export function chat({ w, h, who, hue, playing, notes, draft = '', send = false }: { w: number; h: number; who: string; hue: number; playing?: string; notes: Note[]; draft?: string; send?: boolean }) {
  return (
    <div class="absolute inset-0 bg-black text-white">
      <div class="flex items-center gap-2" style={box(10, 24, w - 20, 26)}>
        {icon('M10 3 5 8l5 5', 'size-3.5 text-white/70')}{face(who, hue, 24)}
        <span class="font-bold" style={{ fontSize: '12px' }}>{who}</span>
        <span class="ml-auto flex">{icon('M8 3.5h.01M8 8h.01M8 12.5h.01', 'size-3.5 text-white/70')}</span>
      </div>
      {playing && (
        <div class="flex items-center gap-2 rounded-[10px] px-2 font-semibold" style={{ ...box(10, 56, w - 20, 24), background: CARD, fontSize: '8.5px' }}>
          {levels(0.3, [4, 8, 6])}<span class="flex-1 truncate">Playing<span class="ml-1.5 inline-block h-1 w-10 rounded-full bg-white/40 align-middle" /></span><span style={{ color: ACCENT }}>{playing}</span>
        </div>
      )}
      <div class="flex flex-col justify-end gap-1.5 overflow-hidden px-2.5" style={{ ...box(0, 84, w, h - 84 - 46), maskImage: 'linear-gradient(transparent, #000 18px)', fontSize: '9px' }}>
        <p class="text-center" style={{ fontSize: '7.5px', color: DIM }}><span class="rounded-full bg-white/[0.07] px-2 py-0.5">Today</span></p>
        {bubbles(notes)}
      </div>
      <div class="flex items-center gap-1.5" style={box(10, h - 38, w - 20, 26)}>
        {icon('M10 2v7.3A2.5 2.5 0 1 1 8.5 7V2z', 'size-3.5 text-white/60')}
        <span class="flex h-full min-w-0 flex-1 items-center rounded-full border px-2.5" style={{ borderColor: draft ? `${ACCENT}88` : LINE, background: CARD, fontSize: '9px' }}>
          <span class="truncate" style={{ color: draft ? '#fff' : DIM }}>{draft || 'Message'}</span>{draft && <span class="ml-px h-3 w-px animate-pulse" style={{ background: ACCENT }} />}
        </span>
        <span class="grid size-6 flex-none place-items-center rounded-full transition-transform duration-150" style={{ background: draft ? ACCENT : '#2c2c2e', color: draft ? ON_ACCENT : DIM, transform: send ? 'scale(.85)' : undefined }}>{icon('M8 13V3M4 7l4-4 4 4', 'size-3')}</span>
      </div>
    </div>
  );
}
