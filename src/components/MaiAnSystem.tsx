import { useState } from 'preact/hooks';

// Nodes and edges come from Mai-An-Lab/docs/site.json (mirrored at build time). Edge paths are routed here.
export type SysNode = { id: string; x: number; y: number; w: number; h: number; kind?: 'core' | 'dev' | 'external'; title: string; sub?: string; body: string; tech?: string[] };
export type SysEdge = { from: string; to: string; dashed?: boolean; label?: string };

type Routed = { d: string; lx: number; ly: number; anchor: 'middle' | 'end' };

/** Straight line where the boxes overlap on one axis, otherwise one elbow; label on the longest segment. */
function route(a: SysNode, b: SysNode): Routed {
  const cx = (n: SysNode) => n.x + n.w / 2, cy = (n: SysNode) => n.y + n.h / 2;
  const xOverlap = a.x < b.x + b.w && b.x < a.x + a.w;
  const yOverlap = a.y < b.y + b.h && b.y < a.y + a.h;
  if (xOverlap) {
    const x = cx(a.w <= b.w ? a : b);
    const [y1, y2] = a.y < b.y ? [a.y + a.h, b.y] : [a.y, b.y + b.h];
    return { d: `M${x} ${y1} V${y2}`, lx: x - 10, ly: (y1 + y2) / 2 + 4, anchor: 'end' };
  }
  if (yOverlap) {
    const y = cy(a.h <= b.h ? a : b);
    const [x1, x2] = a.x < b.x ? [a.x + a.w, b.x] : [a.x, b.x + b.w];
    return { d: `M${x1} ${y} H${x2}`, lx: (x1 + x2) / 2, ly: y - 8, anchor: 'middle' };
  }
  const x1 = b.x > a.x ? a.x + a.w : a.x, y = cy(a), x2 = cx(b);
  const y2 = b.y > a.y ? b.y : b.y + b.h;
  const horiz = Math.abs(x2 - x1) >= Math.abs(y2 - y);
  return {
    d: `M${x1} ${y} H${x2} V${y2}`,
    lx: horiz ? (x1 + x2) / 2 : x2 - 10, ly: horiz ? y - 8 : (y + y2) / 2 + 4, anchor: horiz ? 'middle' : 'end',
  };
}

export default function MaiAnSystem({ nodes, edges, initial }: { nodes: SysNode[]; edges: SysEdge[]; initial?: string }) {
  const [sel, setSel] = useState<string>(initial && nodes.some((n) => n.id === initial) ? initial : nodes[0].id);
  const node = nodes.find((n) => n.id === sel)!;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const W = Math.max(960, ...nodes.map((n) => n.x + n.w + 40));
  const H = Math.max(540, ...nodes.map((n) => n.y + n.h + 22));
  const dev = (n: SysNode) => n.kind === 'dev';
  return (
    <div class="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div class="md:hidden flex flex-wrap gap-1.5" role="group" aria-label="Mai An components">
        {nodes.map((n) => (
          <button key={n.id} type="button" class="pill" aria-pressed={n.id === sel} onClick={() => setSel(n.id)}>
            {n.title.split(':')[0]}{dev(n) ? ' · in dev' : ''}
          </button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} class="hidden md:block w-full h-auto" role="group" aria-label="Mai An system architecture. Select a component for details.">
        <defs>
          <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="var(--color-rule)" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#dots)" />
        {edges.map((e, i) => {
          const a = byId.get(e.from), b = byId.get(e.to);
          if (!a || !b) return null;
          const r = route(a, b);
          const on = e.from === sel || e.to === sel;
          return (
            <g key={i}>
              <path d={r.d} fill="none" class={on ? 'flow' : ''}
                stroke={on ? 'var(--color-accent)' : 'var(--color-ink-3)'} stroke-width={on ? 2 : 1.5}
                stroke-dasharray={on ? undefined : e.dashed ? '5 5' : undefined} style={{ transition: 'stroke .3s' }} />
              {e.label && <text x={r.lx} y={r.ly} font-family="var(--font-mono)" font-size="12" fill="var(--color-ink-3)" text-anchor={r.anchor}>{e.label}</text>}
            </g>
          );
        })}
        {nodes.map((n) => {
          const on = n.id === sel;
          const ext = n.kind === 'external';
          return (
            <g
              key={n.id}
              role="button"
              tabIndex={0}
              aria-pressed={on}
              aria-label={`${n.title}${dev(n) ? ' (in development)' : ext ? ' (external service)' : ''}`}
              class="cursor-pointer focus:outline-none"
              onClick={() => setSel(n.id)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(n.id); } }}
            >
              <rect x={n.x} y={n.y} width={n.w} height={n.h} rx="12" style={{ transition: 'fill .3s, stroke .3s' }}
                fill={on ? 'var(--color-accent-soft)' : ext ? 'var(--color-paper-2)' : 'var(--color-paper)'}
                stroke={on ? 'var(--color-accent)' : 'var(--color-rule)'} stroke-width={on ? 2 : 1.5}
                stroke-dasharray={dev(n) ? '6 4' : undefined} />
              <text x={n.x + 16} y={n.y + (n.h > 64 ? 30 : 27)} font-family="var(--font-sans)" font-size="16" font-weight="600" fill="var(--color-ink)">{n.title}</text>
              {n.sub && <text x={n.x + 16} y={n.y + (n.h > 64 ? 52 : 47)} font-family="var(--font-mono)" font-size="12" fill="var(--color-ink-3)"
                {...(n.sub.length * 7.25 > n.w - 32 ? { textLength: n.w - 32, lengthAdjust: 'spacingAndGlyphs' } : {})}>{n.sub}</text>}
              {dev(n) && (
                <text x={n.x + n.w - 14} y={n.y + 22} font-family="var(--font-mono)" font-size="10" fill="var(--color-accent-2)" text-anchor="end">IN DEVELOPMENT</text>
              )}
            </g>
          );
        })}
      </svg>
      <div key={sel} class="card self-start p-5 fade-up" style={{ ['--i' as string]: -3 }} aria-live="polite">
        <p class="eyebrow">{dev(node) ? 'In development' : node.kind === 'external' ? 'External service' : 'Component'}</p>
        <h3 class="mt-1 text-xl">{node.title}</h3>
        <p class="mt-2 text-sm leading-relaxed text-ink-2">{node.body.replace(/`/g, '')}</p>
        {node.tech?.length ? <div class="mt-4 flex flex-wrap gap-1">{node.tech.map((t) => <span key={t} class="pill !text-[0.65rem]">{t}</span>)}</div> : null}
        <p class="mt-4 text-xs text-ink-3">Dashed boxes are in development. Select any box to read about it.</p>
      </div>
    </div>
  );
}
