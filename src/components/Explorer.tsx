import { useEffect, useMemo, useState } from 'preact/hooks';
import { SKILL_EVENT, emitSkill, type CardData, type PillarData } from '../lib/types';

interface Props { pillars: PillarData[]; cards: CardData[] }

type VTDoc = Document & { startViewTransition?: (cb: () => Promise<void>) => unknown };
function animate(update: () => void) {
  const d = document as VTDoc;
  if (!d.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return update();
  // Preact renders on a microtask; a zero-delay timeout resolves after it, so the new DOM is captured.
  // (requestAnimationFrame would deadlock: rendering is paused while the update callback runs.)
  d.startViewTransition(() => new Promise<void>((r) => { update(); setTimeout(r, 0); }));
}

const ACT: Record<string, string> = { active: 'Active', maintained: 'Maintained', completed: 'Completed' };

export default function Explorer({ pillars, cards }: Props) {
  const [skill, setSkill] = useState<string | null>(null);
  const [showCoursework, setShowCoursework] = useState(false);

  useEffect(() => {
    // Cards glide to their new places via the View Transitions API where available.
    const h = (e: Event) => animate(() => setSkill((e as CustomEvent<string | null>).detail));
    window.addEventListener(SKILL_EVENT, h);
    const fromHash = new URLSearchParams(location.hash.slice(1)).get('skill');
    if (fromHash) { emitSkill(fromHash); document.getElementById('work')?.scrollIntoView(); }
    return () => window.removeEventListener(SKILL_EVENT, h);
  }, []);

  useEffect(() => {
    const url = new URL(location.href);
    url.hash = skill ? `skill=${encodeURIComponent(skill)}` : '';
    history.replaceState(null, '', skill ? url : url.pathname + url.search);
  }, [skill]);

  const toggle = (s: string) => emitSkill(skill === s ? null : s);

  const visible = useMemo(() => {
    const pool = cards.filter((c) => c.kind === 'project' || showCoursework || (skill && c.skills.includes(skill)));
    if (!skill) return pool.filter((c) => c.kind === 'project');
    return [...pool].sort((a, b) => Number(b.skills.includes(skill)) - Number(a.skills.includes(skill)));
  }, [cards, skill, showCoursework]);

  const match = (c: CardData) => !skill || c.skills.includes(skill);
  const nMatch = skill ? cards.filter((c) => c.skills.includes(skill)) : [];
  const sel = skill ? pillars.flatMap((p) => p.skills).find((s) => s.name === skill) : undefined;
  const roles = sel?.roles ?? 0;
  const tool = sel?.tools;

  return (
    <div>
      <div class="grid gap-x-8 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
        {pillars.map((p) => (
          <div key={p.id}>
            <h3 class="eyebrow mb-2.5">{p.title}</h3>
            <div class="flex flex-wrap gap-1.5">
              {p.skills.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  class="pill"
                  aria-pressed={skill === s.name}
                  onClick={() => toggle(s.name)}
                  title={`${s.projects} project${s.projects === 1 ? '' : 's'}, ${s.coursework} coursework, ${s.roles} role${s.roles === 1 ? '' : 's'}`}
                >
                  {s.name}
                  <span class="opacity-60">{s.projects + s.coursework + s.roles}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div class="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-5" aria-live="polite">
        <p class="text-sm text-ink-2">
          {skill ? (
            <>
              <strong class="text-ink">{skill}</strong>: evidenced by {nMatch.filter((c) => c.kind === 'project').length} project(s)
              and {nMatch.filter((c) => c.kind === 'coursework').length} coursework item(s){roles ? `, plus ${roles} role${roles === 1 ? '' : 's'} in the timeline` : ''}.{' '}
              {tool && <span class="mt-1 block font-mono text-xs text-accent">Toolbox: {tool}</span>}
              <button type="button" class="link" onClick={() => emitSkill(null)}>Clear</button>
            </>
          ) : (
            <>Pick a skill to see where it was used. Every skill on this page is backed by at least one project, role or piece of coursework.</>
          )}
        </p>
        <label class="flex cursor-pointer items-center gap-2 text-sm text-ink-2">
          <input type="checkbox" class="switch" checked={showCoursework} onChange={(e) => { const v = (e.target as HTMLInputElement).checked; animate(() => setShowCoursework(v)); }} />
          Include coursework
        </label>
      </div>

      <ul class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((c) => (
          <li key={c.kind + c.slug} style={{ viewTransitionName: `card-${c.kind}-${c.slug}` }} class={`transition-opacity duration-200 ${match(c) ? '' : 'dim'} ${c.tier === 'flagship' && !skill ? 'sm:col-span-2 lg:col-span-1' : ''}`}>
            <a href={c.href} class="card group flex h-full flex-col overflow-hidden hover:border-ink-3">
              {c.image && (
                <div class="aspect-[16/9] overflow-hidden border-b border-rule bg-paper-2">
                  <img src={c.image.src} alt={c.image.alt} loading="lazy" decoding="async" class="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]" />
                </div>
              )}
              <div class="flex flex-1 flex-col p-5">
                <div class="mb-2 flex items-center gap-2 font-mono text-[0.68rem] uppercase tracking-wider text-ink-3">
                  <span>{c.kind === 'coursework' ? 'Coursework' : c.tier === 'origin' ? 'Origin' : c.tier === 'flagship' ? 'Flagship' : 'Project'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{c.period}</span>
                  {c.activity && c.activity !== 'completed' && (
                    <span class="ml-auto inline-flex items-center gap-1 normal-case tracking-normal text-accent">
                      <span class={`size-1.5 rounded-full bg-accent ${c.activity === 'active' ? 'ping' : ''}`} aria-hidden="true" />
                      {ACT[c.activity]}
                    </span>
                  )}
                </div>
                <h3 class="text-xl leading-snug">{c.title}</h3>
                <p class="mt-1.5 text-sm leading-relaxed text-ink-2">{c.tagline}</p>
                <p class="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-3">{c.context}{c.grade && <span class="grade">{c.grade}</span>}</p>
                <div class="mt-auto flex flex-wrap gap-1 pt-4">
                  {c.skills.slice(0, 5).map((s) => (
                    <span key={s} class={`pill !text-[0.65rem] ${s === skill ? '!border-accent !text-accent' : ''}`}>{s}</span>
                  ))}
                  {c.skills.length > 5 && <span class="pill !text-[0.65rem]">+{c.skills.length - 5}</span>}
                </div>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
