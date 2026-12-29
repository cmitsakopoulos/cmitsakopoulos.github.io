import { useEffect, useRef, useState } from 'preact/hooks';
import { ACCENT, ON_ACCENT, bar, clamp, cover, icon } from './maiAnKit';
import { GREEN } from './maiAnScreens';

// How a gap in a song's details gets filled, step by step, as mai_an_core/lib/src/song_match does it (judge.dart grades
// the answers, engine.dart asks). A shop and MusicBrainz are asked at the same time; the second shop only while the song
// isn't settled. Title, artist, length, album and the kind of recording are weighed; a gap is filled when a shop and
// people both know this very song. A year is the first release's, a genre needs both, and what isn't proven waits for a
// tap in Settings → Metadata. Songs are shapes, not names. An illustration of the behaviour, not live data.
type Check = { word: string; ok: boolean };
type Says = { field: Field; value: string; used: boolean };
type Source = { name: string; kind: string; checks?: Check[]; end: string; says?: Says[]; later?: boolean };
type Field = 'Year' | 'Genre' | 'Track';
type Scene = { id: string; ms: number; line: string; sub: string; hue: number; time: string; sources: Source[]; filled: Partial<Record<Field, string>>; ask?: { field: Field; offers: string[]; pick: number }; verdict: string };

const FIELDS: Field[] = ['Year', 'Genre', 'Track'];
const yes = (...words: string[]): Check[] => words.map((word) => ({ word, ok: true }));
const no = (word: string): Check => ({ word, ok: false });
const SHOP = { name: 'A music shop', kind: 'sells it' }, PEOPLE = { name: 'MusicBrainz', kind: 'kept by people' }, OTHER = { name: 'Another shop', kind: 'only if needed' };

export const BEATS: Scene[] = [
  {
    id: 'match', ms: 9000, line: 'They agree', hue: 210, time: '4:12', verdict: 'A shop and MusicBrainz know this very song',
    sub: 'A shop and MusicBrainz are asked at once. Both know this very recording, so the gaps are filled. The shop sells the 2011 reissue; the year of the first release is the one that counts.',
    sources: [
      { ...SHOP, checks: yes('Title', 'Artist', '4:12', 'Album'), end: 'Same song', says: [{ field: 'Year', value: '2011', used: false }, { field: 'Genre', value: 'Rock', used: true }, { field: 'Track', value: '3', used: true }] },
      { ...PEOPLE, checks: yes('Title', 'Artist', '4:13', 'Album'), end: 'Same song', says: [{ field: 'Year', value: '1991', used: true }, { field: 'Genre', value: 'Rock', used: true }] },
      { ...OTHER, end: 'Not needed' },
    ],
    filled: { Year: '1991', Genre: 'Rock', Track: '3' },
  },
  {
    id: 'version', ms: 8500, line: 'Another version', hue: 330, time: '3:21', verdict: 'Nobody knows this recording, so nothing changes',
    sub: 'The name fits, the recording doesn’t: one is live, the other a remix. A second shop is asked too. When nobody knows this very song, the gaps stay gaps.',
    sources: [
      { ...SHOP, checks: [...yes('Title', 'Artist'), no('Live'), no('5:02')], end: 'Another recording' },
      { ...PEOPLE, checks: [...yes('Title', 'Artist'), no('Remix'), ...yes('3:22')], end: 'Another recording' },
      { ...OTHER, later: true, end: 'Doesn’t know it' },
    ],
    filled: {},
  },
  {
    id: 'differ', ms: 10500, line: 'They disagree', hue: 150, time: '2:58', verdict: 'The same song, but not the same genre',
    sub: 'They know the song but call it something else. What is certain is filled in; the genre waits for you with what each of them says. Tap one, or leave it blank.',
    sources: [
      { ...SHOP, checks: yes('Title', 'Artist', '2:58', 'Album'), end: 'Same song', says: [{ field: 'Year', value: '2004', used: true }, { field: 'Genre', value: 'Pop', used: false }, { field: 'Track', value: '7', used: true }] },
      { ...PEOPLE, checks: yes('Title', 'Artist', '2:58', 'Album'), end: 'Same song', says: [{ field: 'Year', value: '2004', used: true }, { field: 'Genre', value: 'Folk', used: false }] },
      { ...OTHER, end: 'Not needed' },
    ],
    filled: { Year: '2004', Track: '7' }, ask: { field: 'Genre', offers: ['Pop', 'Folk'], pick: 1 },
  },
];

const TICK = 'm3.5 8.5 3 3L12.5 5', CROSS = 'm4.5 4.5 7 7M11.5 4.5l-7 7', DASH = 'M4 8h8', RED = '#FF6961', AMBER = '#FFB340';
// When things happen, in ms: the first two are asked, their checks come one by one, then what they say and the verdict.
const ASKED = 500, FIRST = 1100, STEP = 330, LATER = 2700;

