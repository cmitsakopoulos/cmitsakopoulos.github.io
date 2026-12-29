import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { ACCENT, GLYPH, ON_ACCENT, clamp, cover, icon } from './maiAnKit';

// The song road, as the apps draw it. Where things sit is mai_an_core/lib/src/song_road.dart, which the phone and the
// Companion share; the view turning onto another way is mai_an_flutter/lib/player/ui/road_swing.dart; what is on offer
// after a turn is mai_an_core/lib/src/song_fork.dart. All sizes are the app's own, so whoever draws it scales it.
// roadAt() plays a list of cues up to a moment, so that two screens given the same cues show the same road.
type Pt = { x: number; y: number };
type Bend = [Pt, Pt, Pt, Pt];
type Place = Pt & { size: number; seen: number };
type Style = Record<string, string>;
/** A way to go: its songs, as hues. One that has been driven on (`known`) waits with its next cover, not with an arrow. */
export type Way = { name: string; songs: number[]; known?: boolean };
type Side = 0 | 1; // left, right
type Fork = { ahead: Way; sides: [Way?, Way?] };
export type Cue = { ms: number } & (
  | { do: 'offer'; sides: [Way?, Way?] } // side roads appear
  | { do: 'look'; side: Side }
  | { do: 'take'; side?: Side; offer?: Way } // the view turns, onto `side` if it wasn't looked at here; `offer` is new at the near side
  | { do: 'next' }); // the song ends and the next one starts

const GROUND = '#050505', ROAD = '#474747', SIDE = '#2b2b2b', BADGE = '#3c3c3c', DIM = '#8e8e93';
const BIG = 52, SMALL = 38, SIGN = 36, GAP = 84, LABEL = 35, WIDTH = 14, ARROW = 19;
const SWING = 500, CHANGE = 420, LOOK = 220, OFFER = 320;

