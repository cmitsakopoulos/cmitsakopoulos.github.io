// The drawing kit the Mai An demos share, so every device is drawn in one look: dark screens, the Cyan accent,
// covers as soft fields of colour, text as bars.
export const CYAN = '#64D2FF';
export const clamp = (x: number) => Math.max(0, Math.min(1, x));

// Covers drawn as soft fields of colour on a dark base.
export const cover = (h: number) => ({
  background: `radial-gradient(circle at 30% 35%, hsl(${h} 70% 55% / .85), transparent 55%),
    radial-gradient(circle at 75% 70%, hsl(${(h + 50) % 360} 70% 50% / .8), transparent 50%),
    linear-gradient(135deg, hsl(${h} 35% 14%), hsl(${(h + 30) % 360} 40% 7%))`,
});

export const NOTE = 'M10 2v7.3A2.5 2.5 0 1 1 8.5 7V2z';

// The link colours and dashes follow the app's own legend.
export const PATHS = {
  wifi: { word: 'Wi-Fi', ms: '12 ms', c: '#30D158', dash: '1.6 3' },
  direct: { word: 'Internet · direct', ms: '48 ms', c: '#0A84FF', dash: '6 3' },
  relay: { word: 'Relay · Europe', ms: '91 ms', c: '#BF5AF2', dash: '1 2.6' },
};

export const bar = (w: number, c = 'bg-white/25', h = 'h-1.5') => <span class={`block ${h} rounded-full ${c}`} style={{ width: `${w}%` }} />;
export const icon = (d: string, cls = 'size-3 text-white/60', fill = false) => (
  <svg viewBox="0 0 16 16" class={`flex-none ${cls}`} fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'}
    stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d={d} /></svg>
);
export const levels = (t: number, hs: number[]) => (
  <span class="flex h-3 flex-none items-end gap-px">
    {hs.map((h, k) => <span key={k} class="w-0.5 rounded-sm" style={{ height: `${h + Math.round(Math.sin(t * 20 + k) * 1.5)}px`, background: CYAN }} />)}
  </span>
);

export const tabs = (on: 'Hub' | 'Search' | 'Library') => (
  <div class="absolute inset-x-2.5 bottom-3 flex items-center rounded-full border border-white/15 bg-white/[0.06] p-1 text-center text-[0.62rem] backdrop-blur">
    {(['Hub', 'Search', 'Library'] as const).map((l) => (
      <span key={l} class={`flex-1 rounded-full py-1.5 ${l === on ? 'border font-semibold' : 'border border-transparent text-white/45'}`}
        style={l === on ? { borderColor: `${CYAN}55`, background: `${CYAN}22` } : undefined}>{l}</span>
    ))}
  </div>
);
export const sheetHandle = <span class="mx-auto block h-1 w-8 rounded-full bg-white/25" />;