export default function MaiAnMatch() {
  const root = useRef<HTMLDivElement>(null);
  const [{ beat, at }, setClock] = useState({ beat: 0, at: 1 });
  const [live, setLive] = useState(false);
  const [held, setHeld] = useState(false);
  const hold = useRef(false), still = useRef(false), started = useRef(false);

  // Runs only while on screen, and never for reduced motion; a click on a line plays that scene once and holds it.
  useEffect(() => {
    still.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!root.current || still.current) return;
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { threshold: 0.3 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!live) return;
    if (!started.current) { started.current = true; if (!hold.current) setClock({ beat: 0, at: 0 }); }
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;
      setClock((c) => {
        const next = c.at + dt / BEATS[c.beat].ms;
        if (next < 1) return { beat: c.beat, at: next };
        if (hold.current) return c.at === 1 ? c : { beat: c.beat, at: 1 };
        return { beat: (c.beat + 1) % BEATS.length, at: 0 };
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live]);
  const pick = (i: number) => { hold.current = true; setHeld(true); setClock({ beat: i, at: still.current ? 1 : 0 }); };
  const resume = () => { hold.current = false; setHeld(false); };
  // #see-match plays that scene: the search leads here.
  useEffect(() => {
    const go = () => { const i = BEATS.findIndex((b) => location.hash === `#see-${b.id}`); if (i < 0) return; pick(i); const el = root.current!; el.scrollIntoView({ block: el.offsetHeight < innerHeight - 80 ? 'center' : 'start' }); };
    go();
    window.addEventListener('hashchange', go);
    return () => window.removeEventListener('hashchange', go);
  }, []);

  const s = BEATS[beat], ms = at * s.ms;
  const graded = FIRST + 4 * STEP + 200, judged = s.sources[2].later ? LATER + 1100 : graded + 300, fill = judged + 700;
  const asks = s.ask && ms > fill + 700, picked = !!s.ask && ms > s.ms * 0.8;
  const value = (f: Field, i: number) => (ms > fill + i * 260 ? s.filled[f] : undefined) ?? (s.ask?.field === f && picked ? s.ask.offers[s.ask.pick] : undefined);
  const word = ms < ASKED ? 'Three gaps' : ms < judged ? 'Weighing what they answer' : asks && !picked ? 'Not sure of the genre' : picked ? 'Folk, because you said so' : s.verdict;

  const song = (
    <div class="rounded-2xl border border-white/10 bg-[#1c1c1e] p-4">
      <p class="text-[0.7rem] text-[#a1a1a6]">Your song</p>
      <div class="mt-3 flex items-center gap-3">
        <span class="size-12 flex-none rounded-lg" style={cover(s.hue)} />
        <span class="min-w-0 flex-1 space-y-2">{bar(82, 'bg-white/85')}{bar(54)}</span>
        <span class="text-xs tabular-nums text-[#a1a1a6]">{s.time}</span>
      </div>
      <dl class="mt-4 divide-y divide-white/10 text-sm">
        {FIELDS.map((f, i) => {
          const v = value(f, i), mine = picked && s.ask?.field === f;
          return (
            <div key={f} class="flex h-10 items-center gap-2">
              <dt class="w-14 text-[#a1a1a6]">{f}</dt>
              {v ? <dd key="v" class="fade-in flex flex-1 items-center gap-1.5 font-semibold">{v}<span class="ml-auto text-xs font-medium" style={{ color: ACCENT }}>{mine ? 'Your pick' : 'Undo'}</span></dd>
                : <dd key="-" class="flex-1"><span class="block h-5 w-14 rounded-md border border-dashed border-white/25" /></dd>}
            </div>
          );
        })}
      </dl>
    </div>
  );

  const source = (x: Source, i: number) => {
    const from = i === 2 ? (x.later ? LATER : Infinity) : ASKED;
    const checks = x.checks ?? [], start = FIRST + i * 120;
    const done = i === 2 ? (x.later ? ms > LATER + 800 : ms > graded) : ms > start + checks.length * STEP;
    const same = done && x.end === 'Same song', off = i === 2 && !x.later;
    return (
      <li key={x.name} class={`rounded-2xl border p-3.5 transition-colors duration-500 sm:px-4 ${same ? 'border-[#30D158]/45 bg-[#30D158]/[0.07]' : 'border-white/10 bg-[#1c1c1e]'} ${off || (i === 2 && ms < from) ? 'opacity-55' : ''}`}>
        <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
          <span class="flex size-4 flex-none items-center justify-center" style={{ color: same ? GREEN : '#a1a1a6' }}>
            {done ? icon(same ? TICK : DASH, 'size-4') : ms > from && <span class="flex gap-0.5">{[0, 1, 2].map((k) => <span key={k} class="size-1 rounded-full bg-white" style={{ opacity: 0.3 + 0.6 * clamp(Math.sin(ms / 160 - k)) }} />)}</span>}
          </span>
          <span class="font-semibold">{x.name}</span>
          <span class="hidden text-xs text-[#a1a1a6] sm:inline">{x.kind}</span>
          {done && <span class="fade-in ml-auto text-xs font-medium" style={{ color: same ? GREEN : '#a1a1a6' }}>{x.end}</span>}
        </div>
        {checks.length > 0 && (
          <ul class="mt-2.5 flex flex-wrap gap-1 sm:gap-1.5">
            {checks.map((c, k) => {
              const on = ms > start + k * STEP;
              return (
                <li key={k} class={`flex items-center gap-1 rounded-full bg-white/[0.07] py-1 pl-1 pr-1.5 text-[0.7rem] tabular-nums sm:pl-1.5 sm:pr-2.5 sm:text-xs transition-opacity duration-300 ${on ? 'opacity-100' : 'opacity-0'}`}>
                  <span style={{ color: c.ok ? GREEN : RED }}>{icon(c.ok ? TICK : CROSS, 'size-3')}</span>{c.word}
                </li>
              );
            })}
          </ul>
        )}
        {checks.length > 0 && (
          <p class={`mt-2.5 flex min-h-4 flex-wrap gap-x-4 gap-y-1 text-xs text-[#a1a1a6] transition-opacity duration-500 ${ms > graded ? 'opacity-100' : 'opacity-0'}`}>
            {(x.says ?? []).map((y) => {
              const told = ms > judged, open = s.ask?.field === y.field;
              return <span key={y.field}>{y.field} <span class={`font-semibold transition-colors duration-500 ${told && !y.used && !open ? 'text-white/45 line-through' : 'text-white'}`} style={told && open ? { color: AMBER } : undefined}>{y.value}</span></span>;
            })}
          </p>
        )}
      </li>
    );
  };

  return (
    <div ref={root} class="card tile scroll-mt-20 overflow-hidden p-4 sm:p-6 md:p-10">
      <div class="rounded-[1.6rem] bg-black p-3 text-white sm:p-5" aria-hidden="true">
        <div class="grid items-start gap-3 md:grid-cols-[13rem_1fr] lg:grid-cols-[17rem_1fr] lg:gap-5">
          {song}
          <ul class="space-y-2.5">{s.sources.map(source)}</ul>
        </div>
        <div class="mt-3 flex min-h-20 flex-wrap content-start items-center gap-x-3 gap-y-2 px-1 sm:min-h-9 sm:content-center md:mt-4">
          <p key={word} class="fade-in w-full text-sm font-semibold sm:w-auto">{word}</p>
          {s.ask && (
            <span class={`flex gap-2 transition-opacity duration-500 sm:ml-auto ${asks ? 'opacity-100' : 'opacity-0'}`}>
              {s.ask.offers.map((o, i) => {
                const on = picked && i === s.ask!.pick;
                return <span key={o} class="rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-300" style={on ? { background: ACCENT, borderColor: ACCENT, color: ON_ACCENT } : { borderColor: 'rgba(255,255,255,.25)' }}>{o}</span>;
              })}
              <span class="py-1.5 text-xs text-[#a1a1a6]">Leave blank</span>
            </span>
          )}
        </div>
      </div>

      <div class="mt-6 flex flex-wrap items-center gap-3">
        <span class="demo-tag">Illustration</span>
        {held && <button type="button" class="pill cursor-pointer" onClick={resume}>Play all</button>}
      </div>
      <ol class="mt-4 grid grid-cols-3 gap-x-4">
        {BEATS.map((b, i) => (
          <li key={b.id} id={`see-${b.id}`}>
            <button type="button" class="group flex h-full w-full flex-col text-left" aria-current={i === beat} onClick={() => pick(i)}>
              <span class="block h-0.5 w-full overflow-hidden rounded-full bg-rule">
                <span class="block h-full bg-accent" style={{ width: i === beat ? `${at * 100}%` : '0%' }} />
              </span>
              <span class={`mt-2 block font-serif text-lg leading-tight tracking-tight transition-colors duration-500 md:text-xl ${i === beat ? 'text-ink' : 'text-ink-3/60 group-hover:text-ink-3'}`}>{b.line}</span>
            </button>
          </li>
        ))}
      </ol>
      <p key={s.id} class="swap mt-4 min-h-[7.5em] max-w-3xl text-sm leading-relaxed text-ink-2 sm:min-h-[5em] lg:min-h-[3.5em] md:text-base">{s.sub}</p>
    </div>
  );
}
