import { useEffect, useId, useMemo, useRef, useState } from 'preact/hooks';
import type { Hit, Item } from '../lib/searchCore';

// Search over the docs, the release notes, the illustrations and the screenshots. The index (/projects/mai-an/search.json)
// and the engine load when the box is first used. Every result leads to its own section, not to the top of a page.
type Engine = { find: (q: string) => Hit[]; mark: typeof import('../lib/searchCore').mark; excerpt: typeof import('../lib/searchCore').excerpt };
let engine: Promise<Engine> | undefined;
const load = () => (engine ??= Promise.all([
  import('../lib/searchCore'),
  fetch('/projects/mai-an/search.json').then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Item[]>; }),
]).then(([core, items]) => ({ find: core.open(items), mark: core.mark, excerpt: core.excerpt })).catch((e) => { engine = undefined; throw e; }));

const KINDS = [['doc', 'Docs'], ['app', 'In the app'], ['release', 'Release notes'], ['shot', 'Screenshots']] as const;
type Kind = Item['k'];
const FIRST = 4; // results of each kind before "Show all"
const ASK = ['Install on iPhone', 'Pair a phone', 'Move to a new phone', 'Add a server', 'Back up my library', 'Synced lyrics'];

/** A release's entries share an address; browsers that can, go to the words themselves. */
const address = (h: Hit) => {
  if (h.k !== 'release' || !('fragmentDirective' in document)) return h.u;
  const words = h.t.replace(/…$/, '').split(/["“”]/)[0].replace(/'/g, '’').trim();
  return words.length > 3 ? `${h.u}:~:text=${encodeURIComponent(words).replace(/-/g, '%2D')}` : h.u;
};

export default function MaiAnSearch({ placeholder = 'Search the docs and release notes', large = false, class: cls = '' }: { placeholder?: string; large?: boolean; class?: string }) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), list = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState<Engine | null>(null);
  const [failed, setFailed] = useState(false);
  const [only, setOnly] = useState<Kind | null>(null);
  const [all, setAll] = useState<Kind[]>([]);
  const [at, setAt] = useState(-1);

  const wake = () => { if (!ready) { setFailed(false); load().then((e) => setReady(() => e), () => setFailed(true)); } };
  // "/" or Ctrl/Cmd+K goes to the search, as long as nothing else is being typed in.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const slash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !el.closest('input, textarea, select, [contenteditable]');
      if (!slash && !(e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey)) return;
      e.preventDefault(); input.current?.focus(); input.current?.select();
      root.current?.scrollIntoView({ block: 'nearest' });
    };
    const away = (e: Event) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('keydown', key); document.addEventListener('pointerdown', away);
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', away); };
  }, []);

  const hits = useMemo(() => (ready && q.trim() ? ready.find(q) : []), [ready, q]);
  // The kinds in the order of their best result; each shows a few until asked for all.
  const groups = useMemo(() => {
    const of = KINDS.map(([k, name]) => ({ k, name, hits: hits.filter((h) => h.k === k) })).filter((g) => g.hits.length);
    return of.sort((a, b) => hits.indexOf(a.hits[0]) - hits.indexOf(b.hits[0]));
  }, [hits]);
  const shown = groups.filter((g) => !only || g.k === only || !groups.some((o) => o.k === only))
    .map((g, _, l) => ({ ...g, some: l.length === 1 || all.includes(g.k) ? g.hits.slice(0, 40) : g.hits.slice(0, FIRST) }));
  const flat = shown.flatMap((g) => g.some);
  const cur = Math.min(at, flat.length - 1);

  const type = (v: string) => { setQ(v); setAt(v.trim() ? 0 : -1); setAll([]); setOpen(true); wake(); list.current?.scrollTo({ top: 0 }); if (!v.trim()) setOnly(null); };
  const move = (to: number) => { setAt(to); list.current?.querySelector(`[data-n="${to}"]`)?.scrollIntoView({ block: 'nearest' }); };
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { if (open && q) { setOpen(false); e.preventDefault(); } else input.current?.blur(); return; }
    if (e.isComposing || !flat.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) setOpen(true); else move((cur + 1) % flat.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (open) move((cur - 1 + flat.length) % flat.length); }
    else if (e.key === 'Enter' && open && cur >= 0) { e.preventDefault(); list.current?.querySelector<HTMLAnchorElement>(`[data-n="${cur}"]`)?.click(); }
  };
  const lit = (text: string, terms: string[]) => ready!.mark(text, terms).map((r, i) => (r.on ? <mark key={i}>{r.s}</mark> : r.s));

  const panel = open && q.trim() !== '';
  let n = -1;
  return (
    <div ref={root} class={`site-search relative ${cls}`} role="search">
      <div class={`search-box flex items-center gap-3 rounded-2xl border border-rule bg-paper ${large ? 'px-5 py-4' : 'px-4 py-2.5'}`}>
        <svg viewBox="0 0 16 16" class={`flex-none text-ink-3 ${large ? 'size-5' : 'size-4'}`} fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M10.5 10.5 14 14M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0" /></svg>
        <input ref={input} type="text" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck={false} role="combobox" aria-label={placeholder} aria-autocomplete="list" aria-haspopup="listbox"
          aria-expanded={panel && flat.length > 0} aria-controls={panel && flat.length ? `${id}-l` : undefined} aria-activedescendant={panel && cur >= 0 ? `${id}-${cur}` : undefined}
          class={`min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-3 ${large ? 'text-lg' : 'text-base'}`}
          placeholder={placeholder} value={q} onInput={(e) => type(e.currentTarget.value)} onFocus={() => { wake(); setOpen(true); }} onKeyDown={keys} />
        {q ? <button type="button" class="pill flex-none" onClick={() => { type(''); input.current?.focus(); }}>Clear</button>
          : <kbd class="hidden rounded-md border border-rule px-1.5 py-0.5 font-mono text-xs text-ink-3 sm:block" title="Press / to search">/</kbd>}
      </div>
      <p class="sr-only" role="status">{panel && ready ? (hits.length ? `${hits.length} results` : 'No results') : ''}</p>

      {large && (
        <ul class="mt-4 flex flex-wrap gap-2" aria-label="Try">
          {ASK.map((a) => <li key={a}><button type="button" class="pill" onClick={() => { type(a); input.current?.focus(); }}>{a}</button></li>)}
        </ul>
      )}

      {panel && (
        <div class="search-panel fade-in absolute inset-x-0 z-40 mt-2 overflow-hidden rounded-2xl border border-rule bg-paper shadow-xl" style={{ top: `${large ? 3.9 : 2.95}rem` }}>
          {!ready ? <p class="p-5 text-sm text-ink-2">{failed ? <>The search didn’t load. <button type="button" class="link cursor-pointer" onClick={wake}>Try again</button></> : 'Loading…'}</p>
            : !hits.length ? (
              <div class="p-5 text-sm text-ink-2">
                <p>Nothing found for “{q.trim()}”. Try fewer or simpler words, or read <a class="link" href="/projects/mai-an/docs/">the docs</a>.</p>
              </div>
            ) : (
              <>
                {groups.length > 1 && (
                  <div class="flex gap-1.5 overflow-x-auto border-b border-rule p-3" role="group" aria-label="Show only">
                    {[{ k: null, name: 'All', n: hits.length }, ...groups.map((g) => ({ k: g.k, name: g.name, n: g.hits.length }))].map((f) => (
                      <button key={f.name} type="button" class="pill flex-none" aria-pressed={only === f.k} onClick={() => { setOnly(f.k); setAt(0); input.current?.focus(); }}>{f.name} <span class="opacity-60">{f.n}</span></button>
                    ))}
                  </div>
                )}
                <div ref={list} class="max-h-[min(30rem,60vh)] overflow-y-auto overscroll-contain p-2">
                  <div id={`${id}-l`} role="listbox" aria-label="Results">
                    {shown.map((g) => (
                      <div key={g.k} role="group" aria-labelledby={`${id}-${g.k}`}>
                        <p id={`${id}-${g.k}`} class="eyebrow px-3 pb-1 pt-3">{g.name}</p>
                        {g.some.map((h) => {
                          n += 1;
                          const i = n;
                          return (
                            <a key={h.id} id={`${id}-${i}`} data-n={i} role="option" aria-selected={i === cur} tabIndex={-1} href={address(h)}
                              class={`block rounded-xl px-3 py-2.5 ${i === cur ? 'bg-paper-2' : ''}`} onPointerMove={() => i !== cur && setAt(i)} onClick={() => setOpen(false)}>
                              <span class="flex items-baseline justify-between gap-3">
                                <span class="font-medium text-ink">{lit(h.t, h.terms)}</span>
                                {h.d && <span class="flex-none font-mono text-[0.68rem] text-ink-3">{h.d}</span>}
                              </span>
                              <span class="block text-xs text-ink-3">{lit(h.c, h.terms)}</span>
                              {h.x && <span class="mt-1 block text-sm leading-snug text-ink-2">{lit(ready.excerpt(h.x, h.terms), h.terms)}</span>}
                            </a>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                  {shown.filter((g) => g.some.length < g.hits.length && shown.length > 1).map((g) => (
                    <button key={g.k} type="button" class="link mx-3 my-2 cursor-pointer text-sm" onClick={() => { setOnly(g.k); setAt(0); input.current?.focus(); list.current?.scrollTo({ top: 0 }); }}>
                      All {g.hits.length} in {g.name.toLowerCase()}
                    </button>
                  ))}
                </div>
                <p class="hidden gap-4 border-t border-rule px-4 py-2 font-mono text-[0.68rem] text-ink-3 sm:flex" aria-hidden="true"><span>↑↓ choose</span><span>↵ open</span><span>esc close</span></p>
              </>
            )}
        </div>
      )}
    </div>
  );
}