const mix = (a: number, b: number, f: number) => a + (b - a) * f;
const mid = (a: Pt, b: Pt, f: number): Pt => ({ x: mix(a.x, b.x, f), y: mix(a.y, b.y, f) });
const inOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2), out = (x: number) => 1 - (1 - x) ** 3;
/** How far t is from a to b, on a curve. */
const part = (t: number, a: number, b: number, curve = (x: number) => x) => curve(clamp((t - a) / (b - a)));
const box = (x: number, y: number, w: number, h: number): Style => ({ position: 'absolute', left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
const on = (p: Pt, size: number): Style => box(p.x - size / 2, p.y - size / 2, size, size);
export const touch = (p: Pt, show: boolean, size = 44) => show && <span class="absolute z-30 animate-ping rounded-full" style={{ ...on(p, size), background: `${ACCENT}99` }} />;

// ── What is on the road at a moment ──
type Road = {
  fork: Fork; was: Fork; now: number; before: number;
  side: Side; looked: number; lit: number; // the side looked at, how far the view is into it, and whether it was (1) when it was taken
  swing: number; change: number; offered: number; // how far a turn, a new song and the side roads have come: 1 is done
};
export function roadAt(now: number, ahead: Way, cues: Cue[], ms: number): Road {
  const r: Road = { fork: { ahead, sides: [] }, was: { ahead, sides: [] }, now, before: now, side: 0, looked: 0, lit: 1, swing: 1, change: 1, offered: 1 };
  for (const c of cues) {
    const gone = ms - c.ms;
    if (gone < 0) break;
    if (c.do === 'offer') { r.fork = { ...r.fork, sides: c.sides }; r.offered = clamp(gone / OFFER); }
    if (c.do === 'look') { r.side = c.side; r.looked = clamp(gone / LOOK); r.swing = r.change = 1; }
    if (c.do === 'take') {
      r.lit = r.looked; r.side = c.side ?? r.side;
      const { ahead: old, sides } = r.was = r.fork, taken = sides[r.side]!;
      // What was ahead goes to the far side of the way taken; whatever else there is, to the near one.
      const left = { ...old, name: old.name || 'My queue', known: true };
      r.fork = { ahead: { ...taken, name: taken.name === 'My queue' ? '' : taken.name }, sides: r.side ? [left, c.offer] : [c.offer, left] };
      r.swing = clamp(gone / SWING); r.looked = 0;
    }
    if (c.do === 'next') {
      r.was = r.fork; r.before = r.now; r.now = r.fork.ahead.songs[0];
      r.fork = { ahead: { ...r.fork.ahead, songs: r.fork.ahead.songs.slice(1) }, sides: [] };
      r.change = clamp(gone / CHANGE); r.swing = 1;
    }
  }
  return r;
}

// ── Where everything sits, in a view w wide and v high ──
export function layRoad(w: number, v: number) {
  const x = w / 2, reach = Math.min(100, Math.max(76, v * 0.21)), next = Math.min(168, v * 0.36), fork = next + reach, start = v - 28;
  const lane = Math.min(130, w * 0.3), sy = next + 8, half = Math.min(lane - BIG / 2 - 8, x - lane - 6);
  const sign = (side: Side): Pt => ({ x: side ? x + lane : x - lane, y: sy });
  return {
    x, next, fork, start, half, sign,
    stop: (k: number): Pt => ({ x, y: next - GAP * k }),
    bend: (side: Side): Bend => { const s = sign(side); return [{ x, y: fork }, { x, y: fork - reach * 0.5 }, { x: s.x, y: sy + reach * 0.62 }, s]; },
    ahead: [{ x, y: fork }, { x, y: mix(fork, next, 1 / 3) }, { x, y: mix(fork, next, 2 / 3) }, { x, y: next }] as Bend,
  };
}
const bendMix = (a: Bend, b: Bend, f: number) => a.map((p, i) => mid(p, b[i], f)) as Bend;
const d = (b: Bend) => `M${b[0].x} ${b[0].y}C${b[1].x} ${b[1].y} ${b[2].x} ${b[2].y} ${b[3].x} ${b[3].y}`;

// ── Small parts ──
const TURN = ['M17 19v-7.5H7M10.5 8 7 11.5l3.5 3.5', 'M7 19v-7.5h10M13.5 8l3.5 3.5-3.5 3.5'], AHEAD = 'M12 20V5M8 9l4-4 4 4';
const stroke = (path: string, size: number, c: string, w = 2.1) => (
  <svg viewBox="0 0 24 24" class="flex-none" width={size} height={size} fill="none" stroke={c} stroke-width={w} stroke-linecap="round" stroke-linejoin="round"><path d={path} /></svg>
);
/** A song's title and artist, as bars. */
const names = (x: number, y: number, seen: number, { wide = 74, right = false, lit = 'rgba(255,255,255,.92)' } = {}) => seen > 0 && (
  <span class={`flex flex-col ${right ? 'items-end' : ''}`} style={{ ...box(right ? x - wide : x, y - 10, wide, 20), opacity: seen, gap: '6px' }}>
    <span class="block h-[7px] w-full flex-none rounded-full" style={{ background: lit }} /><span class="block h-[6px] w-3/5 flex-none rounded-full bg-white/25" />
  </span>
);
/** A cover on the road: the ground shows as a ring around it, and the next song has the accent outline. */
const stop = (hue: number, p: Place, outline = 0) => p.seen > 0 && (
  <span style={{ ...on(p, p.size), opacity: p.seen, borderRadius: `${p.size * 0.26}px`, ...cover(hue), boxShadow: `0 0 0 ${outline ? 2.5 : 0}px rgb(255 214 10 / ${outline}), 0 0 0 ${outline ? 5.5 : 4}px var(--ground)` }} />
);

type Draw = {
  w: number; v: number; road: Road;
  /** How far the arrow is through the song, 0..1. */
  drive: number;
  /** Where the covers come from while they travel here, and how far they are. */
  from?: (k: number) => Pt & { size: number }; fly?: number;
  press?: 'left' | 'right';
};
export function songRoad({ w, v, road: r, drive, from, fly = 1, press }: Draw) {
  const g = layRoad(w, v), { x } = g;
  const { fork, was, side, looked: l, lit, swing, change } = r;
  const turning = swing < 1, moving = change < 1;
  const far = (1 - side) as Side;
  const here = part(fly, 0.4, 1, out); // everything that doesn't travel fades in
  const roads: ComponentChildren[] = [], lines: ComponentChildren[] = [], things: ComponentChildren[] = [];
  const line = (path: string, c: string, seen = 1) => { if (seen > 0) roads.push(<path d={path} stroke={c} opacity={seen} />); };
  /** The accent, up to `short` before the end of a way. */
  const lead = (path: string, seen: number, short = 0) => {
    if (seen <= 0) return;
    lines.push(<path d={path} opacity={0.62 * seen} pathLength={1} stroke-dasharray={`${1 - short} 1`} />);
  };
  const top = -20;
  /** The ground under something see-through, so that no road shows in it. */
  const under = (p: Pt, size: number) => things.push(<span style={{ ...on(p, size + 8), borderRadius: `${size * 0.3}px`, background: 'var(--ground)' }} />);
  const sign = (way: Way, s: Side, p: Pt, { lit = 0, seen = 1, label = seen, size = SIGN, wait = 1 }: { lit?: number; seen?: number; label?: number; size?: number; wait?: number }) => {
    if (seen <= 0) return;
    things.push(way.known && lit === 0
      ? stop(way.songs[0], { ...p, size, seen: seen * wait })
      : <span class="grid place-items-center" style={{ ...on(p, size), opacity: seen, borderRadius: `${size * 0.28}px`, background: lit > 0.5 ? ACCENT : BADGE, boxShadow: '0 0 0 4px var(--ground)' }}>
        {way.known ? <span style={{ width: `${size - 6}px`, height: `${size - 6}px`, borderRadius: '8px', ...cover(way.songs[0]) }} /> : stroke(TURN[s], size * 0.6, lit > 0.5 ? ON_ACCENT : '#e6e6e6')}
      </span>);
    if (label > 0) things.push(
      <span class="flex flex-col items-center" style={{ ...box(p.x - g.half, p.y - SIGN / 2 - 8 - LABEL, g.half * 2, LABEL), opacity: label, gap: '5px' }}>
        <span class="whitespace-nowrap font-bold text-white" style={{ fontSize: '14.5px', lineHeight: '18px' }}>{way.name}</span><span class="block h-[6px] w-11 rounded-full bg-white/25" />
      </span>);
  };

  // Heights of the arrow, and of the road driven under it.
  const at = mix(g.start, g.fork, clamp(drive));
  const glide = part(change, 0.4, 1, inOut);
  const y = moving ? mix(mix(g.fork, g.next, part(change, 0, 0.4, inOut)), g.start, glide) : at;

  if (turning) {
    // `lit` is 0 when the turn was made on another device: this one goes from its own road straight into it.
    const p = part(swing, 0, 0.8, inOut), settled = part(swing, 0.55, 1, out), leaving = 1 - part(swing, 0, 0.4), shown = part(swing, 0.25, 0.75), over = part(swing, 0, 0.3, inOut);
    const taken = bendMix(g.bend(side), g.ahead, p), old = bendMix(g.ahead, g.bend(far), p), way = was.sides[side]!, other = was.sides[far], to = taken[3], seen = mix(lit, 1, p);
    if (other) { // what else was on offer is pushed out by the road that comes there
      const push = 0.55 * (g.sign(far).x - x) * p, b = g.bend(far), gone: Bend = [b[0], b[1], { ...b[2], x: b[2].x + push }, { ...b[3], x: b[3].x + push }];
      line(d(gone), SIDE, leaving);
      sign(other, far, gone[3], { seen: leaving });
    }
    if (fork.sides[side]) line(d(g.bend(side)), SIDE, settled);
    line(d(old), SIDE);
    line(`M${old[3].x} ${old[3].y}V${top}`, ROAD, (1 - lit) * leaving);
    line(`M${to.x} ${to.y}V${top}`, ROAD, seen);
    line(d(taken), SIDE);
    line(d(taken), ROAD, seen);
    lead(d(taken), mix(lit, 1, over), 0.2);
    lead(d(old), (1 - lit) * (1 - over), 0.25);
    const left = fork.sides[far]!, size = mix(mix(SIGN, 44, lit), BIG, p), oldSize = mix(mix(BIG, 36, lit), SIGN, p);
    for (const k of [1, 2]) if (lit < 1) things.push(stop(was.ahead.songs[k], { ...g.stop(k), size: SMALL, seen: (1 - lit) * leaving }), names(x + 31, g.stop(k).y, (1 - lit) * leaving));
    under(old[3], oldSize);
    things.push(stop(left.songs[0], { ...old[3], size: oldSize, seen: mix(mix(1, 0.5, lit), 1, p) }, (1 - lit) * (1 - p)));
    things.push(<span style={{ opacity: settled }}>{label(left.name, g.sign(far), g.half)}</span>);
    if (lit < 1) things.push(<span style={{ opacity: (1 - lit) * leaving }}>{label(way.name, g.sign(side), g.half)}</span>);
    if (fork.sides[side]) sign(fork.sides[side]!, side, g.sign(side), { seen: settled });
    for (const k of [1, 2]) {
      const a = { x: g.sign(side).x, y: g.sign(side).y - GAP * k }, b = g.stop(k), q = mid(a, b, p), right = side === 1;
      things.push(stop(fork.ahead.songs[k], { ...q, size: SMALL, seen }));
      // Names stand on the inner side while a way is looked at; on the road they are on the right.
      things.push(right ? names(q.x - 31, q.y, leaving * lit, { right }) : names(q.x + 31, q.y, seen));
      if (right) things.push(names(q.x + 31, q.y, settled));
    }
    under(to, size);
    things.push(stop(way.songs[0], { ...to, size, seen: way.known ? 1 : shown }, seen));
    if (!way.known) things.push(<span class="grid place-items-center" style={{ ...on(to, size), opacity: 1 - shown, borderRadius: '12px', background: lit ? ACCENT : BADGE }}>{stroke(TURN[side], 26, lit ? ON_ACCENT : '#e6e6e6')}</span>);
  } else if (moving) {
    // The arrow drives up to the stop, then the view follows and every song comes one stop nearer.
    const songs = was.ahead.songs, seen = 1 - part(change, 0, 0.25);
    ([0, 1] as Side[]).forEach((s) => { const o = was.sides[s]; if (o) { line(d(g.bend(s)), SIDE, seen); sign(o, s, g.sign(s), { seen }); } });
    line(`M${x} ${v + 20}V${top}`, ROAD);
    things.push(stop(songs[0], { ...mid(g.stop(0), { x, y: g.start }, glide), size: BIG, seen: 1 - part(change, 0.15, 0.45) }, 1));
    for (let k = 1; k < 4; k++) {
      const a = g.stop(k), b = g.stop(k - 1), p = mid(a, b, glide);
      things.push(stop(songs[k], { ...p, size: k === 1 ? mix(SMALL, BIG, glide) : SMALL, seen: 1 }, k === 1 ? glide : 0));
      things.push(names(p.x + 31, p.y, k === 1 ? 1 - part(change, 0.3, 0.7) : 1));
    }
  } else {
    const dim = here * r.offered, place = (k: number): Place => {
      const p = g.stop(k), size = k ? SMALL : BIG;
      if (!from || fly >= 1) return { ...p, size, seen: 1 };
      const f = clamp((fly - k * 0.05) / 0.6), a = from(k), up = out(f);
      return { x: mix(a.x, p.x, inOut(f)), y: mix(a.y, p.y, up), size: mix(a.size, size, up), seen: 1 };
    };
    ([0, 1] as Side[]).forEach((s) => { const o = fork.sides[s]; if (o && !(s === side && l > 0)) line(d(g.bend(s)), SIDE, dim); });
    line(`M${x} ${g.next}V${top}`, ROAD, here * (1 - l));
    line(`M${x} ${g.fork}V${g.next}`, l > 0.5 ? SIDE : ROAD, here);
    lead(`M${x} ${Math.min(y, g.fork)}V${g.next}`, here * (1 - l));
    if (l > 0) {
      const s = g.sign(side);
      line(d(g.bend(side)), l > 0.5 ? ROAD : SIDE);
      line(`M${s.x} ${s.y}V${top}`, ROAD, l);
      lead(d(g.bend(side)), l, mix(1, 0.2, l));
      lead(`M${s.x} ${s.y - 26}V${s.y - GAP + 24}`, l);
      for (const k of [1, 2]) {
        const q = { x: s.x, y: s.y - GAP * k }, right = side === 1;
        things.push(stop(fork.sides[side]!.songs[k], { ...q, size: SMALL, seen: l }), names(right ? q.x - 31 : q.x + 31, q.y, l, { right }));
      }
    }
    ([0, 1] as Side[]).forEach((s) => {
      const o = fork.sides[s], me = s === side ? l : 0;
      // A way looked at shows its next songs where its name was.
      if (o) sign(o, s, g.sign(s), { seen: dim, lit: me, label: dim * (1 - me), size: mix(SIGN, 44, me) });
    });
    for (const k of [2, 1, 0]) {
      const p = place(k), n = k === 0;
      if (n && l > 0) under(p, mix(p.size, 36, l));
      things.push(stop(fork.ahead.songs[k], { ...p, size: n ? mix(p.size, 36, l) : p.size, seen: n ? mix(1, 0.5, l) : 1 - l }, n ? here * (1 - l) : 0));
      if (k) things.push(names(p.x + 31, p.y, here * (1 - l), { wide: k === 1 ? 74 : 58 }));
    }
  }
  line(`M${x} ${moving ? v + 20 : g.start}V${g.fork}`, ROAD, here);
  // While the view turns or stands, the accent runs from the arrow to the fork; what follows it is drawn above.
  if (!moving && y > g.fork) lines.push(<path d={`M${x} ${y}V${g.fork}`} opacity={0.62 * here} />);

  const edge = 1 - here; // the covers may cross the top while they travel
  const mask = `linear-gradient(rgb(0 0 0 / ${edge}), #000 56px)`;
  const nowY = Math.max(y, g.fork + 4 + LABEL / 2);
  return (
    <div class="absolute inset-0" style={fly < 1 ? undefined : { overflow: 'hidden', maskImage: mask, WebkitMaskImage: mask }}>
      <svg class="absolute left-0 top-0" width={w} height={v} fill="none" style={{ overflow: 'hidden' }}>
        <g stroke-width={WIDTH}>{roads}</g>
        <g stroke={ACCENT} stroke-width="4">{lines}</g>
        <g stroke={ACCENT} stroke-width={WIDTH} stroke-linecap="round" opacity={here}>
          {y < g.start && <path d={`M${x} ${g.start}V${y}`} />}
          {moving && <path d={`M${x} ${v + 20}V${Math.max(y, g.start)}`} opacity={part(change, 0, 0.3) * (1 - part(change, 0.4, 0.95))} />}
        </g>
      </svg>
      {things}
      <span class="grid place-items-center rounded-full" style={{ ...on({ x, y }, ARROW * 2), opacity: here, background: ACCENT, boxShadow: '0 0 0 3px var(--ground)' }}>
        <svg viewBox="0 0 24 24" width="25" height="25" fill={ON_ACCENT}><path d="M12 3.6 18.6 19 12 15.9 5.4 19z" /></svg>
      </span>
      {names(x + ARROW + 15, nowY, here * (moving ? Math.max(1 - part(change, 0, 0.3), part(change, 0.45, 0.9)) : 1), { wide: 82 })}
      {touch(g.sign(0), press === 'left')}{touch(g.sign(1), press === 'right')}
    </div>
  );
}
const label = (name: string, p: Pt, half: number) => (
  <span class="flex flex-col items-center" style={{ ...box(p.x - half, p.y - SIGN / 2 - 8 - LABEL, half * 2, LABEL), gap: '5px' }}>
    <span class="whitespace-nowrap font-bold text-white" style={{ fontSize: '14.5px', lineHeight: '18px' }}>{name}</span><span class="block h-[6px] w-11 rounded-full bg-white/25" />
  </span>
);

/** The card over the road: the next song, when it comes, and the way it is on. */
export function roadCard(x: number, y: number, w: number, r: Road, drive: number, h = 64) {
  const looking = r.looked > 0.5, secs = Math.max(1, Math.round(214 * (1 - clamp(drive)))), way = r.fork.sides[r.side];
  return (
    <div class="flex items-center rounded-[14px]" style={{ ...box(x, y, w, h), background: '#2a2a2a', padding: '0 14px', gap: '14px' }}>
      {stroke(looking ? TURN[r.side] : AHEAD, 25, ACCENT, 2.3)}
      <span class="min-w-0 flex-1">
        <span class="block h-[8px] rounded-full bg-white/90" style={{ width: looking ? '96px' : '112px' }} />
        <span class="flex items-center whitespace-nowrap tabular-nums" style={{ marginTop: '8px', gap: '6px', fontSize: '13px', lineHeight: '15px', color: DIM }}>
          {looking ? `${way?.name} · after this song` : <><span class="block h-[6px] w-14 rounded-full bg-white/25" />· in {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</>}
        </span>
      </span>
      {!looking && r.fork.ahead.name && <span class="rounded-[9px] font-semibold" style={{ padding: '6px 12px', fontSize: '13px', lineHeight: '17px', background: `${ACCENT}33`, color: ACCENT, opacity: r.swing < 1 ? part(r.swing, 0.3, 0.8) : 1 }}>{r.fork.ahead.name}</span>}
    </div>
  );
}
/** Cancel, or take the way that is looked at. */
export const roadChoice = (x: number, y: number, w: number, seen: number, h = 52, size = 15) => seen > 0 && (
  <div class="flex text-center font-semibold" style={{ ...box(x, y, w, h), gap: '10px', fontSize: `${size}px`, lineHeight: `${h}px`, opacity: seen }}>
    <span class="flex-1 rounded-full" style={{ background: '#3a3a3c' }}>Cancel</span>
    <span class="rounded-full" style={{ flex: '2', background: ACCENT, color: ON_ACCENT }}>Take this route</span>
  </div>
);

// ── The phone's queue sheet: a list, and the same songs on a road ──
const LISTED = 'M6.5 4h7M6.5 8h7M6.5 12h7M2.5 4h.01M2.5 8h.01M2.5 12h.01';
const ROUTE = 'M4 13.500V5a2 2 0 0 1 4 0v6a2 2 0 0 0 4 0V2.500M4 14.800a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.600zM12 3.800a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.600z';
const CLOCK = ['21:40', '21:44', '21:49', '21:53', '21:58', '22:02', '22:07'];
export const SHEET = 370; // the sheet's width in the app's own units; the phone scales it
type Sheet = {
  h: number; road: Road; drive: number;
  /** 0 is the list, 1 the road; the covers travel between. */
  fly: number;
  /** Songs Auto-Play has added so far, and all of the list's covers: yours, then its own. */
  added?: number; rows: number[]; own: number;
  press?: 'Roadmap' | 'left' | 'right' | 'Take';
};
export function queueSheet({ h, road, drive, fly, added = 9, rows, own, press }: Sheet) {
  const w = SHEET, foot = h - 74, cardY = 140, viewY = cardY + 60, v = foot - viewY - 4, list = 1 - part(fly, 0, 0.35);
  const rowY = (k: number) => 276 + k * 58 + (k >= own ? 42 : 0), autoY = rowY(own) - 48;
  const onRoad = fly > 0.5, choice = road.looked;
  return (
    <div class="absolute left-0 top-0 overflow-hidden text-white" style={{ width: `${w}px`, height: `${h}px`, background: `linear-gradient(hsl(${road.now} 40% 7% / ${list}), transparent 60%), ${GROUND}`, '--ground': GROUND, borderRadius: '26px 26px 0 0', borderTop: '1px solid rgba(255,255,255,.12)' }}>
      <span class="rounded-full bg-white/30" style={box(w / 2 - 17, 10, 34, 4)} />
      <div class="flex rounded-full border border-white/20 text-center font-semibold" style={{ ...box(16, 32, w - 90, 38), padding: '3px', fontSize: '14px', background: '#101010' }}>
        {([['List', LISTED], ['Roadmap', ROUTE]] as const).map(([name, path], i) => {
          const sel = (i === 1) === onRoad;
          return (
            <span key={name} class="flex flex-1 items-center justify-center gap-1.5 rounded-full border transition-colors duration-200" style={sel ? { background: `${ACCENT}3d`, borderColor: `${ACCENT}88` } : { borderColor: 'transparent', color: DIM }}>
              <span class="flex" style={sel ? { color: ACCENT } : undefined}>{icon(path, 'size-3.5')}</span>{name}
            </span>
          );
        })}
      </div>
      <span class="text-center font-bold" style={{ ...box(w - 70, 32, 62, 38), fontSize: '14px', lineHeight: '38px', color: ACCENT }}>Clear</span>
      <div class="flex text-center font-semibold" style={{ ...box(16, 84, w - 32, 38), gap: '8px', fontSize: '13px' }}>
        {([['Shuffle', GLYPH.shuffle, false], ['Auto-Play', GLYPH.sparkle, true], ['Repeat', GLYPH.repeat, false]] as const).map(([name, path, sel]) => (
          <span key={name} class="flex flex-1 items-center justify-center gap-1.5 rounded-full" style={sel ? { background: ACCENT, color: ON_ACCENT } : { background: '#1c1c1e' }}>{icon(path, 'size-3.5', sel)}{name}</span>
        ))}
      </div>

      {list > 0 && (
        <div class="absolute inset-x-0 top-0 overflow-hidden" style={{ height: `${foot}px`, opacity: list }}>
          <span style={{ ...box(41, 200, 2, rowY(own - 1) - 200), background: `${ACCENT}99` }} />
          <span style={{ ...box(41, rowY(own - 1), 2, Math.max(0, Math.min(added, rows.length - own)) * 58), background: `${ACCENT}48`, transition: 'height .4s' }} />
          <span class="grid place-items-center" style={{ ...box(18, 140, 48, 48), borderRadius: '10px', ...cover(road.now) }} />
          {names(82, 164, 1, { wide: 128, lit: ACCENT })}
          <span class="rounded-full bg-white/15" style={box(18, 199, w - 36, 2)}><span class="block h-full rounded-full" style={{ width: `${drive * 100}%`, background: ACCENT }} /></span>
          <p style={{ ...box(78, 218, w - 90, 18), fontSize: '13.5px', lineHeight: '18px', color: DIM }}><b class="font-semibold text-white/80">Next up</b>&ensp;{own} songs · 13 min</p>
          <span class="grid place-items-center" style={{ ...on({ x: 42, y: autoY + 2 }, 22), color: ACCENT, background: GROUND }}>{icon(GLYPH.sparkle, 'size-4', true)}</span>
          <p style={{ ...box(78, autoY - 7, w - 90, 18), fontSize: '13.5px', lineHeight: '18px', color: DIM }}><b class="font-semibold text-white/80">Auto-Play</b>&ensp;from this song</p>
          {rows.map((hue, k) => {
            const seen = k < own + Math.max(0, added);
            return (
              <div key={k} class="transition-all duration-500" style={{ opacity: seen ? 1 : 0, transform: `translateX(${seen ? 0 : 18}px)` }}>
                {(k > 2 || fly === 0) && <span style={{ ...on({ x: 42, y: rowY(k) }, 44), borderRadius: '11px', ...cover(hue), boxShadow: `0 0 0 3px ${GROUND}` }} />}
                {names(78, rowY(k), 1, { wide: [132, 104, 120, 96, 138, 110, 124][k % 7] })}
                <span class="text-right tabular-nums" style={{ ...box(w - 72, rowY(k) + 2, 52, 16), fontSize: '12px', lineHeight: '16px', color: DIM }}>{CLOCK[k]}</span>
              </div>
            );
          })}
        </div>
      )}

      {fly > 0 && (
        <>
          <div class="overflow-visible" style={box(0, viewY, w, v)}>
            {songRoad({ w, v, road, drive, fly, from: (k) => ({ x: 42, y: rowY(k) - viewY, size: 44 }), press: press === 'left' || press === 'right' ? press : undefined })}
          </div>
          <div style={{ opacity: part(fly, 0.4, 1, out) }}>{roadCard(16, cardY - 6, w - 32, road, drive)}</div>
        </>
      )}

      {choice < 1 && (
        <div class="flex items-center justify-center" style={{ ...box(0, foot + 8, w, 52), gap: '40px', opacity: road.swing < 1 && road.lit ? part(road.swing, 0.2, 0.6) : 1 - choice }}>
          {icon(GLYPH.prev, 'size-6 text-white', true)}
          <span class="grid place-items-center rounded-full" style={{ width: '52px', height: '52px', background: ACCENT, color: ON_ACCENT }}>{icon(GLYPH.pause, 'size-7', true)}</span>
          {icon(GLYPH.next, 'size-6 text-white', true)}
        </div>
      )}
      {roadChoice(16, foot + 8, w - 32, road.swing < 1 ? road.lit * (1 - part(road.swing, 0, 0.4)) : choice)}
      {touch({ x: 16 + (w - 90) * 0.75, y: 51 }, press === 'Roadmap', 50)}
      {touch({ x: w * 0.68, y: foot + 34 }, press === 'Take', 60)}
    </div>
  );
}

// ── The Companion's drawer, on its Roadmap tab (mai_an_mac/src/ui/road.dart) ──
export const DRAWER = 376;
export function roadDrawer({ h, road, drive, press }: { h: number; road: Road; drive: number; press?: 'left' | 'right' | 'Take' }) {
  const w = DRAWER, y0 = 236, foot = h - 66, v = foot - y0 - 8, choice = road.swing < 1 ? road.lit * (1 - part(road.swing, 0, 0.4)) : road.looked;
  return (
    <div class="absolute left-0 top-0 overflow-hidden text-white" style={{ width: `${w}px`, height: `${h}px`, background: '#17171a', borderLeft: '1px solid #333336', '--ground': '#17171a' }}>
      <p class="font-bold" style={{ ...box(18, 14, 220, 20), fontSize: '16px', lineHeight: '20px' }}>Now playing</p>
      <p style={{ ...box(18, 35, 240, 16), fontSize: '12.5px', lineHeight: '16px', color: DIM }}>On Phone · 7 tracks up next</p>
      <span class="flex text-white/60" style={box(w - 34, 22, 16, 16)}>{icon(GLYPH.close, 'size-4')}</span>
      <span style={box(0, 62, w, 1)}><span class="block h-full bg-white/10" /></span>
      <span style={{ ...box(18, 76, 76, 76), borderRadius: '12px', ...cover(road.now) }} />
      {names(108, 98, 1, { wide: 120 })}
      <span class="rounded-full font-bold" style={{ ...box(108, 122, 84, 21), fontSize: '11.5px', lineHeight: '21px', textAlign: 'center', background: ACCENT, color: ON_ACCENT }}>Auto-Play</span>
      <div class="flex rounded-[11px] text-center font-semibold" style={{ ...box(12, 166, 196, 32), padding: '3px', fontSize: '12.5px', lineHeight: '26px', background: '#1f1f22', color: DIM }}>
        {['Queue', 'Roadmap', 'Lyrics'].map((x) => <span key={x} class="flex-1 rounded-[8px]" style={x === 'Roadmap' ? { background: '#0b0b0c', color: '#fff', flex: '1.3' } : undefined}>{x}</span>)}
      </div>
      <div style={box(0, y0, w, v)}>{songRoad({ w, v, road, drive, press: press === 'Take' ? undefined : press })}</div>
      {roadCard(12, 206, w - 24, road, drive, 56)}
      {choice < 1 && <p style={{ ...box(14, foot + 22, w - 28, 18), fontSize: '13px', lineHeight: '18px', color: DIM, opacity: 1 - choice }}>Click a side road to change direction.</p>}
      {roadChoice(12, foot + 12, w - 24, choice, 36, 13.5)}
      {touch({ x: w * 0.65, y: foot + 30 }, press === 'Take', 50)}
    </div>
  );
}

/** Draws its child in the app's own units, `w` of them across, scaled to the room there is. */
export function Scaled({ w, init, children }: { w: number; init: [number, number]; children: (h: number) => ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);
  const [[pw, ph], set] = useState(init);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const look = () => { const a = el.clientWidth, b = el.clientHeight; if (a && b) set((o) => (o[0] === a && o[1] === b ? o : [a, b])); };
    look();
    const ro = new ResizeObserver(look);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return <div ref={ref} class="absolute inset-0 overflow-hidden"><div class="absolute left-0 top-0" style={{ transform: `scale(${pw / w})`, transformOrigin: '0 0' }}>{children((ph / pw) * w)}</div></div>;
}

// ── The road the demos drive ──
// Your own queue; Jazz is looked at and taken; a song of it is played; then back, and Jazz stays where it was left.
export const QUEUE: Way = { name: '', songs: [30, 265, 330, 200, 215, 190, 230] };
const JAZZ: Way = { name: 'Jazz', songs: [180, 45, 300, 95, 350, 20] }, CALM: Way = { name: 'Calmer', songs: [240, 200, 170, 280] };
const LIVELY: Way = { name: 'More energy', songs: [10, 60, 340] };
export const ROAD_CUES: Cue[] = [
  { ms: 0, do: 'offer', sides: [JAZZ, CALM] },
  { ms: 2200, do: 'look', side: 0 },
  { ms: 4600, do: 'take', offer: CALM },
  { ms: 7400, do: 'next' },
  { ms: 8500, do: 'offer', sides: [LIVELY, { ...QUEUE, name: 'My queue', known: true }] },
  { ms: 10000, do: 'look', side: 1 },
  { ms: 12000, do: 'take', offer: LIVELY },
];
export const ROAD_MS = 14500;
// The same drive for two screens: Jazz is taken on the computer, and the phone turns with it; the phone goes back, and the
// computer follows. What one is only looking at stays on that one.
const start: Cue = { ms: 0, do: 'offer', sides: [JAZZ, CALM] }, later: Cue[] = [{ ms: 6400, do: 'next' }, { ms: 7200, do: 'offer', sides: [LIVELY, { ...QUEUE, name: 'My queue', known: true }] }];
export const BOTH_MS = 13500, HOP = 420; // how long a turn takes to reach the other one
export const MAC_CUES: Cue[] = [start, { ms: 1700, do: 'look', side: 0 }, { ms: 3500, do: 'take', offer: CALM }, ...later, { ms: 10400 + HOP, do: 'take', side: 1, offer: LIVELY }];
export const PHONE_CUES: Cue[] = [start, { ms: 3500 + HOP, do: 'take', side: 0, offer: CALM }, ...later, { ms: 8600, do: 'look', side: 1 }, { ms: 10400, do: 'take', offer: LIVELY }];
/** How far the song is: it ends when the next one comes. */
export const driveAt = (ms: number, end = 7400) => (ms < end ? 0.26 + 0.74 * clamp(ms / end) : 0.32 * clamp((ms - end - CHANGE) / 6700));
/** The finger, or the pointer, just before what it does. */
export const pressAt = (ms: number, cues = ROAD_CUES): 'left' | 'right' | 'Take' | undefined => {
  let looked = false;
  for (const c of cues) {
    if (ms >= c.ms - 420 && ms < c.ms) { if (c.do === 'look') return c.side ? 'right' : 'left'; if (c.do === 'take' && looked) return 'Take'; }
    looked = c.do === 'look' || (looked && c.do !== 'take');
  }
  return undefined;
};
