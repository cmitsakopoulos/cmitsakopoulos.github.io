import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { ACCENT, GLYPH, ON_ACCENT, bar, clamp, cover, icon, levels, tabs } from './maiAnKit';

// The phone app's screens, as mai_an_flutter draws them, for both demos: the player and its dial (player_controls.dart),
// the Hub with its stage (hub_stage.dart,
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
const QUEUE = 'M2 4h8M2 8h8M2 12h5M13 4v7a1.5 1.5 0 1 1-1.5-1.5';
const SYNC = 'M13.5 6.500A5.8 5.8 0 0 0 3.2 4.800M2.5 9.500a5.8 5.8 0 0 0 10.3 1.700M3 2v3h3M13 14v-3h-3';
const PERSON = 'M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 14c.4-3 2.8-4.6 6-4.6s5.6 1.6 6 4.6z';
export const CHAT = 'M2 3h9v6H5.5L3 11V9H2zM13 6h1.5v6H13.5v2L11 12H6.5v-1';
const PARTY = 'M2 14 5.5 5.5l5 5zM10 5.5c0-1.5.8-2.5 2.2-2.5M11.5 8c1-.8 2-.8 3-.2M8 2.5v1M13.5 5.5h.01';

/** Progress on the outline of a rounded box, as outline_progress.dart draws it: from the left end along the top and the
 *  bottom together, meeting at the right. The box it is in must be positioned; it takes that box's corners. */
