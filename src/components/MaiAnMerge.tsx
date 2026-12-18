import { useState } from 'preact/hooks';

// A worked example of the catalogue's merge rule: newest wins, field by field; the loser stays in history.
// The example (song, edits, times) comes from Mai-An-Lab/docs/site.json (catalogue.example).
type Edit = { field: string; value: string; at: string };
export type MergeExample = {
  song: string;
  fields: Record<string, string>;
  a: { device: string; edits: Edit[] };
  b: { device: string; edits: Edit[] };
};

const STEPS = ['Linked and in step', 'Edited while apart', 'Back in touch: merged'];

export default function MaiAnMerge({ ex }: { ex: MergeExample }) {
  const [step, setStep] = useState(0);
  const fields = Object.keys(ex.fields);
  const sides = [ex.a, ex.b];
  const latest = (side: { edits: Edit[] }, f: string) => side.edits.filter((e) => e.field === f).sort((x, y) => x.at.localeCompare(y.at)).at(-1);

  // Per field: the winning edit (newest clock; device name breaks a tie, as the device id does in the app).
  const merged = fields.map((f) => {
    const cands = sides.map((s) => ({ s, e: latest(s, f) })).filter((c) => c.e) as { s: typeof ex.a; e: Edit }[];
    cands.sort((x, y) => x.e.at.localeCompare(y.e.at) || x.s.device.localeCompare(y.s.device));
    const win = cands.at(-1);
    const lost = cands.slice(0, -1);
    return { f, value: win ? win.e.value : ex.fields[f], win, lost };
  });

  const cell = (side: typeof ex.a, f: string) => {
    const e = step >= 1 ? latest(side, f) : undefined;
    return (
      <div key={f} class={`flex items-baseline justify-between gap-3 rounded-md px-3 py-2 transition-colors ${e ? 'bg-accent-soft' : ''}`}>
        <span class="font-mono text-[0.7rem] uppercase tracking-wider text-ink-3">{f}</span>
        <span class="text-right text-sm">
          <span class={e ? 'text-ink font-medium' : 'text-ink-2'}>{e ? e.value : ex.fields[f]}</span>
          {e && <span class="ml-2 font-mono text-[0.7rem] text-accent">{e.at}</span>}
        </span>
      </div>
    );
  };

  return (
    <div class="card p-5 md:p-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p class="eyebrow">Worked example</p>
          <p class="mt-1 font-serif text-xl">{ex.song}</p>
        </div>
        <ol class="flex flex-wrap gap-1.5" aria-label="Steps">
          {STEPS.map((s, i) => (
            <li key={s}><button type="button" class="pill" aria-pressed={step === i} onClick={() => setStep(i)}>{i + 1}. {s}</button></li>
          ))}
        </ol>
      </div>

      {step < 2 ? (
        <div class="mt-6 grid gap-4 md:grid-cols-2" aria-live="polite">
          {sides.map((s) => (
            <div key={s.device} class="rounded-xl border border-rule p-3">
              <p class="flex items-center gap-2 px-3 pb-2 text-sm font-medium">
                <span class={`size-2 rounded-full ${step === 1 ? 'bg-accent-2' : 'bg-accent'}`} aria-hidden="true"></span>
                {s.device}<span class="font-normal text-ink-3">{step === 1 ? ' · offline' : ' · linked'}</span>
              </p>
              {fields.map((f) => cell(s, f))}
            </div>
          ))}
        </div>
      ) : (
        <div class="mt-6 rounded-xl border border-accent p-3" aria-live="polite">
          <p class="px-3 pb-2 text-sm font-medium">Every device, after one exchange</p>
          {merged.map((m) => (
            <div key={m.f} class="grid gap-1 rounded-md px-3 py-2 sm:grid-cols-[6rem_1fr_auto] sm:items-baseline sm:gap-4">
              <span class="font-mono text-[0.7rem] uppercase tracking-wider text-ink-3">{m.f}</span>
              <span class="text-sm font-medium text-ink">{m.value}</span>
              <span class="text-xs text-ink-3">
                {!m.win ? 'Unchanged.' : m.lost.length ? `Changed on both: ${m.win.s.device}'s later edit (${m.win.e.at}) wins. ${m.lost.map((l) => `“${l.e.value}” from ${l.s.device}`).join(', ')} stays in history, so Undo still works.` : `Changed only on ${m.win.s.device}: kept.`}
              </span>
            </div>
          ))}
        </div>
      )}
      <div class="mt-5 flex items-center justify-between gap-3">
        <p class="text-xs text-ink-3"><span class="demo-tag mr-2">Illustration</span>The app compares hybrid logical clocks, not wall-clock minutes.</p>
        <button type="button" class="btn btn-primary flex-none" onClick={() => setStep((s) => (s + 1) % STEPS.length)}>{step === 2 ? 'Start again' : 'Next →'}</button>
      </div>
    </div>
  );
}
