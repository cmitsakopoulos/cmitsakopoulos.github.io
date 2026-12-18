import { useEffect, useState } from 'preact/hooks';
import { SKILL_EVENT, emitSkill, type Lens, type TimelineData } from '../lib/types';

const KINDS = [
  { id: 'all', label: 'Everything' },
  { id: 'research', label: 'Research' },
  { id: 'education', label: 'Education' },
  { id: 'outreach', label: 'Outreach' },
] as const;

const LENSES: { id: Lens; label: string }[] = [
  { id: 'both', label: 'All detail' },
  { id: 'research', label: 'Science' },
  { id: 'engineering', label: 'Engineering' },
];

export default function Timeline({ entries }: { entries: TimelineData[] }) {
  const [kind, setKind] = useState<string>('all');
  const [lens, setLens] = useState<Lens>('both');
  const [open, setOpen] = useState<Set<string>>(new Set([entries[0]?.id]));
  const [skill, setSkill] = useState<string | null>(null);

  useEffect(() => {
    const h = (e: Event) => setSkill((e as CustomEvent<string | null>).detail);
    window.addEventListener(SKILL_EVENT, h);
    return () => window.removeEventListener(SKILL_EVENT, h);
  }, []);

  const shown = entries.filter((e) => kind === 'all' || e.kind === kind);
  const toggleOpen = (id: string) => {
    const n = new Set(open);
    n.has(id) ? n.delete(id) : n.add(id);
    setOpen(n);
  };

  return (
    <div>
      <div class="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div class="flex flex-wrap gap-1.5" role="group" aria-label="Filter timeline">
          {KINDS.map((k) => (
            <button key={k.id} type="button" class="pill" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</button>
          ))}
        </div>
        <div class="flex gap-1.5" role="group" aria-label="Emphasis">
          {LENSES.map((l) => (
            <button key={l.id} type="button" class="pill" aria-pressed={lens === l.id} onClick={() => setLens(l.id)}>{l.label}</button>
          ))}
        </div>
      </div>

      <ol class="rail relative border-l border-rule pl-6 md:pl-8">
        {shown.map((e) => {
          const isOpen = open.has(e.id);
          const hit = !skill || e.skills.includes(skill);
          const bullets = e.bullets.filter((b) => lens === 'both' || b.lens === lens || b.lens === 'both');
          const expandable = bullets.length > 0 || e.skills.length > 0;
          return (
            <li key={e.id} class={`relative pb-9 last:pb-0 transition-opacity duration-200 ${hit ? '' : 'dim'}`}>
              <span
                class={`absolute -left-[calc(1.5rem+5px)] top-1.5 size-[9px] rounded-full ring-4 ring-paper md:-left-[calc(2rem+5px)] ${e.kind === 'research' ? 'bg-accent' : 'bg-ink-3'}`}
                aria-hidden="true"
              />
              <p class="font-mono text-xs text-ink-3">{e.when}</p>
              <h3 class="mt-1 text-xl leading-snug">{e.title}{e.grade && <span class="grade ml-2 align-middle">{e.grade}</span>}</h3>
              <p class="text-sm text-ink-2">{e.org}{e.place ? ` · ${e.place}` : ''}</p>
              <p class="mt-2 max-w-2xl text-[0.95rem] leading-relaxed text-ink-2">{e.summary}</p>
              {expandable && (
                <button type="button" class="mt-2 text-sm text-accent hover:underline" aria-expanded={isOpen} onClick={() => toggleOpen(e.id)}>
                  {isOpen ? 'Less' : 'More detail'}
                </button>
              )}
              {isOpen && (
                <div class="mt-3 max-w-2xl">
                  {bullets.length > 0 && (
                    <ul class="space-y-1.5 text-[0.92rem] leading-relaxed text-ink-2">
                      {bullets.map((b) => (
                        <li key={b.text} class="flex gap-2.5">
                          <span class={`mt-2 size-1.5 shrink-0 rounded-full ${b.lens === 'research' ? 'bg-accent' : b.lens === 'engineering' ? 'bg-accent-2' : 'bg-ink-3'}`} aria-hidden="true" />
                          <span>{b.text}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {e.skills.length > 0 && (
                    <div class="mt-3 flex flex-wrap gap-1">
                      {e.skills.map((s) => (
                        <button key={s} type="button" class="pill !text-[0.65rem]" aria-pressed={s === skill} onClick={() => emitSkill(s === skill ? null : s)}>{s}</button>
                      ))}
                    </div>
                  )}
                  {e.links.length > 0 && (
                    <p class="mt-3 flex flex-wrap gap-4 text-sm">
                      {e.links.map((l) => <a key={l.href} class="link" href={l.href}>{l.label} →</a>)}
                    </p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
