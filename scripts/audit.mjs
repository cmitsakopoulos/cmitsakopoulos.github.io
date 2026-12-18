// Pre-deploy audit. Fails the build if:
//  1. any denylisted term appears in src/, public/ or dist/ (the denylist is never in the repo);
//  2. a skill is claimed in src/data/skills.ts without evidence, or used without being listed;
//  3. a content entry has no `source:`.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { loadDenylist, findHits } from './denylist.mjs';

const root = new URL('..', import.meta.url).pathname;
const TEXT = new Set(['.md', '.ts', '.tsx', '.astro', '.json', '.mjs', '.js', '.css', '.html', '.svg', '.xml', '.txt', '.yml']);
const walk = (d) => readdirSync(d).flatMap((f) => {
  const p = join(d, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
let failed = false;
const fail = (m) => { failed = true; console.error(`✗ ${m}`); };

// 1. Redaction
const deny = loadDenylist({ required: true });
const dirs = ['src', 'public', 'dist', 'scripts', '.github'].map((d) => join(root, d)).filter(existsSync);
let scanned = 0;
for (const f of dirs.flatMap(walk)) {
  if (!TEXT.has(extname(f))) continue;
  scanned++;
  const hits = findHits(readFileSync(f, 'utf8'), deny);
  if (hits.length) fail(`denylisted term in ${f.replace(root, '')} (${hits.length} pattern(s))`);
}
console.log(`· redaction: ${scanned} files scanned against ${deny.length} patterns`);

// 2. Skills ↔ evidence
const skillsSrc = readFileSync(join(root, 'src/data/skills.ts'), 'utf8');
const listed = new Set([...skillsSrc.matchAll(/skills: \[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1])));
const used = new Set();
for (const f of walk(join(root, 'src/content')).filter((f) => f.endsWith('.md'))) {
  const txt = readFileSync(f, 'utf8');
  const m = txt.match(/^skills: \[(.*)\]$/m);
  if (m) m[1].split(',').map((s) => s.trim()).filter(Boolean).forEach((s) => used.add(s));
  if (!/^source: .+/m.test(txt)) fail(`missing source: ${f.replace(root, '')}`);
}
const tl = JSON.parse(readFileSync(join(root, 'src/content/timeline.json'), 'utf8'));
tl.forEach((e) => { (e.skills ?? []).forEach((s) => used.add(s)); if (!e.source) fail(`timeline ${e.id} missing source`); });
for (const s of listed) if (!used.has(s)) fail(`skill without evidence: "${s}"`);
for (const s of used) if (!listed.has(s)) fail(`skill used but not in a pillar: "${s}"`);
console.log(`· skills: ${listed.size} listed, ${used.size} evidenced`);

if (failed) { console.error('Audit FAILED'); process.exit(1); }
console.log('✓ Audit passed');