export const outline = (at: number, width = 1.5) => (
  <span class="absolute inset-0" style={{ clipPath: `inset(0 ${(1 - clamp(at)) * 100}% 0 0)`, border: `${width}px solid ${ACCENT}`, borderRadius: 'inherit' }} />
);
/** The mini player over the dock: the cover fills its left end, play is its one button, and the song runs along its edge. */
export const miniBar = (hue: number, at: number, { playing = true } = {}) => (
  <div class="absolute inset-x-2.5 bottom-[3.1rem] h-[2.6rem] rounded-[1.05rem] bg-[#141416]/95" style={{ boxShadow: 'inset 0 0 0 1px rgb(255 255 255 / .16)' }}>
    <div class="flex h-full items-center gap-2.5 overflow-hidden rounded-[inherit] pr-4">
      <span class="h-full w-[2.7rem] flex-none" style={cover(hue)} />
      <span class="min-w-0 flex-1 space-y-1.5">{bar(58, 'bg-white/85')}{bar(36)}</span>
      <span class="flex" style={{ color: ACCENT }}>{icon(playing ? GLYPH.pause : GLYPH.play, 'size-5', true)}</span>
    </div>
    {outline(at)}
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
export function player({ w, h, hue, at, secs = 252, quality = 'FLAC', press, lyrics = 0, sung = 0, swipe }: Player) {
  const k = Math.min(1, 0.62 + (w - 120) / 300);
  const side = 16 * k, c = Math.min(w - 2 * side, h * 0.42);
  const r = Math.min(70, (w - 40 * k) / 2 - 4), hub = 42 * k;
  const need = c + 12 + 30 + 32 + r + 15 + hub / 2, top = 30 + Math.max(0, (h - 30 - 18 - need) / 2);
  const y2 = top + c + 13, y3 = y2 + 33, cy = y3 + 27 + r + 6, cx = w / 2;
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
      <div class="flex items-center" style={box(side + 2, y2, w - 2 * side - 4, 24)}>
        <span class="flex-1 space-y-1.5">{bar(58, 'bg-white/90', 'h-2.5')}{bar(42, 'bg-white/35', 'h-[7px]')}</span>
        {icon('M8 3.5h.01M8 8h.01M8 12.5h.01', 'size-3.5 text-white/80')}
      </div>
      <span class="rounded-full bg-white/15" style={box(side + 2, y3, w - 2 * side - 4, 4)}>
        <span class="absolute inset-y-0 left-0 rounded-full" style={{ width: `${at * 100}%`, background: ACCENT }} />
        <span class="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" style={{ left: `${at * 100}%` }} />
      </span>
      <p class="flex justify-between tabular-nums text-white/50" style={{ ...box(side + 2, y3 + 8, w - 2 * side - 4, 10), fontSize: `${8 * k}px`, lineHeight: '10px' }}>
        <span>{clock(at * secs)}</span><span>{clock(secs)}</span>
      </p>
      <span class="absolute whitespace-nowrap rounded-full bg-white/10 font-semibold text-white/60" style={{ left: `${cx + 17}px`, top: `${cy - r - 13}px`, padding: '3px 8px', fontSize: `${7.5 * k}px`, lineHeight: 1.2 }}>{quality}</span>
      {([['Lyrics', GLYPH.lyrics], ['Plays on', GLYPH.phone], ['Queue', QUEUE]] as const).map(([name, d], i) => {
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

// ── The Hub: a stage with you in the middle, one card of what is going on, and the ways on ──
type Hub = {
  w: number; h: number; view: 'Devices' | 'Friends'; t: number;
  stage: (w: number, h: number) => ComponentChildren;
  card?: ComponentChildren; sync?: boolean; unread?: number; press?: 'card' | 'Messages'; mini?: ComponentChildren;
};
export const count = (n: number, cls = '') => (
  <span class={`grid h-[11px] min-w-[11px] place-items-center rounded-full px-[3px] font-bold tabular-nums ${cls}`} style={{ background: ACCENT, color: ON_ACCENT, fontSize: '7.5px', lineHeight: 1 }}>{n}</span>
);
export function hub({ w, h, view, stage, card, sync, unread = 0, press, mini }: Hub) {
  // Friends keeps room for its card, so that nothing moves when one comes.
  const low = mini ? 98 : 52, waysY = h - low - 34, cardY = waysY - 46, top = 84, end = (card || view === 'Friends' ? cardY : waysY) - (sync ? 28 : 4);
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
      {sync && <span class="absolute left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 px-2.5 font-semibold" style={{ top: `${end + 4}px`, height: '19px', background: CARD, fontSize: '8px' }}><span class="flex" style={{ color: ACCENT }}>{icon(SYNC, 'size-2.5')}</span>Sync now</span>}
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

/** Your devices, as the Hub's stage has them (hub_links.dart): the line says how one is reached, the mark beside it says
 *  the same, and arrows run along it the way things go. A song runs in the accent, changes in green. */
const WIFI = 'M2 6.5a8.5 8.5 0 0 1 12 0M4.8 9.500a4.5 4.5 0 0 1 6.4 0M8 12.500h.01', GLOBE = 'M8 14.500a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM1.5 8h13M8 1.500c2.2 2.2 2.2 10.8 0 13M8 1.500c-2.2 2.2-2.2 10.8 0 13';
const LAN = 'M6 2h4v3.500H6zM2 10.500h4V14H2zM10 10.500h4V14h-4zM8 5.500V8M4 10.500V8h8v2.5', RELAY = 'M8 9.500a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM1.5 8h3M11.5 8h3M4.5 4.500a5 5 0 0 1 7 0M4.5 11.500a5 5 0 0 0 7 0';
export const LINKS = [
  { sub: 'Wi-Fi · 12 ms', dash: '.1 6', w: 2.4, mark: WIFI }, { sub: 'direct · 48 ms', dash: '7 6', w: 1.8, mark: GLOBE }, { sub: 'relay · 91 ms', dash: '.1 4.5', w: 1.8, mark: RELAY },
];
export function devices(w: number, h: number, phase: number, away: number, t: number, changes = 0) {
  const c = { x: w / 2, y: mix(h * 0.68, h * 0.77, away) }, server = { x: w * 0.6, y: 43 }, mac = { x: w * 0.17, y: h * 0.36 }, tab = { x: w * 0.86, y: h * 0.56 };
  const l = LINKS[phase];
  const node = (p: Pt, d: string, on_: boolean) => (
    <>
      <span class="grid place-items-center rounded-full border border-white/20" style={{ ...on(p, 34), background: '#2c2c2e', color: on_ ? '#fff' : DIM }}>{icon(d, 'size-4')}</span>
      <span class="rounded-full" style={{ ...on({ x: p.x + 14, y: p.y + 14 }, 6), background: on_ ? GREEN : '#636366', boxShadow: '0 0 0 1.5px #000' }} />
    </>
  );
  // A link bends a little; it runs from rim to rim.
  const link = (a: Pt, ra: number, b: Pt, rb: number, bow: number) => {
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), m = { x: (a.x + b.x) / 2 - (dy / len) * bow, y: (a.y + b.y) / 2 + (dx / len) * bow };
    const at = (f: number) => mid(mid(a, m, f), mid(m, b, f), f), f0 = (ra + 4) / len, f1 = 1 - (rb + 4) / len;
    const pts = Array.from({ length: 13 }, (_, i) => at(mix(f0, f1, i / 12)));
    const arrows = (color: string, n: number) => Array.from({ length: n }, (_, i) => {
      const f = (t + i / n) % 1, p = at(mix(f0, f1, f)), q = at(mix(f0, f1, f) + 0.02), turned = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
      return <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${turned})`} opacity={Math.min(1, Math.min(f, 1 - f) * 7)} stroke-linejoin="round">
        <path d="M-2.5 -3.5 1.2 0-2.5 3.5" stroke="#000" stroke-width="5" /><path d="M-2.5 -3.5 1.2 0-2.5 3.5" stroke={color} stroke-width="1.9" /></g>;
    });
    return { d: `M${pts.map((p) => `${p.x} ${p.y}`).join('L')}`, arrows, mid: at(0.5), side: { x: -dy / len, y: dx / len } };
  };
  const song = link(server, 17, c, 23, -7), lan = link(mac, 17, server, 17, -16), idle = link(server, 17, tab, 17, -14);
  const mark = (k: ReturnType<typeof link>, d: string, color: string, by: number) => <span class="grid place-items-center" style={{ ...on({ x: k.mid.x + k.side.x * by, y: k.mid.y + k.side.y * by }, 10), color }}>{icon(d, 'size-2.5')}</span>;
  return (
    <>
      {glow(c)}
      <svg class="absolute left-0 top-0" width={w} height={h} fill="none" stroke-linecap="round">
        <path d={idle.d} stroke="#7c7c82" stroke-opacity=".55" stroke-width="1.4" stroke-dasharray="2 7" />
        <path d={lan.d} stroke={changes ? GREEN : '#7c7c82'} stroke-opacity={changes ? 0.6 : 1} stroke-width="1.8" />
        {changes > 0 && lan.arrows(GREEN, 3)}
        <path d={song.d} stroke={ACCENT} stroke-opacity=".6" stroke-width={l.w} stroke-dasharray={l.dash} />
        {song.arrows(ACCENT, 3)}
      </svg>
      {mark(lan, LAN, changes ? GREEN : DIM, -12)}{mark(song, l.mark, ACCENT, -12)}
      {node(server, GLYPH.server, true)}{label({ x: server.x, y: server.y - 20 }, 'Server', changes ? `Getting ${changes} changes` : l.sub, changes ? GREEN : DIM, true)}
      {node(mac, GLYPH.computer, true)}{label({ x: mac.x, y: mac.y + 20 }, 'Companion', '1 ms', DIM)}
      {node(tab, GLYPH.phone, false)}{label({ x: tab.x, y: tab.y + 20 }, 'Tablet', 'Asleep', DIM)}
      {you(c, GLYPH.phone)}{label({ x: c.x, y: c.y + 24 }, 'This phone', 'Streaming', ACCENT)}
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
