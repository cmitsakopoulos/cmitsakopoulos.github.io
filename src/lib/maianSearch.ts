// What the Mai An search can find: every section of the docs, every entry of the release notes, what the illustrations
// show and the screenshots, each with the exact place it is at. Built with the site into /projects/mai-an/search.json;
// lib/searchCore.ts ranks it in the browser.
import { render } from 'astro:content';
import { BEATS as REEL } from '../components/MaiAnReel';
import { BEATS as HOUSEHOLD } from '../components/MaiAnHousehold';
import { BEATS as MATCH } from '../components/MaiAnMatch';
import { SHOTS } from '../data/maianShots';
import { maianDocs } from './maianDocs';
import { maianReleases } from './maianReleases';
import { fmtDate } from './util';
import type { Item } from './searchCore';

/** Markdown to the words a reader sees. */
const plain = (md: string) => md
  .replace(/<!--[\s\S]*?-->/g, ' ').replace(/^\s*(```|~~~).*$/gm, ' ').replace(/^\s*\|?[\s:|-]+\|[\s:|-]*$/gm, ' ')
  .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
  .replace(/<\/?[a-z][^>]*>/gi, ' ').replace(/^\s*>\s?/gm, '').replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, '')
  .replace(/\*\*|__|`/g, '').replace(/(^|\W)[*_](\S[^*_]*?)[*_](?=\W|$)/g, '$1$2').replace(/\s*\|\s*/g, ' · ')
  .replace(/^#+\s+/gm, '').replace(/\s+/g, ' ').replace(/(?:\s*·)+\s*/g, ' · ').replace(/^ · | · $/g, '').trim();

/** Cuts Markdown at its headings, leaving those inside code alone. The first part has no heading. */
function sections(md: string) {
  const out: { depth: number; lines: string[] }[] = [{ depth: 0, lines: [] }];
  let fence = '';
  for (const line of md.split('\n')) {
    const f = line.match(/^\s*(```+|~~~+)/)?.[1];
    if (f) fence = !fence ? f : f.startsWith(fence) ? '' : fence;
    const h = !fence && !f && line.match(/^(#{1,6})\s+\S/);
    if (h) out.push({ depth: h[1].length, lines: [] });
    else out[out.length - 1].lines.push(line);
  }
  return out;
}

export async function searchItems(): Promise<Item[]> {
  const items: Item[] = [];
  const see = (id: string) => `/projects/mai-an/#see-${id}`;
  for (const b of [...REEL, ...MATCH, ...HOUSEHOLD]) items.push({ k: 'app', t: b.line, c: 'Illustration', u: see(b.id), x: b.sub });

  for (const d of await maianDocs()) {
    const url = `/projects/mai-an/docs/${d.slug}/`, { headings } = await render(d);
    const parts = sections(d.body ?? '');
    if (parts.length !== headings.length + 1) throw new Error(`search: ${d.id} has ${headings.length} headings, found ${parts.length - 1}`);
    const above: string[] = [];
    parts.forEach((part, i) => {
      const h = headings[i - 1], x = plain(part.lines.join('\n'));
      if (!h) { items.push({ k: 'doc', t: d.data.title, c: 'Docs', u: url, x: `${d.data.summary ?? ''} ${x}`.trim() }); return; }
      above.length = Math.min(above.length, h.depth - 2);
      items.push({ k: 'doc', t: h.text, c: [d.data.title, ...above.filter(Boolean)].join(' › '), u: `${url}#${h.slug}`, x });
      above[h.depth - 2] = h.text;
    });
  }

  for (const r of await maianReleases()) {
    const url = `/projects/mai-an/changelog/#${r.anchor}`, when = fmtDate(r.date);
    let kind = '';
    for (const [i, part] of r.body.split(/^#{2,6}\s+(.+)$/m).entries()) {
      if (i % 2) { kind = plain(part); continue; }
      // One entry is a top-level bullet with everything indented under it; text around bullets stays with the release.
      const [intro, ...bullets] = `\n${part}`.split(/\n[-*]\s+/);
      const c = [r.version, kind].filter(Boolean).join(' · ');
      if (!i || plain(intro)) items.push({ k: 'release', t: i ? kind : r.name, c: i ? r.version : 'Release', u: url, x: plain(intro), d: when });
      for (const b of bullets) {
        const bold = b.match(/^\*\*([\s\S]+?)\*\*[.:]?\s*/), x = plain(bold ? b.slice(bold[0].length) : b);
        const t = bold ? plain(bold[1]).replace(/[.:]$/, '') : x.length > 90 ? `${x.slice(0, 90).replace(/\s+\S*$/, '')}…` : x;
        items.push({ k: 'release', t, c, u: url, x: bold ? x : x.length > 90 ? x : '', d: when });
      }
    }
  }

  for (const s of SHOTS) items.push({ k: 'shot', t: s.title, c: 'Screenshot', u: `/projects/mai-an/docs/screenshots/#${s.id}`, x: s.alt });
  return items;
}
