// The drawing kit the Mai An demos share, so every device is drawn as the apps draw it: the dark tokens and yellow
// accent of mai_an_flutter/lib/ui/tokens.dart, format badges on song rows, the glass dock. Covers are soft fields of
// colour and text is bars.
export const ACCENT = '#FFD60A';
export const ON_ACCENT = '#151200';
export const clamp = (x: number) => Math.max(0, Math.min(1, x));

// Covers drawn as soft fields of colour on a dark base.
export const cover = (h: number) => ({
  background: `radial-gradient(circle at 30% 35%, hsl(${h} 70% 55% / .85), transparent 55%),
    radial-gradient(circle at 75% 70%, hsl(${(h + 50) % 360} 70% 50% / .8), transparent 50%),
    linear-gradient(135deg, hsl(${h} 35% 14%), hsl(${(h + 30) % 360} 40% 7%))`,
});

export const NOTE = 'M10 2v7.3A2.5 2.5 0 1 1 8.5 7V2z';
export const GLYPH = {
  search: 'M10.5 10.5 14 14M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0',
  people: 'M6 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM1.5 13.5c.4-2.6 2.2-4 4.5-4s4.1 1.4 4.5 4zM10.5 2.8a2.3 2.3 0 0 1 0 4.5M12 9.7c1.5.5 2.3 1.8 2.5 3.8',
  library: 'M5.5 2h8.5v8.5H5.5zM2 5v9h9M11 4.5v3.2a1.3 1.3 0 1 1-1-1.3',
  cloudDown: 'M4.5 11.5H4a2.7 2.7 0 0 1-.2-5.4 4.3 4.3 0 0 1 8.4-.5A3 3 0 0 1 12 11.5h-.5M8 7.5V14M5.8 11.8 8 14l2.2-2.2',
  phone: 'M4.5 1.5h7v13h-7zM7 12.5h2',
  computer: 'M3 3h10v7.5H3zM1 13h14',
  server: 'M3 2.5h10v4H3zM3 9.5h10v4H3zM5.5 4.5h.01M5.5 11.5h.01',
  down: 'm3 6 5 5 5-5',
  close: 'M4 4l8 8M12 4l-8 8',
  prev: 'M12 3v10L5 8zM3 3h1.6v10H3z',
  next: 'M4 3v10l7-5zM11.4 3H13v10h-1.6z',
  play: 'M5 3v10l8-5z',
  pause: 'M4 3h3v10H4zM9 3h3v10H9z',
  shuffle: 'M2 4h3l6 8h3M2 12h3l6-8h3M12.5 2.5 14 4l-1.5 1.5M12.5 10.5 14 12l-1.5 1.5',
  sparkle: 'M7 1l1.3 3.7L12 6 8.3 7.3 7 11 5.7 7.3 2 6l3.7-1.3zM12.5 9l.6 1.9 1.9.6-1.9.6-.6 1.9-.6-1.9-1.9-.6 1.9-.6z',
  repeat: 'M3.5 7V6a2 2 0 0 1 2-2h7M10.5 2l2 2-2 2M12.5 9v1a2 2 0 0 1-2 2h-7M5.5 14l-2-2 2-2',
  playNext: 'M2 4h8M2 8h5M2 12h5M10 8v6l4.5-3z',
  lyrics: 'M2.5 2.5h11v8.5H7l-3 2.5V11H2.5zM5.5 5.5h5M5.5 8h3',
};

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
    {hs.map((h, k) => <span key={k} class="w-0.5 rounded-sm" style={{ height: `${h + Math.round(Math.sin(t * 20 + k) * 1.5)}px`, background: ACCENT }} />)}
  </span>
);

// The outlined format badge every song row starts with.
const FORMAT: Record<string, string> = { FLAC: '#32D2F2', WAV: '#32D2F2', MP3: '#FF9F0A', M4A: '#FF375F' };
export const badge = (format: string, cls = 'w-8 text-[0.42rem]', playing = false) => (
  <span class={`flex-none rounded border py-px text-center font-extrabold leading-normal ${cls}`}
    style={{ color: FORMAT[format], borderColor: `${FORMAT[format]}99`, background: playing ? `${FORMAT[format]}24` : undefined }}>{format}</span>
);

// The dock: a segmented glass pill whose accent indicator sits under the open tab.
const TAB_ICONS = { Hub: GLYPH.people, Search: GLYPH.search, Library: GLYPH.library };
export const tabs = (on: keyof typeof TAB_ICONS, labelCls = '', pos = 'inset-x-2.5 bottom-3') => (
  <div class={`absolute flex items-center rounded-full border border-white/10 bg-[#1c1c1e]/95 p-[3px] text-center text-[0.6rem] backdrop-blur ${pos}`}>
    {(Object.keys(TAB_ICONS) as (keyof typeof TAB_ICONS)[]).map((l) => (
      <span key={l} class={`flex flex-1 items-center justify-center gap-1 rounded-full border py-1 ${l === on ? 'font-semibold' : 'border-transparent text-[#8e8e93]'}`}
        style={l === on ? { borderColor: `${ACCENT}55`, background: `${ACCENT}38` } : undefined}>
        <span class="flex" style={l === on ? { color: ACCENT } : undefined}>{icon(TAB_ICONS[l], 'size-3')}</span>
        <span class={labelCls}>{l}</span>
      </span>
    ))}
  </div>
);
export const sheetHandle = <span class="mx-auto block h-1 w-8 rounded-full bg-white/25" />;
